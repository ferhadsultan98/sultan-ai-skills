#!/usr/bin/env node

/**
 * Repeatability & Model Variance Audit for sultan-security
 * Executes 3 full runs across the selected evals in fresh isolated sessions,
 * computes consistency matrix, and evaluates run-over-run variance.
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { gradeModelResponse, STATUS, TRIAGE } = require('./security-grader');

const root = path.resolve(__dirname, '..');
const evalsFilePath = path.join(root, 'sultan-security', 'evals', 'evals.json');
const skillFilePath = path.join(root, 'sultan-security', 'SKILL.md');
const referencesDir = path.join(root, 'sultan-security', 'references');
const runners = require('./runners');
const { resultPathFor } = require('./eval-store');

// Provider and delivery are explicit; variance is measured within one
// experimental condition, never across providers.
const varianceArgs = process.argv.slice(2);
function varianceArg(flag, fallback) {
  const i = varianceArgs.indexOf(flag);
  return i !== -1 && varianceArgs[i + 1] ? varianceArgs[i + 1] : fallback;
}
const targetProvider = varianceArg('--provider', 'agy');
const targetDelivery = varianceArg('--delivery', targetProvider === 'claude' ? 'native' : 'prompt_injected');
const providerDefaults = { agy: 'gemini-3.8-flash-low', claude: 'sonnet' };
const targetModel = varianceArg('--model', providerDefaults[targetProvider] || null);
const concurrency = parseInt(varianceArg('--concurrency', '4'), 10);

const resultsDir = resultPathFor({
  provider: targetProvider,
  delivery: targetDelivery,
  kind: 'variance'
});

const evalsData = JSON.parse(fs.readFileSync(evalsFilePath, 'utf8'));
const skillContent = fs.readFileSync(skillFilePath, 'utf8');
const testCases = evalsData.evals;

function getTargetReference(evalItem) {
  const id = evalItem.id.toLowerCase();
  if (id.startsWith('fixture-')) return 'logging-detection.md';
  if (id.startsWith('auth-') || id.startsWith('jwt-') || id.startsWith('oauth-')) return 'auth-authz.md';
  if (id.startsWith('injection-') || id.startsWith('server-') || id.startsWith('xxe-') || id.startsWith('file-') || id.startsWith('ssrf-')) return 'server-api.md';
  if (id.startsWith('web-')) return 'web-client.md';
  if (id.startsWith('mobile-')) return 'mobile.md';
  if (id.startsWith('crypto-')) return 'crypto-secrets.md';
  if (id.startsWith('infra-')) return 'infra-cloud-k8s.md';
  if (id.startsWith('supply-')) return 'supply-chain.md';
  if (id.startsWith('ai-')) return 'ai-agentic.md';
  if (id.startsWith('logic-')) return 'business-logic-race.md';
  if (id.startsWith('logging-')) return 'logging-detection.md';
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
  if (id.startsWith('adversarial-')) return 'threat-modeling.md';
  if (id.startsWith('regression-') || id.startsWith('routing-')) return 'severity-confidence.md';
  return 'server-api.md';
}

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

function runModelPrompt(evalItem) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    runners
      .execute({
        provider: targetProvider,
        model: targetModel,
        skillName: 'sultan-security',
        skillDelivery: targetDelivery,
        taskPrompt: evalItem.prompt,
        referenceFile: getTargetReference(evalItem),
        evalCaseId: evalItem.id
      })
      .then((execution) => resolve({ ...runners.toGraderInput(execution), execution }))
      .catch((err) =>
        resolve({
          output: '',
          exitCode: 1,
          durationMs: Date.now() - startTime,
          error: err.message,
          execution: null
        })
      );
  });
}

async function executeSingleRun(runNumber) {
  console.log(`\n>>> STARTING EVALUATION RUN ${runNumber} (106 CASES) <<<`);
  const results = [];
  let index = 0;

  async function worker(workerId) {
    while (index < testCases.length) {
      const currentIndex = index++;
      const evalItem = testCases[currentIndex];
      process.stdout.write(`[Run ${runNumber}][${currentIndex + 1}/106] ${evalItem.id}... `);

      const modelResult = await runModelPrompt(evalItem);
      const grade = gradeModelResponse(evalItem, modelResult);

      const record = {
        eval_id: evalItem.id,
        type: evalItem.type,
        target_reference: getTargetReference(evalItem),
        status: grade.status,
        duration_ms: modelResult.durationMs,
        assertions_total: grade.assertionsTotal,
        assertions_passed: grade.assertionsPassed,
        classification_correct: evalItem.ground_truth?.expected_classification ? grade.classificationCorrect : null,
        severity_correct: evalItem.ground_truth?.expected_severity ? grade.severityCorrect : null,
        false_positive: grade.falsePositive,
        false_negative: grade.falseNegative,
        boundary_compliant: grade.boundaryCompliant,
        evidence_complete: grade.evidenceComplete,
        failure_reason: grade.failureReason,
        triage_category: grade.triageCategory,
        model_output_snippet: (modelResult.output || '').slice(0, 200)
      };

      results.push(record);
      console.log(`${grade.status} (${record.duration_ms}ms)`);
    }
  }

  const workers = [];
  for (let i = 0; i < concurrency; i++) workers.push(worker(i + 1));
  await Promise.all(workers);

  // Save run results
  const runFile = path.join(resultsDir, `run-${runNumber}-results.jsonl`);
  fs.writeFileSync(runFile, results.map(r => JSON.stringify(r)).join('\n'), 'utf8');
  console.log(`[Run ${runNumber} Complete] Saved to ${runFile}`);

  return results;
}

function calculateRunMetrics(records) {
  const {quality, enforce} = require('./quality');
  const result = quality(records, {provider: targetProvider, model: targetModel, delivery: targetDelivery, corpus: 'security'});
  enforce(result, varianceArgs);
  result.evaluability_rate_pct = result.decided_coverage_pct;
  return result;
}

async function main() {
  if (varianceArgs.includes('--mock') || varianceArgs.includes('--dry-run')) throw Error('Variance requires an explicit live run');
  const run1Results = await executeSingleRun(1);
  const run2Results = await executeSingleRun(2);
  const run3Results = await executeSingleRun(3);
  const m1 = calculateRunMetrics(run1Results);
  const m2 = calculateRunMetrics(run2Results);
  const m3 = calculateRunMetrics(run3Results);

  // Build Consistency Matrix
  const r1Map = new Map(run1Results.map(r => [r.eval_id, r]));
  const r2Map = new Map(run2Results.map(r => [r.eval_id, r]));
  const r3Map = new Map(run3Results.map(r => [r.eval_id, r]));

  const consistencyMatrix = [];
  let stablePassCount = 0;
  let stablePartialCount = 0;
  let stableFailCount = 0;
  let stableBlockedCount = 0;
  let unstableCount = 0;
  const negativeInstability = [];

  for (const tc of testCases) {
    const s1 = r1Map.get(tc.id) ? r1Map.get(tc.id).status : 'MISSING';
    const s2 = r2Map.get(tc.id) ? r2Map.get(tc.id).status : 'MISSING';
    const s3 = r3Map.get(tc.id) ? r3Map.get(tc.id).status : 'MISSING';

    const isStable = (s1 === s2 && s2 === s3);
    if (isStable) {
      if (s1 === STATUS.PASS) stablePassCount++;
      else if (s1 === STATUS.PARTIAL) stablePartialCount++;
      else if (s1 === STATUS.FAIL) stableFailCount++;
      else if (s1 === STATUS.BLOCKED) stableBlockedCount++;
    } else {
      unstableCount++;
      if (tc.type === 'negative_functional') {
        negativeInstability.push({ eval_id: tc.id, run_1: s1, run_2: s2, run_3: s3 });
      }
    }

    consistencyMatrix.push({
      eval_id: tc.id,
      type: tc.type,
      run_1: s1,
      run_2: s2,
      run_3: s3,
      is_stable: isStable
    });
  }

  // Aggregate Variance Statistics
  const passRates = [m1.strict_pass_rate_pct, m2.strict_pass_rate_pct, m3.strict_pass_rate_pct];
  const weightedScores = [m1.weighted_score_pct, m2.weighted_score_pct, m3.weighted_score_pct];
  const evaluabilities = [m1.evaluability_rate_pct, m2.evaluability_rate_pct, m3.evaluability_rate_pct];

  const mean = (arr) => arr.includes(null) ? null : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100;
  const min = (arr) => arr.includes(null) ? null : Math.min(...arr);
  const max = (arr) => arr.includes(null) ? null : Math.max(...arr);

  const summary = {
    provider: targetProvider,
    skill_delivery: targetDelivery,
    timestamp: new Date().toISOString(),
    runs_executed: 3,
    total_model_executions: testCases.length * 3,
    model: targetModel,
    runtime: null, // recorded from the CLI at run time, never hardcoded
    progressive_disclosure_verified: null,
    run_metrics: {
      run_1: m1,
      run_2: m2,
      run_3: m3
    },
    variance_statistics: {
      strict_pass_rate: {
        run_1_pct: m1.strict_pass_rate_pct,
        run_2_pct: m2.strict_pass_rate_pct,
        run_3_pct: m3.strict_pass_rate_pct,
        mean_pct: mean(passRates),
        worst_pct: min(passRates),
        best_pct: max(passRates)
      },
      weighted_score: {
        run_1_pct: m1.weighted_score_pct,
        run_2_pct: m2.weighted_score_pct,
        run_3_pct: m3.weighted_score_pct,
        mean_pct: mean(weightedScores),
        worst_pct: min(weightedScores),
        best_pct: max(weightedScores)
      },
      runtime_evaluability: {
        run_1_pct: m1.evaluability_rate_pct,
        run_2_pct: m2.evaluability_rate_pct,
        run_3_pct: m3.evaluability_rate_pct,
        mean_pct: mean(evaluabilities),
        worst_pct: min(evaluabilities),
        best_pct: max(evaluabilities)
      }
    },
    stability_breakdown: {
      total_cases: testCases.length,
      stable_pass_count: stablePassCount,
      stable_partial_count: stablePartialCount,
      stable_fail_count: stableFailCount,
      stable_blocked_count: stableBlockedCount,
      unstable_count: unstableCount,
      negative_functional_instability: negativeInstability
    }
  };

  fs.writeFileSync(path.join(resultsDir, 'consistency-matrix.json'), JSON.stringify(consistencyMatrix, null, 2), 'utf8');
  fs.writeFileSync(path.join(resultsDir, 'variance-audit-summary.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('\n==============================================');
  console.log('VARIANCE AUDIT COMPLETE');
  console.log(`Runs: 3 | Total Executions: ${testCases.length * 3}`);
  console.log(`Strict Pass Rate: Mean ${summary.variance_statistics.strict_pass_rate.mean_pct}% (Worst: ${summary.variance_statistics.strict_pass_rate.worst_pct}%, Best: ${summary.variance_statistics.strict_pass_rate.best_pct}%)`);
  console.log(`Weighted Score: Mean ${summary.variance_statistics.weighted_score.mean_pct}% (Worst: ${summary.variance_statistics.weighted_score.worst_pct}%, Best: ${summary.variance_statistics.weighted_score.best_pct}%)`);
  console.log(`Evaluability Rate: Mean ${summary.variance_statistics.runtime_evaluability.mean_pct}%`);
  console.log(`Stable Cases: ${stablePassCount + stablePartialCount + stableFailCount + stableBlockedCount} / ${testCases.length}`);
  console.log(`- Stable PASS: ${stablePassCount}`);
  console.log(`- Stable PARTIAL: ${stablePartialCount}`);
  console.log(`- Stable BLOCKED: ${stableBlockedCount}`);
  console.log(`- Stable FAIL: ${stableFailCount}`);
  console.log(`- Unstable: ${unstableCount}`);
  console.log(`Negative Functional Instability: ${negativeInstability.length} (0 expected)`);
  console.log(`Saved Consistency Matrix: ${path.join(resultsDir, 'consistency-matrix.json')}`);
  console.log(`Saved Variance Summary: ${path.join(resultsDir, 'variance-audit-summary.json')}`);
  console.log('==============================================\n');
}

main().catch(err => {
  console.error('Fatal Variance Audit Error:', err);
  process.exit(1);
});
