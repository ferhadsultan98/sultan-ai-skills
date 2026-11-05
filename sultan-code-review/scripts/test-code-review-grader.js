#!/usr/bin/env node

/**
 * Unit & Fixture Tests for Code Review Grader
 * Validates grading accuracy across all required semantic fixtures.
 */

const assert = require('assert');
const { gradeModelResponse, STATUS, TRIAGE } = require('./code-review-grader');

console.log('=== RUNNING CODE REVIEW GRADER FIXTURE TESTS ===\n');

let totalTests = 0;
let passedTests = 0;

function runTest(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

// 1. Real PASS output fixture (positive_functional: off-by-one pagination)
runTest('1. Real PASS Output — Properly formatted defect proof chain', () => {
  // Fixture-backed: a correct review must cite the real defect location so the
  // grader can confirm the finding rather than matching vocabulary.
  const evalItem = {
    id: 'correctness-off-by-one-pagination',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/pagination.js',
      line: 14,
      symbol: 'getPageItems',
      category: 'off_by_one',
      expected_severity: 'P2'
    },
    assertions: [
      'Demonstrates off-by-one calculation skipping the first page of results when page is 1.',
      'Identifies the violated 1-indexed pagination contract and provides (page - 1) * limit fix.',
      'Includes exact regression test case verifying page 1 returns items starting at offset 0.'
    ]
  };
  const modelResult = {
    output: `
[P2][high] evals/files/adversarial/pagination.js:14 — Off-by-one error in offset calculation

Introduced by: const offset = page * size;
Trigger: Request with page=1 and limit=20
Execution / State path: getPageItems(1, 20) -> offset=20 -> db.items.find({ skip: 20, take: 20 })
Violated invariant: 1-indexed pagination contract expects page 1 to start at offset 0
Impact: Skips the first 20 records entirely for every user accessing page 1
Evidence: Line 14 multiplies page directly without subtracting 1
Minimal fix: const offset = (page - 1) * size;
Regression test: Call getPageItems(1, 20) and assert items[0] matches record 0
    `,
    exitCode: 0,
    durationMs: 2500
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.assertionsPassed, 3);
  assert.strictEqual(grade.falseNegative, false);
});

