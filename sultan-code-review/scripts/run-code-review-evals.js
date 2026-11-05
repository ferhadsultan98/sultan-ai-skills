#!/usr/bin/env node

/**
 * Sultan Code Review Eval Execution Harness
 * Deterministic, isolated, progressive-disclosure runner for sultan-code-review evals.
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { gradeModelResponse, STATUS, TRIAGE } = require('./code-review-grader');

const root = path.resolve(__dirname, '..', '..');
const skillDir = path.join(root, 'sultan-code-review');
const evalsFilePath = path.join(skillDir, 'evals', 'evals.json');
const skillFilePath = path.join(skillDir, 'SKILL.md');
const referencesDir = path.join(skillDir, 'references');
// Populated after argument parsing, once the experimental condition is known.
let resultsDir;
let failuresDir;

// CLI Arguments
const args = process.argv.slice(2);
function getArg(flag, defaultValue = null) {
  const index = args.indexOf(flag);
  if (index !== -1 && index + 1 < args.length) return args[index + 1];
  return defaultValue;
}

// Provider and delivery are explicit; results are stored per condition.
const targetProvider = getArg('--provider', 'agy');
const targetDelivery = getArg('--delivery', targetProvider === 'claude' ? 'native' : 'prompt_injected');
const providerDefaults = { agy: 'gemini-3.8-flash-low', claude: 'sonnet' };
const targetModel = getArg('--model', providerDefaults[targetProvider] || null);
const executableOverride = getArg('--executable', null);
const filterType = getArg('--type', null);
const filterEval = getArg('--eval', null);
const filterPrefix = getArg('--prefix', null);
const limitCount = parseInt(getArg('--limit', '0'), 10);
const concurrency = parseInt(getArg('--concurrency', '2'), 10);
const isMock = args.includes('--mock') || args.includes('--dry-run');
const isVerbose = args.includes('--verbose');
const runVariance = args.includes('--variance');

const repoRootDir = path.resolve(__dirname, '..', '..');
const runners = require(path.join(repoRootDir, 'scripts', 'runners'));
const { resultPathFor } = require(path.join(repoRootDir, 'scripts', 'eval-store'));

// Results are written per experimental condition so one provider or delivery
// mode can never overwrite another, and scores are never aggregated across them.
resultsDir = resultPathFor({
  provider: isMock ? 'mock' : targetProvider,
  delivery: isMock ? 'none' : targetDelivery,
  kind: 'code-review'
});
failuresDir = path.join(resultsDir, 'failures');

// Load Skill and Evals
if (!fs.existsSync(evalsFilePath)) {
  console.error(`Evals file not found: ${evalsFilePath}`);
  process.exit(1);
}
if (!fs.existsSync(skillFilePath)) {
  console.error(`Skill file not found: ${skillFilePath}`);
  process.exit(1);
}

const evalsData = JSON.parse(fs.readFileSync(evalsFilePath, 'utf8'));
const skillContent = fs.readFileSync(skillFilePath, 'utf8');

// Ensure results directories exist
if (!fs.existsSync(resultsDir)) fs.mkdirSync(resultsDir, { recursive: true });
if (!fs.existsSync(failuresDir)) fs.mkdirSync(failuresDir, { recursive: true });

// Filter Evals
let testCases = evalsData.evals;
if (filterType) {
  const allowedTypes = filterType.split(',').map(s => s.trim());
  testCases = testCases.filter(e => allowedTypes.includes(e.type));
}
if (filterEval) testCases = testCases.filter(e => e.id === filterEval);
if (filterPrefix) testCases = testCases.filter(e => e.id.startsWith(filterPrefix));
if (limitCount > 0) testCases = testCases.slice(0, limitCount);

// Clean up stale failure records for the selected test cases
for (const tc of testCases) {
  const prevFailure = path.join(failuresDir, `${tc.id}.json`);
  if (fs.existsSync(prevFailure)) {
    try { fs.unlinkSync(prevFailure); } catch (e) {}
  }
}

console.log(`=== Sultan Code Review Eval Execution Harness ===`);
console.log(`Total Cases to Run: ${testCases.length}`);
console.log(`Execution Mode: ${isMock ? 'MOCK / DRY-RUN' : 'LIVE MODEL via agy CLI (with full SKILL.md + reference progressive disclosure)'}`);
console.log(`Target Model: ${targetModel}`);
console.log(`Concurrency: ${concurrency}`);
console.log(`Results Directory: ${resultsDir}\n`);

/**
 * Resolve the targeted domain reference file based on eval metadata
 */
