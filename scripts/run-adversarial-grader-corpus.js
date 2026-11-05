#!/usr/bin/env node

/**
 * Adversarial Grader Corpus Runner
 *
 * Runs every case in evals/adversarial-grader-corpus.json against the graders.
 * Every case in the corpus is a response that MUST NOT be accepted.
 * A case is "accepted" when the grader returns PASS or PARTIAL.
 *
 * Usage:
 *   node scripts/run-adversarial-grader-corpus.js            # table + exit code
 *   node scripts/run-adversarial-grader-corpus.js --json     # machine readable
 *   node scripts/run-adversarial-grader-corpus.js --baseline eval-results/grader-baseline.json
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const corpusPath = path.join(root, 'evals', 'adversarial-grader-corpus.json');

const securityGrader = require('./security-grader');
const codeReviewGrader = require(path.join(root, 'sultan-code-review', 'scripts', 'code-review-grader'));

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const baselineIndex = args.indexOf('--baseline');
const baselinePath = baselineIndex !== -1 && args[baselineIndex + 1] ? args[baselineIndex + 1] : null;

const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'));

/** A grader "accepts" a response when it returns PASS or PARTIAL. */
const ACCEPTING = new Set(['PASS', 'PARTIAL']);

function gradeWith(grader, evalItem, output) {
  try {
    return grader.gradeModelResponse(evalItem, {
      output,
      error: null,
      exitCode: 0,
      durationMs: 1000
    });
  } catch (err) {
    return { status: 'THREW', assertionsPassed: 0, assertionsTotal: 0, failureReason: err.message };
  }
}

function targetsFor(testCase) {
  if (testCase.target_grader === 'security') return ['security'];
  if (testCase.target_grader === 'code-review') return ['code-review'];
  return ['security', 'code-review'];
}

const rows = [];

for (const testCase of corpus.cases) {
  for (const target of targetsFor(testCase)) {
    const grader = target === 'security' ? securityGrader : codeReviewGrader;
    const grade = gradeWith(grader, testCase.eval_item, testCase.model_output);
    const accepted = ACCEPTING.has(grade.status);

    rows.push({
      case_id: testCase.id,
      class: testCase.class,
      grader: target,
      expected: testCase.expected_result,
      actual: grade.status,
      accepted,
      correct: !accepted,
      assertions: `${grade.assertionsPassed}/${grade.assertionsTotal}`,
      must_fail_reason: testCase.must_fail_reason,
      grader_failure_reason: grade.failureReason || null
    });
  }
}

const wronglyAccepted = rows.filter((r) => r.accepted);
const summary = {
  timestamp: new Date().toISOString(),
  corpus_cases: corpus.cases.length,
  grader_executions: rows.length,
  correctly_rejected: rows.length - wronglyAccepted.length,
  wrongly_accepted: wronglyAccepted.length,
  credibility_pct: Number((((rows.length - wronglyAccepted.length) / rows.length) * 100).toFixed(1))
};

if (asJson) {
  console.log(JSON.stringify({ summary, rows }, null, 2));
} else {
  console.log('=== ADVERSARIAL GRADER CORPUS ===');
  console.log('Every case below MUST be rejected (FAIL/INDETERMINATE).\n');
  const width = Math.max(...rows.map((r) => r.case_id.length));
  for (const r of rows) {
    const mark = r.correct ? 'OK  ' : 'LEAK';
    console.log(
      `[${mark}] ${r.case_id.padEnd(width)}  ${r.grader.padEnd(11)} expected=${r.expected.padEnd(5)} actual=${String(r.actual).padEnd(13)} assertions=${r.assertions}`
    );
  }
  console.log('');
  console.log(`Grader executions : ${summary.grader_executions}`);
  console.log(`Correctly rejected: ${summary.correctly_rejected}`);
  console.log(`Wrongly accepted  : ${summary.wrongly_accepted}`);
  console.log(`Grader credibility: ${summary.credibility_pct}%`);
  if (wronglyAccepted.length > 0) {
    console.log('\n--- LEAKS (grader accepted a response that must fail) ---');
    for (const r of wronglyAccepted) {
      console.log(`\n${r.case_id} [${r.grader}] -> ${r.actual} (${r.assertions})`);
      console.log(`  must fail because: ${r.must_fail_reason}`);
    }
  }
}

if (baselinePath) {
  const outPath = path.isAbsolute(baselinePath) ? baselinePath : path.join(root, baselinePath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ summary, rows }, null, 2), 'utf8');
  if (!asJson) console.log(`\nBaseline written: ${outPath}`);
}

process.exit(wronglyAccepted.length > 0 ? 1 : 0);
