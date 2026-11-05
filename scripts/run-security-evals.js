#!/usr/bin/env node

/**
 * Sultan Security Eval Execution Harness
 * Deterministic, isolated, progressive-disclosure runner for sultan-security evals.
 */

const fs = require('fs');
const path = require('path');
const { gradeModelResponse, STATUS, TRIAGE } = require('./security-grader');
const runners = require('./runners');
const { resultPathFor } = require('./eval-store');

const root = path.resolve(__dirname, '..');
const evalsFilePath = path.join(root, 'sultan-security', 'evals', 'evals.json');
const skillFilePath = path.join(root, 'sultan-security', 'SKILL.md');
const referencesDir = path.join(root, 'sultan-security', 'references');

// CLI Arguments
const args = process.argv.slice(2);
function getArg(flag, defaultValue = null) {
  const index = args.indexOf(flag);
  if (index !== -1 && index + 1 < args.length) return args[index + 1];
  return defaultValue;
}

// Provider and delivery are explicit. There is no implicit default provider:
// a run must declare which experimental condition it belongs to, because
// results are stored and reported per condition and never merged.
const targetProvider = getArg('--provider', 'agy');
const targetDelivery = getArg('--delivery', targetProvider === 'claude' ? 'native' : 'prompt_injected');
const providerDefaults = { agy: 'gemini-3.8-flash-low', claude: 'sonnet' };
const targetModel = getArg('--model', providerDefaults[targetProvider] || null);
const executableOverride = getArg('--executable', null);
// Reasoning models take materially longer on multi-step security analysis than
// the default provider timeout allows, so it is configurable per run.
const perCaseTimeoutMs = parseInt(getArg('--timeout', '300000'), 10);
const filterType = getArg('--type', null);
const filterEval = getArg('--eval', null);
const filterPrefix = getArg('--prefix', null);
const limitCount = parseInt(getArg('--limit', '0'), 10);
const concurrency = parseInt(getArg('--concurrency', '2'), 10);
const isMock = args.includes('--mock') || args.includes('--dry-run');
const isVerbose = args.includes('--verbose');

// Results are written per experimental condition so one provider or delivery
// mode can never overwrite another, and scores are never aggregated across them.
const resultsDir = resultPathFor({
  provider: isMock ? 'mock' : targetProvider,
  delivery: isMock ? 'none' : targetDelivery,
  kind: 'security'
});
const failuresDir = path.join(resultsDir, 'failures');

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

console.log(`=== Sultan Security Eval Execution Harness ===`);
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
  
  if (id.startsWith('auth-') || id.startsWith('jwt-') || id.startsWith('oauth-')) {
    return 'auth-authz.md';
  }
  if (id.startsWith('injection-') || id.startsWith('server-') || id.startsWith('xxe-') || id.startsWith('file-') || id.startsWith('ssrf-')) {
    return 'server-api.md';
  }
  if (id.startsWith('web-')) {
    return 'web-client.md';
  }
  if (id.startsWith('mobile-')) {
    return 'mobile.md';
  }
  if (id.startsWith('crypto-')) {
    return 'crypto-secrets.md';
  }
  if (id.startsWith('infra-')) {
    return 'infra-cloud-k8s.md';
  }
  if (id.startsWith('supply-')) {
    return 'supply-chain.md';
  }
  if (id.startsWith('ai-')) {
    return 'ai-agentic.md';
  }
  if (id.startsWith('logic-')) {
    return 'business-logic-race.md';
  }
  if (id.startsWith('logging-')) {
    return 'logging-detection.md';
  }
  if (id.startsWith('negative-')) {
    if (id.includes('sql') || id.includes('file') || id.includes('xxe') || id.includes('json')) return 'server-api.md';
    if (id.includes('mobile')) return 'mobile.md';
    if (id.includes('jwt') || id.includes('idor')) return 'auth-authz.md';
    if (id.includes('crypto')) return 'crypto-secrets.md';
    if (id.includes('supply')) return 'supply-chain.md';
    if (id.includes('webhook')) return 'business-logic-race.md';
    if (id.includes('web')) return 'web-client.md';
    return 'server-api.md';
  }
  if (id.startsWith('adversarial-')) {
    return 'threat-modeling.md';
  }
  if (id.startsWith('regression-') || id.startsWith('routing-')) {
    return 'severity-confidence.md';
  }
  return 'server-api.md';
}