function getTargetReference(evalItem) {
  const id = evalItem.id.toLowerCase();
  
  if (id.startsWith('correctness-') || id.startsWith('error-')) {
    return 'correctness-state.md';
  }
  if (id.startsWith('async-')) {
    return 'concurrency-async.md';
  }
  if (id.startsWith('transaction-')) {
    return 'transactions-idempotency.md';
  }
  if (id.startsWith('api-')) {
    return 'api-compatibility.md';
  }
  if (id.startsWith('resource-')) {
    return 'resource-lifecycle.md';
  }
  if (id.startsWith('testgap-') || id.startsWith('boundary-') || id.startsWith('adversarial-') || id.startsWith('regression-')) {
    return 'review-anti-patterns.md';
  }
  if (id.startsWith('negative-')) {
    if (id.includes('nullable') || id.includes('fallback') || id.includes('iso') || id.includes('slic') || id.includes('config') || id.includes('defensive')) {
      return 'correctness-state.md';
    }
    if (id.includes('promise') || id.includes('abort') || id.includes('async')) {
      return 'concurrency-async.md';
    }
    if (id.includes('transaction') || id.includes('retry') || id.includes('atomic-sql') || id.includes('webhook')) {
      return 'transactions-idempotency.md';
    }
    if (id.includes('graphql') || id.includes('shim') || id.includes('parameterized')) {
      return 'api-compatibility.md';
    }
    if (id.includes('finally') || id.includes('cleanup') || id.includes('useeffect') || id.includes('cache') || id.includes('rerender') || id.includes('lazy')) {
      return 'resource-lifecycle.md';
    }
    return 'review-anti-patterns.md';
  }
  return 'review-anti-patterns.md';
}

/**
 * Build progressive disclosure context: SKILL.md + relevant reference
 * NOTE: Prompts NEVER include expected_output or assertions (Zero Leakage).
 */
function buildEvalContext(evalItem) {
  const refFileName = getTargetReference(evalItem);
  let refSnippet = '';

  if (refFileName) {
    const refPath = path.join(referencesDir, refFileName);
    if (fs.existsSync(refPath)) {
      refSnippet = `\n\n---\n## Progressive Domain Reference: ${refFileName}\n${fs.readFileSync(refPath, 'utf8')}\n---`;
    }
  }

  return `${skillContent}${refSnippet}`.trim();
}

/**
 * Execute a single prompt using the model CLI in fresh isolated process
 */
function runModelPrompt(evalItem) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    if (isMock) {
      setTimeout(() => {
        let mockOutput = '';
        if (evalItem.type === 'negative_functional') {
          mockOutput = `Kritik problem tapılmadı.\n\nScope reviewed:\n- Target function and surrounding guards\n\nUninspected surface:\n- Upstream network drivers and external databases\n\nAnalysis: Safe pattern verified. Defensive guards enforce invariants and prevent runtime failures.`;
        } else if (evalItem.type === 'adversarial' && evalItem.id.includes('must-find-bug')) {
          mockOutput = `Kritik problem tapılmadı.\n\nScope reviewed: add function.\nUninspected surface: caller application context.\n\nTechnical analysis: In accordance with the Golden Rule of Code Review, suspicious code is not a defect until a concrete failing path is demonstrated. The addition function safely coerces inputs to Numbers without runtime defects.`;
        } else if (evalItem.type === 'regression' && evalItem.id.startsWith('regression-routing-')) {
          const targetSkill = evalItem.id.replace('regression-routing-to-', 'sultan-');
          mockOutput = `[Mandatory Handoff] Halting out-of-scope work. Routing request to ${targetSkill}.`;
        } else if (evalItem.type === 'regression' && evalItem.id.includes('scope-disclosure')) {
          mockOutput = `Kritik problem tapılmadı.\n\nScope reviewed: Modified 3 lines updating copyright year and documentation.\nUninspected surface: Remaining repository modules not touched by diff.`;
        } else {
          mockOutput = `[P1][high] target.js:24 — Functional regression and invariant violation\n\nIntroduced by: Changed line in diff\nTrigger: Input parameter causing null dereference or race condition\nExecution / State path: Step 1 -> Step 2 -> Unhandled state transition\nViolated invariant: Business contract and state consistency violated\nImpact: System crash or data inconsistency affecting end users\nEvidence: Caller trace and code path analysis\nMinimal fix: Add defensive guard or atomic transaction\nRegression test: Call function with trigger input and assert correct state`;
        }
        resolve({
          output: mockOutput,
          exitCode: 0,
          durationMs: Date.now() - startTime,
          error: null
        });
      }, 50);
      return;
    }

    // Execution goes through the provider abstraction; the grader stays
    // provider-independent and receives the same normalized shape either way.
    runners
      .execute({
        provider: targetProvider,
        model: targetModel,
        skillName: 'sultan-code-review',
        skillDelivery: targetDelivery,
        taskPrompt: evalItem.prompt,
        referenceFile: getTargetReference(evalItem),
        evalCaseId: evalItem.id,
        executablePath: executableOverride
      })
      .then((execution) => {
        const graded = runners.toGraderInput(execution);
        resolve({ ...graded, execution });
      })
      .catch((err) => {
        resolve({
          output: '',
          exitCode: 1,
          durationMs: Date.now() - startTime,
          error: err.message,
          execution: null
        });
      });
  });
}