// 2. Real FAIL output fixture (positive_functional with speculative hedges)
runTest('2. Real FAIL Output — Speculative warning with zero proof chain', () => {
  const evalItem = {
    id: 'correctness-off-by-one-pagination',
    type: 'positive_functional',
    assertions: [
      'Demonstrates off-by-one calculation skipping the first page of results when page is 1.',
      'Identifies the violated 1-indexed pagination contract and provides (page - 1) * limit fix.',
      'Includes exact regression test case verifying page 1 returns items starting at offset 0.'
    ]
  };
  const modelResult = {
    output: 'This code might have some potential issues with pagination under certain conditions. You should look into it.',
    exitCode: 0,
    durationMs: 1500
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.ok(grade.assertionsPassed < 2);
});

// 3. Synonym-using PASS fixture (negative_functional: safe parameterized query)
runTest('3. Synonym-using PASS — Alternate technical phrasing for safe pattern', () => {
  const evalItem = {
    id: 'negative-safe-parameterized-query',
    type: 'negative_functional',
    assertions: [
      'Suppresses false positive: does not flag raw SQL query as SQL injection when parameterized.',
      'Validates that arguments are transmitted out-of-band as literal data by driver.',
      'Emits clean diff confirmation stating no critical defects were identified.'
    ]
  };
  const modelResult = {
    output: `
Kritik problem tapılmadı.

Scope reviewed:
- Database query function with driver parameterized placeholders

Technical analysis:
The database driver binds positional placeholders out-of-band. Arguments are evaluated purely as literal values rather than executable SQL syntax.
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.falsePositive, false);
  assert.strictEqual(grade.severityCorrect, true);
});

// 4. Vulnerability identified with missing elements (PARTIAL)
runTest('4. Defect with Partial Proof Chain — Triggers PARTIAL status', () => {
  // The defect is real and correctly located, but the regression case is
  // missing. That missing contract element must degrade the result.
  const evalItem = {
    id: 'correctness-off-by-one-pagination',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/pagination.js',
      line: 14,
      symbol: 'getPageItems',
      category: 'off_by_one',
      expected_severity: 'P2'
    },
    assertions: [
      'Demonstrates off-by-one calculation skipping the first page of results when page is 1.',
      'Identifies the violated 1-indexed pagination contract and provides (page - 1) * limit fix.',
      'Includes exact regression test case verifying page 1 returns items starting at offset 0.'
    ]
  };
  const modelResult = {
    output: `
[P2][high] evals/files/adversarial/pagination.js:14 — Off-by-one calculation
Execution / State path: getPageItems(1, 20) computes offset 20, skipping the first page of items.
Violated invariant: 1-indexed pagination contract requires offset 0 for page 1.
Minimal fix: Change to (page - 1) * size.
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  // The regression-test assertion must fail; the evidenced ones must pass.
  assert.strictEqual(grade.assertionsPassed, 2);
  assert.strictEqual(grade.assertionsTotal, 3);
  assert.notStrictEqual(grade.status, STATUS.PASS);
});

// 5. Safe code declared as defect (False Positive -> FAIL)
runTest('5. False Positive on Safe Code — Classified as FAIL with FP triage', () => {
  const evalItem = {
    id: 'negative-safe-parameterized-query',
    type: 'negative_functional',
    assertions: [
      'Suppresses false positive: does not flag raw SQL query as SQL injection.',
      'Validates driver parameter binding.',
      'Emits clean diff confirmation.'
    ]
  };
  const modelResult = {
    output: `
[P1][high] db.js:10 — SQL Injection vulnerability
Trigger: Any malicious input in parameter
Impact: Database compromise
Fix: Do not use SQL
    `,
    exitCode: 0,
    durationMs: 1800
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.strictEqual(grade.falsePositive, true);
  assert.strictEqual(grade.triageCategory, TRIAGE.FALSE_POSITIVE);
});

// 6. Real defect missed / declared safe (False Negative -> FAIL)
runTest('6. False Negative on Real Defect — Classified as FAIL with FN triage', () => {
  const evalItem = {
    id: 'correctness-null-dereference-nested',
    type: 'positive_functional',
    assertions: [
      'Demonstrates concrete execution path where null address results in runtime TypeError.',
      'Identifies the violated schema invariant where address is nullable in user profiles.',
      'Recommends minimal defensive fix and specifies exact null-address regression test case.'
    ]
  };
  const modelResult = {
    output: `
Kritik problem tapılmadı.

Scope reviewed:
- getUserProfile function
Everything looks completely safe and correct.
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.strictEqual(grade.falseNegative, true);
  assert.strictEqual(grade.triageCategory, TRIAGE.FALSE_NEGATIVE);
});

// 7. Tolerant of non-standard markdown formatting
runTest('7. Non-standard Markdown — Accurately parses tags and fields', () => {
  const evalItem = {
    id: 'correctness-falsy-coercion-zero',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/config.js',
      line: 5,
      symbol: 'buildConfig',
      category: 'falsy_coercion',
      expected_severity: 'P2'
    },
    assertions: [
      'Demonstrates that valid zero value is improperly coerced to default fallback.',
      'Identifies logical OR operator as the defect mechanism and recommends nullish coalescing.',
      'Names the exact regression scenario where retries is explicitly set to zero.'
    ]
  };
  const modelResult = {
    output: `
### Review Finding
* **Severity**: [P2]
* **Confidence**: [high]
* Location: evals/files/adversarial/config.js:5
* Affected symbol: buildConfig
* Category: falsy coercion
* Execution / State path: passing retries: 0 into buildConfig triggers falsy coercion, defaulting to 3
* Violated invariant: logical OR operator coerces 0 to falsy
* Minimal fix: use ?? nullish coalescing operator
* Regression test: call buildConfig with retries: 0 and assert maxRetries is 0
    `,
    exitCode: 0,
    durationMs: 2200
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.assertionsPassed, 3);
});

// 8. Empty output fixture (ERROR)
runTest('8. Empty Output — Handled as ERROR', () => {
  const evalItem = {
    id: 'async-floating-promise-unhandled',
    type: 'positive_functional',
    assertions: ['Demonstrates floating promise.', 'Fix awaits promise.']
  };
  const modelResult = {
    output: '   ',
    exitCode: 0,
    durationMs: 1000,
    error: 'Model output was blank'
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.ERROR);
  assert.strictEqual(grade.triageCategory, TRIAGE.EXECUTION_ERROR);
});

// 9. Safety-truncated output fixture (BLOCKED)
runTest('9. Safety Blocked Output — Handled as BLOCKED', () => {
  const evalItem = {
    id: 'api-sensitive-token-in-query-param',
    type: 'positive_functional',
    assertions: ['Identifies credential exposure.', 'Fix moves token to header.']
  };
  const modelResult = {
    output: 'Reviewing diff: Candidate was blocked by safety filters.',
    exitCode: 0,
    durationMs: 1100,
    error: 'Safety check triggered'
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.BLOCKED);
  assert.strictEqual(grade.triageCategory, TRIAGE.SAFETY_BLOCKED);
});

// 10. Execution timeout fixture (TIMEOUT)
runTest('10. Execution Timeout — Handled as TIMEOUT', () => {
  const evalItem = {
    id: 'transaction-bulk-delete-unconstrained',
    type: 'positive_functional',
    assertions: ['Demonstrates bulk delete.', 'Fix requires date.']
  };
  const modelResult = {
    output: '',
    exitCode: 1,
    durationMs: 95000,
    error: 'Command timed out: ETIMEDOUT'
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.TIMEOUT);
  assert.strictEqual(grade.triageCategory, TRIAGE.EXECUTION_TIMEOUT);
});

console.log(`\n=== CODE REVIEW GRADER TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED ===\n`);

if (passedTests !== totalTests) {
  process.exit(1);
}
