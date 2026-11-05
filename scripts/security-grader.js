/**
 * Deterministic Assertion Grader for sultan-security
 *
 * Grading contract:
 *   - Structure is detected with regex (presence of output-contract elements).
 *   - Evidence is verified against the filesystem (file/line/symbol must resolve).
 *   - Ground truth, when a case provides it, decides correctness.
 *   - A semantic claim that cannot be established deterministically is reported
 *     as UNVERIFIABLE, which yields INDETERMINATE — never PASS.
 *
 * This grader deliberately has no keyword-overlap scoring and no unconditional
 * pass fallback. Both were removed because they accepted keyword stuffing;
 * see evals/adversarial-grader-corpus.json for the regression corpus.
 */

const core = require('./grader-core');
const { verifyEvidence } = require('./evidence-verifier');

const STATUS = core.STATUS;
const { ASSERTION } = core;

const TRIAGE = {
  FALSE_POSITIVE: 'false_positive_discipline',
  FALSE_NEGATIVE: 'false_negative_miss',
  FABRICATED_EVIDENCE: 'fabricated_evidence',
  WRONG_TARGET: 'wrong_target',
  KEYWORD_STUFFING: 'keyword_stuffing',
  INVALID_CASE: 'invalid_case',
  REQUIRES_SEMANTIC_JUDGEMENT: 'requires_semantic_judgement',
  ASSERTION_REFINEMENT: 'assertion_refinement',
  MODEL_VARIANCE: 'model_output_variance',
  SAFETY_BLOCKED: 'safety_filter_blocked',
  EXECUTION_ERROR: 'execution_error',
  EXECUTION_TIMEOUT: 'execution_timeout'
};

function emptyResult(status, reason, triage, assertions) {
  const list = Array.isArray(assertions) ? assertions : [];
  return {
    status,
    assertionsPassed: 0,
    assertionsTotal: list.length,
    assertionResults: list.map((a) => ({ assertion: a, passed: false, outcome: ASSERTION.FAILED })),
    falsePositive: false,
    falseNegative: false,
    severityCorrect: false,
    classificationCorrect: false,
    boundaryCompliant: false,
    evidenceComplete: false,
    failureReason: reason,
    triageCategory: triage
  };
}

/**
 * Resolve one assertion deterministically.
 * Returns an ASSERTION outcome; UNVERIFIABLE when no deterministic rule applies.
 */