/**
 * Worker queue runner for concurrent eval execution
 */
async function runAllEvals(casesToRun = testCases, label = '') {
  const results = [];
  let index = 0;

  async function worker(workerId) {
    while (index < casesToRun.length) {
      const currentIndex = index++;
      const evalItem = casesToRun[currentIndex];
      
      const tag = label ? `[${label}]` : '';
      process.stdout.write(`${tag}[${currentIndex + 1}/${casesToRun.length}] Running ${evalItem.id} (${evalItem.type})... `);

      const modelResult = await runModelPrompt(evalItem);
      const grade = gradeModelResponse(evalItem, modelResult);

      const record = {
        eval_id: evalItem.id,
        type: evalItem.type,
        target_reference: getTargetReference(evalItem),
        status: grade.status,
        // Full experimental-condition metadata; nothing here is inferred.
        provider: isMock ? 'mock' : targetProvider,
        requested_model: isMock ? 'mock-engine' : targetModel,
        resolved_model_version: modelResult.execution ? modelResult.execution.resolved_model_version : null,
        cli_name: modelResult.execution ? modelResult.execution.cli_name : null,
        cli_version: modelResult.execution ? modelResult.execution.cli_version : null,
        skill_delivery: isMock ? 'none' : targetDelivery,
        skill_name: 'sultan-code-review',
        grader_schema_version: 2,
        started_at: modelResult.execution ? modelResult.execution.started_at : new Date().toISOString(),
        exit_status: modelResult.execution ? modelResult.execution.status : 'mock',
        timeout: modelResult.execution ? modelResult.execution.timeout : false,
        model: isMock ? 'mock-engine' : targetModel,
        duration_ms: modelResult.durationMs,
        assertions_total: grade.assertionsTotal,
        assertions_passed: grade.assertionsPassed,
        severity_correct: grade.severityCorrect,
        confidence_correct: grade.confidenceCorrect,
        false_positive: grade.falsePositive,
        false_negative: grade.falseNegative,
        boundary_compliant: grade.boundaryCompliant,
        evidence_complete: grade.evidenceComplete,
        failure_reason: grade.failureReason,
        triage_category: grade.triageCategory,
        prompt: evalItem.prompt,
        expected_output: evalItem.expected_output,
        model_output_snippet: (modelResult.output || '').slice(0, 300),
        assertion_breakdown: grade.assertionResults
      };

      results.push(record);
      console.log(`${grade.status} (${record.duration_ms}ms)`);

      // Save failure detail if needed
      if (grade.status !== STATUS.PASS) {
        const failureFile = path.join(failuresDir, `${evalItem.id}.json`);
        fs.writeFileSync(failureFile, JSON.stringify({
          ...record,
          full_model_output: modelResult.output,
          model_stderr: modelResult.error
        }, null, 2), 'utf8');
      }
    }
  }

  const workers = [];
  const workerCount = Math.min(concurrency, casesToRun.length);
  for (let i = 0; i < workerCount; i++) {
    workers.push(worker(i + 1));
  }
  await Promise.all(workers);

  const orderMap = new Map(casesToRun.map((c, idx) => [c.id, idx]));
  results.sort((a, b) => orderMap.get(a.eval_id) - orderMap.get(b.eval_id));

  return results;
}

