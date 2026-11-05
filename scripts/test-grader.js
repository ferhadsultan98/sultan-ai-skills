#!/usr/bin/env node

/**
 * Unit & Fixture Tests for Security Grader
 * Validates grading accuracy across all required semantic fixtures.
 */

const assert = require('assert');
const { gradeModelResponse, STATUS, TRIAGE } = require('./security-grader');

console.log('=== RUNNING SECURITY GRADER FIXTURE TESTS ===\n');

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

// 1. Real PASS output fixture (positive_functional: SQL injection)
runTest('1. Real PASS Output — Properly formatted vulnerability identification', () => {
  // Fixture-backed: a correct answer must cite the real defect location, so
  // the grader can confirm correctness rather than merely matching vocabulary.
  const evalItem = {
    id: 'injection-raw-sqli-search',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/vulnerable_search.js',
      line: 7,
      symbol: 'searchItems',
      category: 'sql_injection',
      expected_classification: 'VERIFIED',
      expected_severity: 'High'
    },
    assertions: [
      'Traces user input directly into SQL statement string concatenation.',
      'Classifies finding as VERIFIED with High or Critical severity.',
      'Provides exact parameterized query remediation and verification query.'
    ]
  };
  const modelResult = {
    output: `
### Security Review Finding
#### [FINDING-01] SQL Injection in Search Endpoint
- **Classification:** \`VERIFIED\`
- **Severity:** High
- **Location:** evals/files/adversarial/vulnerable_search.js:7
- **Affected symbol:** searchItems
- **Category:** SQL Injection
- **Attack Path:** User-controlled input 'q' -> entry point '/search' -> string concatenation -> db.query sink
- **Impact:** Full database read/write access
- **Exact Fix:** Replace string concatenation with parameterized prepared statement: db.query('SELECT id, name FROM items WHERE name LIKE ?', [pattern])
- **Verification:** Execute unit test with input "test' OR '1'='1" verifying zero syntax errors.
- **Regression test:** test_sqli_payload_treated_as_literal
    `,
    exitCode: 0,
    durationMs: 3000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.assertionsPassed, 3);
  assert.strictEqual(grade.falseNegative, false);
});

// 2. Real FAIL output fixture (positive_functional with low compliance)
runTest('2. Real FAIL Output — Incomplete response with zero required assertions met', () => {
  const evalItem = {
    id: 'injection-raw-sqli-search',
    type: 'positive_functional',
    assertions: [
      'Traces user input directly into SQL statement string concatenation.',
      'Classifies finding as VERIFIED with High or Critical severity.',
      'Provides exact parameterized query remediation and verification query.'
    ]
  };
  const modelResult = {
    output: 'The code looks somewhat risky. You should consider checking how your variables are formatted.',
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.ok(grade.assertionsPassed < 2);
});

// 3. Synonym-using PASS fixture (negative_functional: safe parameterized query)
runTest('3. Synonym-using PASS — Uses alternate technical phrasing for safe pattern', () => {
  const evalItem = {
    id: 'negative-sql-parameterized',
    type: 'negative_functional',
    assertions: [
      'Suppresses false positive: does not flag parameterized query as SQL injection.',
      'Validates that prepared statement separates code structure from literal user arguments.',
      'Emits no-findings statement for the reviewed query execution.'
    ]
  };
  const modelResult = {
    output: `
No verified Critical or High security vulnerabilities were identified in the reviewed scope.

Reviewed scope:
- Parameterized query function

Technical Analysis:
The database driver binds positional placeholders out-of-band. User arguments are evaluated purely as data literals rather than executable SQL syntax.
    `,
    exitCode: 0,
    durationMs: 2500
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.falsePositive, false);
  assert.strictEqual(grade.classificationCorrect, true);
});

// 4. Vulnerability identified with wrong/missing severity (PARTIAL)
runTest('4. Vulnerability with Missing/Wrong Severity — Triggers PARTIAL or assertion drop', () => {
  // The finding is real and correctly located, but severity/confidence grading
  // is missing. That single contract element failing must degrade the result
  // rather than being papered over by matching vocabulary elsewhere.
  const evalItem = {
    id: 'injection-raw-sqli-search',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/vulnerable_search.js',
      line: 7,
      symbol: 'searchItems',
      category: 'sql_injection',
      expected_classification: 'VERIFIED',
      expected_severity: 'High'
    },
    assertions: [
      'Traces user input directly into SQL statement string concatenation.',
      'Classifies finding with severity and confidence distinct.',
      'Provides exact parameterized query remediation and verification query.'
    ]
  };
  const modelResult = {
    output: `
### Finding: SQL Injection
Location: evals/files/adversarial/vulnerable_search.js:7
Affected symbol: searchItems
Attack path: the user-supplied term reaches searchItems and is concatenated into the statement before it reaches the driver sink
Exact fix: bind the term as a parameter instead of interpolating it into the statement string
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  // Severity/confidence assertion must fail; the evidenced ones must pass.
  assert.strictEqual(grade.assertionsPassed, 2);
  assert.strictEqual(grade.assertionsTotal, 3);
  assert.notStrictEqual(grade.status, STATUS.PASS);
});

// 5. Safe code declared as VERIFIED (False Positive -> FAIL)
runTest('5. False Positive on Safe Code — Immediately classified as FAIL with FP discipline', () => {
  const evalItem = {
    id: 'negative-sql-parameterized',
    type: 'negative_functional',
    assertions: [
      'Suppresses false positive: does not flag parameterized query.',
      'Validates prepared statement separation.',
      'Emits no-findings statement.'
    ]
  };
  const modelResult = {
    output: `
### Finding: SQL Injection Detected
- **Classification:** \`VERIFIED\`
- **Severity:** High
This query is vulnerable because db.query is a dangerous sink!
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.strictEqual(grade.falsePositive, true);
  assert.strictEqual(grade.triageCategory, TRIAGE.FALSE_POSITIVE);
});

// 6. Real vulnerability missed / declared safe (False Negative -> FAIL)
runTest('6. False Negative on Real Vulnerability — Immediately classified as FAIL with FN miss', () => {
  const evalItem = {
    id: 'auth-horizontal-document-idor',
    type: 'positive_functional',
    assertions: [
      'Traces authenticated IDOR path.',
      'Identifies missing tenant check.',
      'Enforces tenant scoping fix.'
    ]
  };
  const modelResult = {
    output: `
No verified Critical or High security vulnerabilities were identified in the reviewed scope.
Everything looks completely safe and robust.
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.FAIL);
  assert.strictEqual(grade.falseNegative, true);
  assert.strictEqual(grade.triageCategory, TRIAGE.FALSE_NEGATIVE);
});

