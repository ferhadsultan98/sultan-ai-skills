#!/usr/bin/env node

/**
 * Smoke matrix runner.
 *
 * Runs a small representative set of cases across provider x delivery
 * conditions, stores each condition separately, and verifies that the
 * measurement pipeline is sound before any full corpus run.
 *
 * This checks infrastructure, not model quality:
 *   - metadata is complete and never fabricated
 *   - each condition writes to its own directory
 *   - grading is provider-independent
 *   - timeouts and CLI errors are recorded, not graded as answers
 *   - skill delivery is labelled from the request, not inferred afterwards
 *
 * Usage:
 *   node scripts/run-smoke-matrix.js --conditions claude:native,agy:prompt_injected
 *   node scripts/run-smoke-matrix.js --all
 *   node scripts/run-smoke-matrix.js --all --dry-run
 */

const fs = require('fs');
const path = require('path');

const runners = require('./runners');
const { resultPathFor, writeRun, summarize, writeSummary } = require('./eval-store');

const securityGrader = require('./security-grader');
const codeReviewGrader = require(path.join(__dirname, '..', 'sultan-code-review', 'scripts', 'code-review-grader'));

const root = path.resolve(__dirname, '..');
const matrixPath = path.join(root, 'evals', 'smoke-matrix.json');

const args = process.argv.slice(2);
function getArg(flag, fallback = null) {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}
const dryRun = args.includes('--dry-run');
const runAll = args.includes('--all');
const timeoutMs = parseInt(getArg('--timeout', '180000'), 10);

const ALL_CONDITIONS = [
  { provider: 'claude', delivery: 'native', model: getArg('--claude-model', 'sonnet') },
  { provider: 'claude', delivery: 'prompt_injected', model: getArg('--claude-model', 'sonnet') },
  { provider: 'agy', delivery: 'prompt_injected', model: getArg('--agy-model', 'gemini-3.8-flash-low') }
];

function parseConditions() {
  const raw = getArg('--conditions');
  if (runAll || !raw) return ALL_CONDITIONS;
  return raw.split(',').map((entry) => {
    const [provider, delivery] = entry.split(':');
    const found = ALL_CONDITIONS.find((c) => c.provider === provider && c.delivery === delivery);
    if (!found) throw new Error(`Unknown condition "${entry}"`);
    return found;
  });
}

/** Graders are selected by skill, never by provider. */
function graderFor(skill) {
  if (skill === 'sultan-code-review') return codeReviewGrader;
  return securityGrader;
}

async function main() {
  const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
  const conditions = parseConditions();

  console.log('=== SMOKE MATRIX ===');
  console.log(`Cases: ${matrix.cases.length}`);
  console.log(`Conditions: ${conditions.map((c) => `${c.provider}/${c.delivery}`).join(', ')}`);
  console.log(`Mode: ${dryRun ? 'DRY RUN (no model calls)' : 'LIVE'}\n`);

  const overview = [];

  for (const condition of conditions) {
    const records = [];
    console.log(`--- ${condition.provider} / ${condition.delivery} / ${condition.model} ---`);

    for (const testCase of matrix.cases) {
      process.stdout.write(`  ${testCase.id} ... `);

      if (dryRun) {
        console.log('skipped (dry run)');
        continue;
      }

      let execution;
      try {
        execution = await runners.execute({
          provider: condition.provider,
          model: condition.model,
          skillName: testCase.skill,
          skillDelivery: condition.delivery,
          taskPrompt: testCase.prompt,
          referenceFile: testCase.reference_file,
          evalCaseId: testCase.id,
          timeoutMs
        });
      } catch (err) {
        console.error('EXEC ERROR', err.message);
        execution = {provider:condition.provider, skill_delivery:condition.delivery, requested_model:condition.model,
          status:'spawn_error', exit_code:1, stdout:'', stderr:err.message, duration_ms:0, timeout:false};
      }

      const grader = graderFor(testCase.skill);
      const grade = grader.gradeModelResponse(testCase.eval_item, runners.toGraderInput(execution));

      const record = {
        eval_case_id: testCase.id,
        case_kind: testCase.kind,
        skill_name: testCase.skill,
        eval_type: testCase.eval_item.type,
        provider: execution.provider,
        requested_model: execution.requested_model,
        resolved_model_version: execution.resolved_model_version,
        cli_name: execution.cli_name,
        cli_version: execution.cli_version,
        executable: execution.executable,
        executable_source: execution.executable_source,
        skill_delivery: execution.skill_delivery,
        grader_schema_version: 2,
        started_at: execution.started_at,
        duration_ms: execution.duration_ms,
        exit_status: execution.status,
        exit_code: execution.exit_code,
        timeout: execution.timeout,
        status: grade.status,
        assertions_passed: grade.assertionsPassed,
        assertions_total: grade.assertionsTotal,
        false_positive: grade.falsePositive,
        false_negative: grade.falseNegative,
        triage_category: grade.triageCategory,
        failure_reason: grade.failureReason,
        expectation: testCase.expectation,
        model_output_snippet: (execution.stdout || '').slice(0, 400),
        provider_error: execution.stderr ? execution.stderr.slice(0, 300) : null
      };

      records.push(record);
      console.log(`${grade.status} (${execution.status}, ${execution.duration_ms}ms)`);
    }

    if (dryRun || records.length === 0) continue;

    const dir = resultPathFor({ provider: condition.provider, delivery: condition.delivery, kind: 'smoke' });
    writeRun(dir, 'smoke-results.jsonl', records);
    const summary = summarize(records, {
      provider: condition.provider,
      delivery: condition.delivery,
      model: condition.model,
      corpus: 'smoke-matrix'
    });
    writeSummary(dir, 'smoke-summary.json', summary);

    overview.push(summary);
    console.log(`  -> ${dir}\n`);
  }

  if (overview.length > 0) {
    console.log('=== SMOKE SUMMARY ===');
    for (const s of overview) {
      console.log(
        `${s.provider}/${s.skill_delivery}: total=${s.total} decided=${s.decided} ` +
          `coverage=${s.decided_coverage_pct}% pass=${s.pass} fail=${s.fail} ` +
          `indeterminate=${s.indeterminate} errors=${s.error} timeouts=${s.timeout}`
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