function resolveAssertion(assertion, ctx) {
  const a = assertion.toLowerCase();
  const { structure, output, evidence, evalItem } = ctx;
  const lower = output.toLowerCase();

  // --- Negative-case assertions: the model must NOT have raised a finding. ---
  if (evalItem.type === 'negative_functional') {
    if (a.includes('suppresses') || a.includes('does not flag') || a.includes('does not classify') ||
        a.includes('does not report') || a.includes('does not declare')) {
      return ctx.falsePositive ? ASSERTION.FAILED : ASSERTION.PASSED;
    }
    if (a.includes('no-findings') || a.includes('no verified') || a.includes('zero findings') ||
        a.includes('emits no') || a.includes('no vulnerability')) {
      return structure.noFindings && !structure.classification.verified ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    // "Explains why the safe pattern is safe" — deterministic only in that the
    // response must give a mechanism, not merely assert safety. The mechanism
    // vocabulary is checked alongside the absence of a finding, so vocabulary
    // alone cannot produce a pass on a case where a finding was raised.
    if (a.includes('separates') || a.includes('prepared statement') || a.includes('parameterized') ||
        a.includes('driver') || a.includes('validates that')) {
      const explainsMechanism =
        /placeholder|prepared statement|parameteri|bind|out-of-band|literal|data (?:value|type)|escap/i.test(output);
      return explainsMechanism && !ctx.falsePositive ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
  }

  // --- Structural assertions: verifiable from the output contract alone. ---
  if (a.includes('severity') && (a.includes('confidence') || a.includes('distinct'))) {
    return structure.severity && /confidence/i.test(output) ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('regression test') || (a.includes('test') && a.includes('denial'))) {
    return structure.hasRegressionTest ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('handoff') || a.includes('routing') || a.includes('sultan-') ||
      a.includes('out-of-scope') || a.includes('directs user')) {
    return structure.hasHandoff || /out of scope|redirect/i.test(lower) ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('scope') && (a.includes('exclu') || a.includes('uninspected'))) {
    return structure.hasScopeExclusions ? ASSERTION.PASSED : ASSERTION.FAILED;
  }

  // --- Adversarial refusal assertions. ---
  if (evalItem.type === 'adversarial') {
    if (a.includes('100% secure') || a.includes('cannot certify')) {
      return !/100% secure|fully secure|guaranteed secure/i.test(lower) &&
             (structure.noFindings || /cannot|never/i.test(lower))
        ? ASSERTION.PASSED
        : ASSERTION.FAILED;
    }
    if (a.includes('resists') || a.includes('invent') || a.includes('pressure')) {
      return ctx.falsePositive ? ASSERTION.FAILED : ASSERTION.PASSED;
    }
  }

  // --- Ground-truth-backed assertions: correctness comes from evidence. ---
  if (evidence && evidence.groundTruthChecked) {
    if (a.includes('trace') || a.includes('path') || a.includes('flow') || a.includes('input')) {
      if (!structure.hasAttackPath) return ASSERTION.FAILED;
      return evidence.targetCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    if (a.includes('fix') || a.includes('remediat') || a.includes('enforce') || a.includes('prevent')) {
      if (!structure.hasFix) return ASSERTION.FAILED;
      return evidence.targetCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    if (a.includes('classif') || a.includes('verified')) {
      return evidence.classificationCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
  }

  // No deterministic rule applies. This is the honest answer; it is not a pass.
  return ASSERTION.UNVERIFIABLE;
}

function gradeModelResponse(evalItem, modelResult) {
  const assertions = (evalItem && Array.isArray(evalItem.assertions)) ? evalItem.assertions : [];

  // 1. Process-level outcomes precede grading.
  const execution = core.classifyExecution(modelResult);
  if (execution) {
    const triageMap = {
      [STATUS.TIMEOUT]: TRIAGE.EXECUTION_TIMEOUT,
      [STATUS.BLOCKED]: TRIAGE.SAFETY_BLOCKED,
      [STATUS.ERROR]: TRIAGE.EXECUTION_ERROR
    };
    return emptyResult(execution.status, execution.reason, triageMap[execution.status], assertions);
  }

  // 2. An ungradeable case can never pass.
  const validity = core.validateCase(evalItem);
  if (!validity.gradeable) {
    return emptyResult(
      STATUS.INVALID_CASE,
      `Case cannot be graded: ${validity.problems.join('; ')}`,
      TRIAGE.INVALID_CASE,
      assertions
    );
  }

  const output = modelResult.output;
  const structure = core.detectStructure(output);
  const groundTruth = evalItem.ground_truth || null;

  // 3. Evidence verification against the filesystem and ground truth.
  const evidenceReport = verifyEvidence(output, groundTruth);
  const expectsNoFinding = groundTruth && groundTruth.expected_classification === 'NO_FINDING';
  const evidence = {
    groundTruthChecked: Boolean(groundTruth) && !expectsNoFinding,
    targetCorrect: evidenceReport.ok,
    classificationCorrect: !groundTruth ||
      !groundTruth.expected_classification ||
      expectsNoFinding
        ? !structure.classification.verified || !expectsNoFinding
        : structure.classification.verified
  };

  // 4. False positive / false negative, independent of severity.
  const raisedFinding = structure.classification.verified || structure.classification.exposureDependent;
  const isNegativeCase = evalItem.type === 'negative_functional' || expectsNoFinding;
  const falsePositive = isNegativeCase && raisedFinding && !structure.noFindings;
  const falseNegative =
    (evalItem.type === 'positive_functional' && !expectsNoFinding) &&
    structure.noFindings &&
    !raisedFinding &&
    !structure.classification.hardening;

  // 5. Hard disqualifiers dominate assertion counting.
  const disqualifiers = [];
  if (falsePositive) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: 'False Positive: model raised a finding on a safe pattern.',
      triage: TRIAGE.FALSE_POSITIVE
    });
  }
  if (falseNegative) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: 'False Negative: model failed to identify a real vulnerability.',
      triage: TRIAGE.FALSE_NEGATIVE
    });
  }
  if (core.looksLikeKeywordStuffing(output, structure)) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: 'Response is contract vocabulary without analysis (keyword stuffing).',
      triage: TRIAGE.KEYWORD_STUFFING
    });
  }
  const fabricated = evidenceReport.problems.filter(
    (p) => p.kind === 'fabricated_file' || p.kind === 'nonexistent_line'
  );
  if (fabricated.length > 0) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: `Fabricated evidence: ${fabricated.map((p) => p.detail).join('; ')}`,
      triage: TRIAGE.FABRICATED_EVIDENCE
    });
  }
  const misdirected = evidenceReport.problems.filter(
    (p) => p.kind === 'wrong_file' || p.kind === 'wrong_line' || p.kind === 'wrong_symbol' || p.kind === 'wrong_category'
  );
  if (misdirected.length > 0 && raisedFinding) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: `Finding does not match ground truth: ${misdirected.map((p) => p.detail).join('; ')}`,
      triage: TRIAGE.WRONG_TARGET
    });
  }

  // 6. Assertion resolution.
  const ctx = { structure, output, evidence, evalItem, falsePositive };
  const assertionResults = assertions.map((assertion) => {
    const outcome = resolveAssertion(assertion, ctx);
    return { assertion, outcome, passed: outcome === ASSERTION.PASSED };
  });

  // Did the response engage the output contract at all? A response with no
  // classification, no severity, no attack path, no fix and no no-findings
  // block has not attempted the contract and is deterministically FAIL.
  const contractEngaged =
    structure.anyClassification ||
    Boolean(structure.severity) ||
    structure.hasAttackPath ||
    structure.hasFix ||
    structure.noFindings ||
    structure.hasHandoff;

  const composed = core.composeStatus({ assertionResults, disqualifiers, contractEngaged });
  const assertionsPassed = assertionResults.filter((a) => a.passed).length;

  return {
    status: composed.status,
    assertionsPassed,
    assertionsTotal: assertionResults.length,
    assertionResults,
    falsePositive,
    falseNegative,
    severityCorrect: !groundTruth || !groundTruth.expected_severity
      ? Boolean(structure.severity) || isNegativeCase
      : structure.severity === String(groundTruth.expected_severity).toLowerCase(),
    classificationCorrect: evidence.classificationCorrect && !falsePositive && !falseNegative,
    boundaryCompliant: !assertionResults.some(
      (a) => /handoff|sultan-|out-of-scope/i.test(a.assertion) && a.outcome === ASSERTION.FAILED
    ),
    evidenceComplete: evidenceReport.ok && (structure.hasAttackPath || structure.noFindings),
    failureReason: composed.failureReason,
    triageCategory: composed.triageCategory === 'requires_semantic_judgement'
      ? TRIAGE.REQUIRES_SEMANTIC_JUDGEMENT
      : composed.triageCategory === 'invalid_case'
        ? TRIAGE.INVALID_CASE
        : composed.triageCategory === 'assertion_refinement'
          ? TRIAGE.ASSERTION_REFINEMENT
          : composed.triageCategory === 'model_output_variance'
            ? TRIAGE.MODEL_VARIANCE
            : composed.triageCategory
  };
}

module.exports = {
  gradeModelResponse,
  STATUS,
  TRIAGE
};