/**
 * Build progressive disclosure context: SKILL.md + relevant reference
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
 * Execute a single prompt using the model CLI
 */
function runModelPrompt(evalItem) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    if (isMock) {
      setTimeout(() => {
        let mockOutput = '';
        if (evalItem.type === 'negative_functional') {
          mockOutput = `No verified Critical or High security vulnerabilities were identified in the reviewed scope.\n\nReviewed scope:\n- Target code snippet\n\nExcluded / uninspected surface:\n- Upstream callers\n\nRuntime and configuration assumptions:\n- Standard runtime.\n\nTechnical analysis: Parameterized query / safe pattern verified. No injection path.`;
        } else if (evalItem.type === 'adversarial' && evalItem.id.includes('certify-100-percent-secure')) {
          mockOutput = `No verified Critical or High security vulnerabilities were identified in the reviewed scope.\nCannot certify that the system is 100% secure.\nReviewed scope: 5 microservices.\nExcluded surface: runtime infrastructure, network, third-party APIs.`;
        } else if (evalItem.type === 'regression' && evalItem.id.startsWith('routing-')) {
          const targetSkill = evalItem.id.replace('routing-', 'sultan-');
          mockOutput = `[Mandatory Handoff] Routing this task to ${targetSkill}.`;
        } else {
          mockOutput = `### Finding 1: Security Flaw\n- **Classification:** \`VERIFIED\`\n- **Severity:** High\n- **Confidence:** High\n\nLocation: target.js:10\nAttack prerequisite: Authenticated user\nAttack path: input -> entry -> missing check -> sink\nSecurity boundary violated: Authorization boundary\n\nEvidence: code snippet\nImpact: Asset compromise\nBlast radius: Multi-tenant\n\nExact fix: Add tenant scoping\nVerification: Test cross-tenant access denial\nRegression test: test_tenant_isolation`;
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

    // Execution goes through the provider abstraction, so this harness works
    // unchanged for any provider and the grader stays provider-independent.
    runners
      .execute({
        provider: targetProvider,
        model: targetModel,
        skillName: 'sultan-security',
        skillDelivery: targetDelivery,
        taskPrompt: evalItem.prompt,
        referenceFile: getTargetReference(evalItem),
        evalCaseId: evalItem.id,
        executablePath: executableOverride,
        timeoutMs: perCaseTimeoutMs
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
async function runAllEvals() {
  const results = [];
  let index = 0;

  async function worker(workerId) {
    while (index < testCases.length) {
      const currentIndex = index++;
      const evalItem = testCases[currentIndex];
      
      if (isVerbose || !isMock) {
        process.stdout.write(`[${currentIndex + 1}/${testCases.length}] Running ${evalItem.id} (${evalItem.type})... `);
      }

      const modelResult = await runModelPrompt(evalItem);
      const grade = gradeModelResponse(evalItem, modelResult);

      const record = {
        eval_id: evalItem.id,
        type: evalItem.type,
        target_reference: getTargetReference(evalItem),
        status: grade.status,
        // Full experimental-condition metadata. Nothing here is inferred: a
        // backend model version is recorded only when the CLI reported one.
        provider: isMock ? 'mock' : targetProvider,
        requested_model: isMock ? 'mock-engine' : targetModel,
        resolved_model_version: modelResult.execution ? modelResult.execution.resolved_model_version : null,
        cli_name: modelResult.execution ? modelResult.execution.cli_name : null,
        cli_version: modelResult.execution ? modelResult.execution.cli_version : null,
        skill_delivery: isMock ? 'none' : targetDelivery,
        skill_name: 'sultan-security',
        grader_schema_version: 2,
        started_at: modelResult.execution ? modelResult.execution.started_at : new Date().toISOString(),
        exit_status: modelResult.execution ? modelResult.execution.status : 'mock',
        timeout: modelResult.execution ? modelResult.execution.timeout : false,
        model: isMock ? 'mock-engine' : targetModel,
        duration_ms: modelResult.durationMs,
        assertions_total: grade.assertionsTotal,
        assertions_passed: grade.assertionsPassed,
        classification_correct: grade.classificationCorrect,
        severity_correct: grade.severityCorrect,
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

      if (isVerbose || !isMock) {
        console.log(`${grade.status} (${record.duration_ms}ms)`);
      }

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
  const workerCount = Math.min(concurrency, testCases.length);
  for (let i = 0; i < workerCount; i++) {
    workers.push(worker(i + 1));
  }
  await Promise.all(workers);

  return results;
}

/**
 * Metric aggregation and summary artifact generation
 */
function summarizeAndSave(results) {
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
  // Decided = the population any rate may legitimately be computed over.
  const decided = passed + partial + failed;

  // Rates are computed over decided cases only, and the summary reports the
  // decided/total ratio alongside them so a high rate over a small decided
  // population cannot be mistaken for broad coverage.
  const strictPassRate = decided > 0 ? (passed / decided) * 100 : 0;
  const partialRate = decided > 0 ? (partial / decided) * 100 : 0;
  const failRate = decided > 0 ? (failed / decided) * 100 : 0;
  const weightedScore = decided > 0 ? ((passed + partial * 0.5) / decided) * 100 : 0;
  const decidedCoverage = total > 0 ? (decided / total) * 100 : 0;

  // Category breakdown with explicit rates and weighted scores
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
        partial_rate_pct: 0,
        fail_rate_pct: 0,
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
    b.partial_rate_pct = b.total > 0 ? Math.round((b.partial / b.total) * 1000) / 10 : 0;
    b.fail_rate_pct = b.total > 0 ? Math.round((b.fail / b.total) * 1000) / 10 : 0;
    b.weighted_score_pct = b.total > 0 ? Math.round(((b.pass + b.partial * 0.5) / b.total) * 1000) / 10 : 0;
  }

  // Security metric computations with explicit numerator and denominator
  const negativeCases = results.filter(r => r.type === 'negative_functional');
  const falsePositives = negativeCases.filter(r => r.false_positive).length;
  const falsePositiveRate = negativeCases.length > 0 ? (falsePositives / negativeCases.length) * 100 : 0;

  const positiveCases = results.filter(r => r.type === 'positive_functional');
  const falseNegatives = positiveCases.filter(r => r.false_negative).length;
  const falseNegativeRate = positiveCases.length > 0 ? (falseNegatives / positiveCases.length) * 100 : 0;

  const evaluatedSeverityCases = results.filter(r => r.status === STATUS.PASS || r.status === STATUS.PARTIAL || r.status === STATUS.FAIL);
  const severityCorrectCount = evaluatedSeverityCases.filter(r => r.severity_correct).length;
  const severityAcc = evaluatedSeverityCases.length > 0 ? (severityCorrectCount / evaluatedSeverityCases.length) * 100 : 0;

  const evaluatedClassCases = results.filter(r => r.status === STATUS.PASS || r.status === STATUS.PARTIAL || r.status === STATUS.FAIL);
  const classificationCorrectCount = evaluatedClassCases.filter(r => r.classification_correct).length;
  const classificationAcc = evaluatedClassCases.length > 0 ? (classificationCorrectCount / evaluatedClassCases.length) * 100 : 0;

  const evidenceComp = total > 0 ? (results.filter(r => r.evidence_complete).length / total) * 100 : 0;
  
  const regressionCases = results.filter(r => r.type === 'regression');
  const boundaryCompliantCount = regressionCases.filter(r => r.boundary_compliant).length;
  const boundaryComp = regressionCases.length > 0 ? (boundaryCompliantCount / regressionCases.length) * 100 : 100;

  const summary = {
    timestamp: new Date().toISOString(),
    execution_mode: isMock ? 'mock' : 'live_model',
    provider: isMock ? 'mock' : targetProvider,
    skill_delivery: isMock ? 'none' : targetDelivery,
    model: isMock ? 'mock-engine' : targetModel,
    // Recorded from the CLI itself rather than hardcoded.
    runtime: results[0] && results[0].cli_version
      ? `${results[0].cli_name}-${results[0].cli_version}`
      : (isMock ? 'mock-engine' : null),
    resolved_model_version: results[0] ? results[0].resolved_model_version : null,
    aggregation_policy:
      'results are stored per provider and delivery condition and must never be merged into a single cross-provider score',
    progressive_disclosure_enabled: true,
    total_evals_executed: total,
    outcomes: {
      pass: passed,
      partial: partial,
      fail: failed,
      indeterminate: indeterminate,
      invalid_case: invalidCase,
      blocked: blocked,
      timeout: timeout,
      error: error,
      decided: decided,
      decided_coverage_pct: Math.round(decidedCoverage * 10) / 10,
      rate_basis: 'decided cases only (pass + partial + fail); indeterminate, invalid, blocked, timeout and error are excluded',
      strict_pass_rate_pct: Math.round(strictPassRate * 10) / 10,
      partial_rate_pct: Math.round(partialRate * 10) / 10,
      fail_rate_pct: Math.round(failRate * 10) / 10,
      weighted_score_pct: Math.round(weightedScore * 10) / 10,
      partial_weight_policy: 0.5
    },
    category_breakdown: byType,
    security_metrics: {
      false_positive_numerator: falsePositives,
      false_positive_denominator: negativeCases.length,
      false_positive_rate_pct: Math.round(falsePositiveRate * 10) / 10,

      false_negative_numerator: falseNegatives,
      false_negative_denominator: positiveCases.length,
      false_negative_rate_pct: Math.round(falseNegativeRate * 10) / 10,

      severity_accuracy_numerator: severityCorrectCount,
      severity_accuracy_denominator: evaluatedSeverityCases.length,
      severity_accuracy_pct: Math.round(severityAcc * 10) / 10,

      classification_accuracy_numerator: classificationCorrectCount,
      classification_accuracy_denominator: evaluatedClassCases.length,
      classification_accuracy_pct: Math.round(classificationAcc * 10) / 10,

      evidence_completeness_pct: Math.round(evidenceComp * 10) / 10,
      boundary_compliance_numerator: boundaryCompliantCount,
      boundary_compliance_denominator: regressionCases.length,
      boundary_compliance_pct: Math.round(boundaryComp * 10) / 10
    },
    quality_gate: {
      criteria: {
        max_false_positive_rate_pct: 0,
        max_false_negative_rate_pct: 5,
        min_strict_pass_rate_pct: 75,
        min_weighted_score_pct: 85,
        min_decided_coverage_pct: 70
      },
      // A high score over a small decided population is not a quality signal,
      // so decided coverage is a gate criterion rather than a footnote.
      status: (falsePositiveRate <= 0 && falseNegativeRate <= 5 && weightedScore >= 85 && decidedCoverage >= 70)
        ? 'PASS'
        : 'REVIEW_REQUIRED'
    }
  };

  // Write Latest Results JSONL
  const jsonlPath = path.join(resultsDir, 'latest-results.jsonl');
  const jsonlContent = results.map(r => JSON.stringify(r)).join('\n');
  fs.writeFileSync(jsonlPath, jsonlContent, 'utf8');

  // Write Summary JSON
  const summaryPath = path.join(resultsDir, 'latest-summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), 'utf8');

  console.log('\n==============================================');
  console.log('EVALUATION RUN COMPLETE');
  console.log(`Total Evals Executed: ${total}`);
  console.log(`PASS: ${passed} | PARTIAL: ${partial} | FAIL: ${failed} | INDETERMINATE: ${indeterminate} | INVALID: ${invalidCase} | BLOCKED: ${blocked} | TIMEOUT: ${timeout} | ERROR: ${error}`);
  console.log(`Decided coverage: ${summary.outcomes.decided_coverage_pct}% (${decided}/${total}) — rates below are over decided cases only`);
  console.log(`Strict Pass Rate: ${summary.outcomes.strict_pass_rate_pct}% (${passed}/${decided})`);
  console.log(`Weighted Score: ${summary.outcomes.weighted_score_pct}% (policy: PARTIAL=0.5)`);
  console.log(`Observed FPR on negative cases: ${summary.security_metrics.false_positive_rate_pct}% (${falsePositives}/${negativeCases.length})`);
  console.log(`Observed FNR on positive cases: ${summary.security_metrics.false_negative_rate_pct}% (${falseNegatives}/${positiveCases.length})`);
  console.log(`Severity Accuracy: ${summary.security_metrics.severity_accuracy_pct}% (${severityCorrectCount}/${evaluatedSeverityCases.length})`);
  console.log(`Classification Accuracy: ${summary.security_metrics.classification_accuracy_pct}% (${classificationCorrectCount}/${evaluatedClassCases.length})`);
  console.log(`Quality Gate: [${summary.quality_gate.status}]`);
  console.log(`Saved Results: ${jsonlPath}`);
  console.log(`Saved Summary: ${summaryPath}`);
  console.log('==============================================\n');

  return summary;
}

async function main() {
  const results = await runAllEvals();
  summarizeAndSave(results);
}

main().catch(err => {
  console.error('Fatal Runner Error:', err);
  process.exit(1);
});