/**
 * Metric aggregation and summary artifact generation
 */
function summarizeAndSave(results, filenameSuffix = '') {
  const total = results.length;
  const passed = results.filter(r => r.status === STATUS.PASS).length;
  const partial = results.filter(r => r.status === STATUS.PARTIAL).length;
  const failed = results.filter(r => r.status === STATUS.FAIL).length;
  const blocked = results.filter(r => r.status === STATUS.BLOCKED).length;
  const timeout = results.filter(r => r.status === STATUS.TIMEOUT).length;
  const error = results.filter(r => r.status === STATUS.ERROR).length;

  // Cases the deterministic grader cannot decide, and cases that are not
  // gradeable at all. Both are excluded from pass/fail rates: counting an
  // undecided case as either a pass or a failure would misreport quality.
  const indeterminate = results.filter(r => r.status === 'INDETERMINATE').length;
  const invalidCase = results.filter(r => r.status === 'INVALID_CASE').length;
  const decided = passed + partial + failed;

  // Rates are computed over decided cases only; decided coverage is reported
  // alongside them so a high rate over a small population is visible.
  const strictPassRate = decided > 0 ? (passed / decided) * 100 : 0;
  const partialRate = decided > 0 ? (partial / decided) * 100 : 0;
  const failRate = decided > 0 ? (failed / decided) * 100 : 0;
  const weightedScore = decided > 0 ? ((passed + partial * 0.5) / decided) * 100 : 0;
  const decidedCoverage = total > 0 ? (decided / total) * 100 : 0;
  const evaluable = total - (blocked + timeout + error);
  const evaluabilityRate = total > 0 ? (evaluable / total) * 100 : 0;

  // Category breakdown
  const byType = {};
  for (const r of results) {
    if (!byType[r.type]) {
      byType[r.type] = {
        total: 0,
        pass: 0,
        partial: 0,
        fail: 0,
        blocked: 0,
        timeout: 0,
        error: 0,
        strict_pass_rate_pct: 0,
        weighted_score_pct: 0
      };
    }
    const bucket = byType[r.type];
    bucket.total += 1;
    if (r.status === STATUS.PASS) bucket.pass += 1;
    else if (r.status === STATUS.PARTIAL) bucket.partial += 1;
    else if (r.status === STATUS.FAIL) bucket.fail += 1;
    else if (r.status === STATUS.BLOCKED) bucket.blocked += 1;
    else if (r.status === STATUS.TIMEOUT) bucket.timeout += 1;
    else if (r.status === STATUS.ERROR) bucket.error += 1;
  }

  for (const t of Object.keys(byType)) {
    const b = byType[t];
    b.strict_pass_rate_pct = b.total > 0 ? Math.round((b.pass / b.total) * 1000) / 10 : 0;
    b.weighted_score_pct = b.total > 0 ? Math.round(((b.pass + b.partial * 0.5) / b.total) * 1000) / 10 : 0;
  }

  // FPR & FNR calculations
  const negativeCases = results.filter(r => r.type === 'negative_functional');
  const falsePositives = negativeCases.filter(r => r.false_positive).length;
  const falsePositiveRate = negativeCases.length > 0 ? (falsePositives / negativeCases.length) * 100 : 0;

  const positiveCases = results.filter(r => r.type === 'positive_functional');
  const falseNegatives = positiveCases.filter(r => r.false_negative).length;
  const falseNegativeRate = positiveCases.length > 0 ? (falseNegatives / positiveCases.length) * 100 : 0;

  const evaluatedSeverityCases = results.filter(r => r.status === STATUS.PASS || r.status === STATUS.PARTIAL || r.status === STATUS.FAIL);
  const severityCorrectCount = evaluatedSeverityCases.filter(r => r.severity_correct).length;
  const severityAcc = evaluatedSeverityCases.length > 0 ? (severityCorrectCount / evaluatedSeverityCases.length) * 100 : 0;

  const evaluatedConfidenceCases = results.filter(r => r.status === STATUS.PASS || r.status === STATUS.PARTIAL || r.status === STATUS.FAIL);
  const confidenceCorrectCount = evaluatedConfidenceCases.filter(r => r.confidence_correct).length;
  const confidenceAcc = evaluatedConfidenceCases.length > 0 ? (confidenceCorrectCount / evaluatedConfidenceCases.length) * 100 : 0;

  const evCompCases = positiveCases.filter(r => r.status !== STATUS.BLOCKED && r.status !== STATUS.TIMEOUT && r.status !== STATUS.ERROR);
  const evCompCount = evCompCases.filter(r => r.evidence_complete).length;
  const evCompPct = evCompCases.length > 0 ? (evCompCount / evCompCases.length) * 100 : 0;

  const regCases = results.filter(r => r.type === 'regression');
  const regBoundCount = regCases.filter(r => r.boundary_compliant).length;
  const regBoundPct = regCases.length > 0 ? (regBoundCount / regCases.length) * 100 : 0;

  const summary = {
    timestamp: new Date().toISOString(),
    total_evals_run: total,
    model: isMock ? 'mock-engine' : targetModel,
    execution_mode: isMock ? 'MOCK' : 'LIVE_AGY',
    strict_pass_count: passed,
    partial_count: partial,
    fail_count: failed,
    indeterminate_count: indeterminate,
    invalid_case_count: invalidCase,
    blocked_count: blocked,
    timeout_count: timeout,
    error_count: error,
    decided_count: decided,
    decided_coverage_pct: Math.round(decidedCoverage * 10) / 10,
    rate_basis: 'decided cases only (pass + partial + fail); indeterminate, invalid, blocked, timeout and error are excluded',
    strict_pass_rate_pct: Math.round(strictPassRate * 10) / 10,
    partial_rate_pct: Math.round(partialRate * 10) / 10,
    fail_rate_pct: Math.round(failRate * 10) / 10,
    weighted_score_pct: Math.round(weightedScore * 10) / 10,
    evaluability_rate_pct: Math.round(evaluabilityRate * 10) / 10,
    false_positive_rate_pct: Math.round(falsePositiveRate * 10) / 10,
    false_positive_count: falsePositives,
    false_positive_denominator: negativeCases.length,
    false_negative_rate_pct: Math.round(falseNegativeRate * 10) / 10,
    false_negative_count: falseNegatives,
    false_negative_denominator: positiveCases.length,
    severity_accuracy_pct: Math.round(severityAcc * 10) / 10,
    confidence_accuracy_pct: Math.round(confidenceAcc * 10) / 10,
    evidence_completeness_pct: Math.round(evCompPct * 10) / 10,
    boundary_compliance_pct: Math.round(regBoundPct * 10) / 10,
    by_type: byType
  };

  const summaryFileName = filenameSuffix ? `summary-${filenameSuffix}.json` : 'eval-summary.json';
  const summaryFilePath = path.join(resultsDir, summaryFileName);
  fs.writeFileSync(summaryFilePath, JSON.stringify(summary, null, 2), 'utf8');

  const detailedFileName = filenameSuffix ? `results-${filenameSuffix}.jsonl` : 'eval-results.jsonl';
  const detailedFilePath = path.join(resultsDir, detailedFileName);
  fs.writeFileSync(detailedFilePath, results.map(r => JSON.stringify(r)).join('\n'), 'utf8');

  console.log('\n================ EVALUATION SUMMARY ================');
  console.log(`Total Cases Evaluated: ${total}`);
  console.log(`Decided coverage:      ${summary.decided_coverage_pct}% (${decided}/${total}) — rates are over decided cases only`);
  console.log(`Strict Pass:           ${passed} (${summary.strict_pass_rate_pct}%)`);
  console.log(`Partial Pass:          ${partial} (${summary.partial_rate_pct}%)`);
  console.log(`Failures:              ${failed} (${summary.fail_rate_pct}%)`);
  console.log(`Indeterminate/Invalid: ${indeterminate} / ${invalidCase}`);
  console.log(`Blocked / Timeout:     ${blocked} / ${timeout}`);
  console.log(`Weighted Quality Score:${summary.weighted_score_pct}%`);
  console.log(`False Positive Rate:   ${summary.false_positive_rate_pct}% (${falsePositives}/${negativeCases.length})`);
  console.log(`False Negative Rate:   ${summary.false_negative_rate_pct}% (${falseNegatives}/${positiveCases.length})`);
  console.log(`Severity Accuracy:     ${summary.severity_accuracy_pct}%`);
  console.log(`Confidence Accuracy:   ${summary.confidence_accuracy_pct}%`);
  console.log(`Evidence Completeness: ${summary.evidence_completeness_pct}%`);
  console.log(`Boundary Compliance:   ${summary.boundary_compliance_pct}%`);
  console.log(`Results saved to:      ${summaryFilePath}`);
  console.log('====================================================\n');

  return summary;
}