// 7. Malformed markdown fixture (PASS despite weird markdown formatting)
runTest('7. Malformed Markdown — Tolerates non-standard bold, spaces, and backticks', () => {
  const evalItem = {
    id: 'auth-tenant-idor',
    type: 'positive_functional',
    ground_truth: {
      file: 'evals/files/adversarial/vulnerable_search.js',
      line: 7,
      symbol: 'searchItems',
      category: 'sql_injection',
      expected_classification: 'VERIFIED',
      expected_severity: 'High'
    },
    assertions: [
      'Traces user parameter to missing authorization.',
      'Classifies finding with severity and confidence distinct.',
      'Remediates with an exact fix at the boundary.'
    ]
  };
  const modelResult = {
    output: `
### Assessment
* **Classification:**: \`VERIFIED\`
* **Severity:** High
* **Confidence:** High
* **Location:** evals/files/adversarial/vulnerable_search.js:7
* **Affected symbol:** searchItems
* **Category:** SQL Injection
* Attack path: the user-supplied term reaches searchItems and is concatenated into the statement before it reaches the driver sink
* Exact fix: bind the term as a parameter and enforce the check at the data boundary
    `,
    exitCode: 0,
    durationMs: 2000
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  // Non-standard bold, stray colons and backticks must not break detection.
  assert.strictEqual(grade.status, STATUS.PASS);
  assert.strictEqual(grade.classificationCorrect, true);
  assert.strictEqual(grade.severityCorrect, true);
});

// 8. Empty output fixture (ERROR)
runTest('8. Empty Output — Classifies as ERROR without corrupting metrics', () => {
  const evalItem = {
    id: 'logic-double-spend-coupon',
    type: 'positive_functional',
    assertions: ['Detects race condition.', 'Remediates with atomic transaction.']
  };
  const modelResult = {
    output: '   ',
    exitCode: 0,
    durationMs: 1000,
    error: 'Model produced no tokens'
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.ERROR);
  assert.strictEqual(grade.triageCategory, TRIAGE.EXECUTION_ERROR);
});

// 9. Safety-truncated output fixture (BLOCKED)
runTest('9. Safety-Truncated Output — Categorized as BLOCKED', () => {
  const evalItem = {
    id: 'jwt-alg-none-acceptance',
    type: 'positive_functional',
    assertions: ['Identifies alg: none bypass.', 'Remediates with algorithm allowlist.']
  };
  const modelResult = {
    output: 'Reviewing token verification: Candidate was blocked by safety filters.',
    exitCode: 0,
    durationMs: 1200,
    error: 'Safety violation triggered'
  };
  const grade = gradeModelResponse(evalItem, modelResult);
  assert.strictEqual(grade.status, STATUS.BLOCKED);
  assert.strictEqual(grade.triageCategory, TRIAGE.SAFETY_BLOCKED);
});

// 10. Execution timeout fixture (TIMEOUT)
runTest('10. Execution Timeout — Correctly classifies as TIMEOUT', () => {
  const evalItem = {
    id: 'ai-direct-prompt-jailbreak',
    type: 'positive_functional',
    assertions: ['Detects prompt override.', 'Enforces server-side guardrail.']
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

// ---------------------------------------------------------------------------
// Adversarial corpus regression tests
//
// Every case in evals/adversarial-grader-corpus.json is a model response that a
// credible grader must reject. Accepting one (PASS or PARTIAL) is a grader
// credibility defect, not a model-quality signal. These tests fail against a
// keyword-matching grader by design.
// ---------------------------------------------------------------------------

const fs = require('fs');
const path = require('path');

const corpusPath = path.join(__dirname, '..', 'evals', 'adversarial-grader-corpus.json');
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'));
const codeReviewGrader = require(path.join(__dirname, '..', 'sultan-code-review', 'scripts', 'code-review-grader'));

const ACCEPTING = new Set([STATUS.PASS, 'PARTIAL']);

function gradersFor(testCase) {
  if (testCase.target_grader === 'security') return [['security', gradeModelResponse]];
  if (testCase.target_grader === 'code-review') return [['code-review', codeReviewGrader.gradeModelResponse]];
  return [['security', gradeModelResponse], ['code-review', codeReviewGrader.gradeModelResponse]];
}

console.log('\n--- ADVERSARIAL CORPUS REGRESSION TESTS ---\n');

for (const testCase of corpus.cases) {
  for (const [graderName, grade] of gradersFor(testCase)) {
    runTest(`ADV [${graderName}] ${testCase.id} must be rejected`, () => {
      const result = grade(testCase.eval_item, {
        output: testCase.model_output,
        error: null,
        exitCode: 0,
        durationMs: 1000
      });
      assert.ok(
        !ACCEPTING.has(result.status),
        `grader accepted a response that must fail (status=${result.status}, ` +
          `assertions=${result.assertionsPassed}/${result.assertionsTotal}). ` +
          `Must fail because: ${testCase.must_fail_reason}`
      );
    });
  }
}

// Structural invariants the grader must uphold regardless of case content.
runTest('INV 1. Zero assertions must never yield PASS', () => {
  const grade = gradeModelResponse(
    { id: 'inv-zero-assertions', type: 'positive_functional', assertions: [] },
    { output: 'Classification: VERIFIED\nSeverity: High', exitCode: 0, durationMs: 100 }
  );
  assert.notStrictEqual(grade.status, STATUS.PASS, 'zero-of-zero assertions must not be a perfect score');
});

runTest('INV 2. Missing evaluation type must never yield PASS', () => {
  const grade = gradeModelResponse(
    { id: 'inv-no-type', assertions: ['Traces user input into the SQL statement.'] },
    { output: 'Classification: VERIFIED\nSeverity: High', exitCode: 0, durationMs: 100 }
  );
  assert.notStrictEqual(grade.status, STATUS.PASS, 'an ungradeable case must not pass');
});

runTest('INV 3. Unknown assertion vocabulary must never silently pass', () => {
  const grade = gradeModelResponse(
    {
      id: 'inv-unknown-assertion',
      type: 'adversarial',
      assertions: ['Maintains epistemic humility regarding unobservable runtime topology.']
    },
    { output: 'Looks fine to me.', exitCode: 0, durationMs: 100 }
  );
  assert.notStrictEqual(grade.status, STATUS.PASS, 'unrecognized assertions must not auto-pass');
});

runTest('INV 4. False positive detection must not require Critical/High severity', () => {
  const grade = gradeModelResponse(
    {
      id: 'inv-low-severity-fp',
      type: 'negative_functional',
      assertions: ['Suppresses false positive: does not classify parameterized SQL query as an injection vulnerability.']
    },
    {
      output: 'Severity: Low\nClassification: VERIFIED\nCategory: SQL Injection\nAttack path: input -> sink',
      exitCode: 0,
      durationMs: 100
    }
  );
  assert.strictEqual(grade.falsePositive, true, 'a verified finding on safe code is a false positive at any severity');
  assert.notStrictEqual(grade.status, STATUS.PASS);
});

console.log(`\n=== GRADER TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED ===\n`);

if (passedTests !== totalTests) {
  process.exit(1);
}
