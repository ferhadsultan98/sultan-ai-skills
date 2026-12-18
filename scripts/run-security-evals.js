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

// Use --provider to select a runtime. Conditions are stored independently.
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

if (!testCases.length || !(concurrency >= 1)) throw Error('No cases selected or invalid concurrency');
// Clean up stale failure records for the selected test cases
for (const tc of testCases) {
  if (!/^[a-zA-Z0-9_-]+$/.test(tc.id)) throw Error('Invalid case ID');
  const prevFailure = path.join(failuresDir, `${tc.id}.json`);
  if (fs.existsSync(prevFailure)) {
    try { fs.unlinkSync(prevFailure); } catch (e) {}
  }
}

console.log(`=== Sultan Security Eval Execution Harness ===`);
console.log(`Total Cases to Run: ${testCases.length}`);
console.log(`Execution Mode: ${isMock ? 'MOCK / DRY-RUN' : targetProvider + ' / ' + targetDelivery}`);
console.log(`Target Model: ${targetModel}`);
console.log(`Concurrency: ${concurrency}`);
console.log(`Results Directory: ${resultsDir}\n`);

/**
 * Resolve the targeted domain reference file based on eval metadata
 */
function getTargetReference(evalItem) {
  const id = evalItem.id.toLowerCase();
  if (id.startsWith('fixture-')) return 'logging-detection.md';
  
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
        classification_correct: evalItem.ground_truth?.expected_classification ? grade.classificationCorrect : null,
        severity_correct: evalItem.ground_truth?.expected_severity ? grade.severityCorrect : null,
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
function summarizeAndSave(results, suffix = '') {
  const {quality, enforce} = require(path.join(root, 'scripts', 'quality'));
  const {writeRun, writeSummary} = require(path.join(root, 'scripts', 'eval-store'));
  const summary = quality(results, {
    provider: isMock ? 'mock' : targetProvider, model: isMock ? 'mock-engine' : targetModel,
    delivery: isMock ? 'none' : targetDelivery, corpus: 'security'
  });
  const name = suffix ? 'summary-' + suffix : 'latest-summary';
  const rows = suffix ? 'results-' + suffix : 'latest-results';
  writeSummary(resultsDir, name + '.json', summary);
  writeRun(resultsDir, rows + '.jsonl', results);
  console.log('Decided', summary.decided, '/', summary.total, 'Pass %', summary.strict_pass_rate_pct,
    'Quality gate', summary.quality_status);
  enforce(summary, args);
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