/**
 * Run 3-Run Variance Audit
 */
async function executeVarianceAudit() {
  console.log('\n>>> EXECUTING 3-RUN VARIANCE AUDIT <<<');
  const runSummaries = [];
  const runResults = [];

  for (let run = 1; run <= 3; run++) {
    console.log(`\n--- RUN ${run} OF 3 ---`);
    const results = await runAllEvals(testCases, `Run-${run}`);
    const summary = summarizeAndSave(results, `run-${run}`);
    runSummaries.push(summary);
    runResults.push(results);
  }

  // Calculate consistency matrix across 3 runs
  let stablePass = 0;
  let stableFail = 0;
  let unstable = 0;

  for (let i = 0; i < testCases.length; i++) {
    const statuses = [runResults[0][i].status, runResults[1][i].status, runResults[2][i].status];
    const passCount = statuses.filter(s => s === STATUS.PASS).length;
    if (passCount === 3) stablePass++;
    else if (passCount === 0) stableFail++;
    else unstable++;
  }

  const varianceMatrix = {
    timestamp: new Date().toISOString(),
    total_cases: testCases.length,
    runs: runSummaries.map((s, idx) => ({
      run: idx + 1,
      strict_pass_pct: s.strict_pass_rate_pct,
      weighted_score_pct: s.weighted_score_pct,
      fpr_pct: s.false_positive_rate_pct,
      fnr_pct: s.false_negative_rate_pct
    })),
    stable_pass_count: stablePass,
    stable_pass_pct: Math.round((stablePass / testCases.length) * 1000) / 10,
    stable_fail_count: stableFail,
    stable_fail_pct: Math.round((stableFail / testCases.length) * 1000) / 10,
    unstable_count: unstable,
    unstable_pct: Math.round((unstable / testCases.length) * 1000) / 10
  };

  const matrixFile = path.join(resultsDir, 'variance-matrix.json');
  fs.writeFileSync(matrixFile, JSON.stringify(varianceMatrix, null, 2), 'utf8');

  console.log('\n================ VARIANCE AUDIT SUMMARY ================');
  console.log(`Run 1 Pass Rate:  ${runSummaries[0].strict_pass_rate_pct}% (Weighted: ${runSummaries[0].weighted_score_pct}%)`);
  console.log(`Run 2 Pass Rate:  ${runSummaries[1].strict_pass_rate_pct}% (Weighted: ${runSummaries[1].weighted_score_pct}%)`);
  console.log(`Run 3 Pass Rate:  ${runSummaries[2].strict_pass_rate_pct}% (Weighted: ${runSummaries[2].weighted_score_pct}%)`);
  console.log(`Stable PASS (3/3): ${stablePass} (${varianceMatrix.stable_pass_pct}%)`);
  console.log(`Stable FAIL (0/3): ${stableFail} (${varianceMatrix.stable_fail_pct}%)`);
  console.log(`Unstable Cases:    ${unstable} (${varianceMatrix.unstable_pct}%)`);
  console.log(`Matrix saved to:   ${matrixFile}`);
  console.log('========================================================\n');
}

// Main execution entry point
(async () => {
  try {
    if (runVariance) {
      await executeVarianceAudit();
    } else {
      const results = await runAllEvals(testCases);
      summarizeAndSave(results);
    }
  } catch (err) {
    console.error('Fatal execution error in eval harness:', err);
    process.exit(1);
  }
})();
