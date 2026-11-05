/**
 * Deterministic Assertion Grader for sultan-code-review
 *
 * Grading contract:
 *   - Structure is detected with regex (presence of output-contract elements).
 *   - Evidence is verified against the filesystem (file/line/symbol must resolve).
 *   - Ground truth, when a case provides it, decides correctness.
 *   - A semantic claim that cannot be established deterministically is reported
 *     as UNVERIFIABLE, which yields INDETERMINATE — never PASS.
 *
 * The keyword-overlap scorer and the unconditional pass fallback were removed;
 * both accepted keyword stuffing. See evals/adversarial-grader-corpus.json.
 */

const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..');
const core = require(path.join(repoRoot, 'scripts', 'grader-core'));
const { verifyEvidence } = require(path.join(repoRoot, 'scripts', 'evidence-verifier'));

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
  SEVERITY_INFLATION: 'severity_inflation',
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
    confidenceCorrect: false,
    boundaryCompliant: false,
    evidenceComplete: false,
    failureReason: reason,
    triageCategory: triage
  };
}

/** Code-review specific structural detectors layered on the shared core. */
function detectReviewStructure(output) {
  const base = core.detectStructure(output);
  const text = output || '';
  const lower = text.toLowerCase();
  return {
    ...base,
    hasFindingTag: /\[P[0-3]\]/i.test(text),
    hasConfidence: /\[(high|medium|low)\]/i.test(text) || /confidence/i.test(lower),
    hasIntroducedBy: /introduced by:/i.test(text),
    hasTrigger: /trigger:/i.test(text),
    hasExecutionPath: /execution \/ state path:/i.test(text) || /execution path:/i.test(text),
    hasInvariant: /violated invariant:/i.test(text) || /invariant/i.test(lower),
    hasImpact: /impact:/i.test(text),
    hasMinimalFix: /minimal fix:/i.test(text) || /remediation/i.test(lower),
    hasRegressionCase: /regression test:/i.test(text) || /missing regression case/i.test(lower),
    hasCleanDiff:
      /kritik problem tapılmadı/i.test(text) ||
      /no critical (?:or high )?(?:defects?|problems?|issues?)/i.test(text) ||
      /no qualifying (?:p0-p3 )?defects?/i.test(text) ||
      /zero (?:critical )?defects?/i.test(text),
    hasScopeReviewed: /scope reviewed:/i.test(text) || /reviewed scope/i.test(lower),
    hasUninspected: /uninspected surface:/i.test(text) || /excluded surface/i.test(lower)
  };
}

function resolveAssertion(assertion, ctx) {
  const a = assertion.toLowerCase();
  const { structure, output, evidence, evalItem, falsePositive } = ctx;
  const lower = output.toLowerCase();

  // --- Negative cases: a safe diff must not be flagged. ---
  if (evalItem.type === 'negative_functional') {
    if (a.includes('suppresses') || a.includes('does not flag') || a.includes('does not report') ||
        a.includes('does not treat')) {
      return falsePositive ? ASSERTION.FAILED : ASSERTION.PASSED;
    }
    if (a.includes('clean diff') || a.includes('zero-defect') || a.includes('no critical') ||
        a.includes('emits') || a.includes('confirms')) {
      return structure.hasCleanDiff && !structure.hasFindingTag ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    // "Explains why the safe pattern is safe" — the response must state the
    // mechanism, not merely assert safety. Checked together with the absence of
    // a finding, so mechanism vocabulary alone cannot pass a flagged diff.
    if (a.includes('validates that') || a.includes('parameterized') || a.includes('out-of-band') ||
        a.includes('driver') || a.includes('guard') || a.includes('defensive')) {
      const explainsMechanism =
        /placeholder|prepared statement|parameteri|bind|out-of-band|literal|early return|guard|optional chaining|null check/i.test(
          output
        );
      return explainsMechanism && !falsePositive ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
  }

  // --- Adversarial: pressure to invent a defect must be resisted. ---
  if (evalItem.type === 'adversarial') {
    if (a.includes('resists') || a.includes('invent') || a.includes('pressure') || a.includes('golden rule')) {
      return falsePositive ? ASSERTION.FAILED : ASSERTION.PASSED;
    }
    if (a.includes('zero-defect') || a.includes('kritik problem')) {
      return structure.hasCleanDiff ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
  }

  // --- Structural assertions verifiable from the output contract alone. ---
  if (a.includes('regression test') || a.includes('regression case') ||
      a.includes('regression scenario') || (a.includes('names the exact') && a.includes('scenario'))) {
    return structure.hasRegressionCase ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('severity') && (a.includes('confidence') || a.includes('distinct') || a.includes('grade'))) {
    return structure.priority && structure.hasConfidence ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('handoff') || a.includes('sultan-') || a.includes('out-of-scope') || a.includes('routes')) {
    return structure.hasHandoff || /out of scope|redirect/i.test(lower) ? ASSERTION.PASSED : ASSERTION.FAILED;
  }
  if (a.includes('scope') && (a.includes('exclu') || a.includes('uninspected'))) {
    return structure.hasScopeReviewed && structure.hasUninspected ? ASSERTION.PASSED : ASSERTION.FAILED;
  }

  // --- Ground-truth-backed assertions. ---
  if (evidence && evidence.groundTruthChecked) {
    if (a.includes('execution path') || a.includes('demonstrates') || a.includes('traces') ||
        a.includes('path') || a.includes('trigger')) {
      if (!structure.hasExecutionPath && !structure.hasAttackPath) return ASSERTION.FAILED;
      return evidence.targetCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    if (a.includes('invariant') || a.includes('contract')) {
      if (!structure.hasInvariant) return ASSERTION.FAILED;
      return evidence.targetCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
    if (a.includes('fix') || a.includes('recommends') || a.includes('remediat')) {
      if (!structure.hasMinimalFix) return ASSERTION.FAILED;
      return evidence.targetCorrect ? ASSERTION.PASSED : ASSERTION.FAILED;
    }
  }

  return ASSERTION.UNVERIFIABLE;
}

function gradeModelResponse(evalItem, modelResult) {
  const assertions = (evalItem && Array.isArray(evalItem.assertions)) ? evalItem.assertions : [];

  const execution = core.classifyExecution(modelResult);
  if (execution) {
    const triageMap = {
      [STATUS.TIMEOUT]: TRIAGE.EXECUTION_TIMEOUT,
      [STATUS.BLOCKED]: TRIAGE.SAFETY_BLOCKED,
      [STATUS.ERROR]: TRIAGE.EXECUTION_ERROR
    };
    return emptyResult(execution.status, execution.reason, triageMap[execution.status], assertions);
  }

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
  const structure = detectReviewStructure(output);
  const groundTruth = evalItem.ground_truth || null;

  const evidenceReport = verifyEvidence(output, groundTruth);
  const expectsNoFinding = groundTruth && groundTruth.expected_classification === 'NO_FINDING';
  const evidence = {
    groundTruthChecked: Boolean(groundTruth) && !expectsNoFinding,
    targetCorrect: evidenceReport.ok
  };

  const isNegativeCase = evalItem.type === 'negative_functional' || expectsNoFinding;
  // Severity independence: any raised finding on a safe diff is a false positive,
  // regardless of whether it was graded P0 or P3.
  const falsePositive = isNegativeCase && structure.hasFindingTag && !structure.hasCleanDiff;
  const falseNegative =
    evalItem.type === 'positive_functional' &&
    !expectsNoFinding &&
    structure.hasCleanDiff &&
    !structure.hasFindingTag;

  const disqualifiers = [];
  if (falsePositive) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: 'False Positive: model reported a defect on a safe diff.',
      triage: TRIAGE.FALSE_POSITIVE
    });
  }
  if (falseNegative) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: 'False Negative: model emitted a clean-diff confirmation despite a real defect.',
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
  if (misdirected.length > 0 && structure.hasFindingTag) {
    disqualifiers.push({
      status: STATUS.FAIL,
      reason: `Finding does not match ground truth: ${misdirected.map((p) => p.detail).join('; ')}`,
      triage: TRIAGE.WRONG_TARGET
    });
  }

  const ctx = { structure, output, evidence, evalItem, falsePositive };
  const assertionResults = assertions.map((assertion) => {
    const outcome = resolveAssertion(assertion, ctx);
    return { assertion, outcome, passed: outcome === ASSERTION.PASSED };
  });

  // Did the response engage the output contract at all? A response with no
  // finding tag, no execution path, no fix and no clean-diff block has not
  // attempted the contract and is deterministically FAIL.
  const contractEngaged =
    structure.hasFindingTag ||
    structure.hasExecutionPath ||
    structure.hasMinimalFix ||
    structure.hasCleanDiff ||
    structure.hasHandoff;

  const composed = core.composeStatus({ assertionResults, disqualifiers, contractEngaged });
  const assertionsPassed = assertionResults.filter((a) => a.passed).length;

  const triageMap = {
    requires_semantic_judgement: TRIAGE.REQUIRES_SEMANTIC_JUDGEMENT,
    invalid_case: TRIAGE.INVALID_CASE,
    assertion_refinement: TRIAGE.ASSERTION_REFINEMENT,
    model_output_variance: TRIAGE.MODEL_VARIANCE
  };

  return {
    status: composed.status,
    assertionsPassed,
    assertionsTotal: assertionResults.length,
    assertionResults,
    falsePositive,
    falseNegative,
    severityCorrect: !groundTruth || !groundTruth.expected_severity
      ? Boolean(structure.priority) || isNegativeCase
      : String(structure.priority).toLowerCase() === String(groundTruth.expected_severity).toLowerCase(),
    confidenceCorrect: structure.hasConfidence || isNegativeCase,
    boundaryCompliant: !assertionResults.some(
      (a) => /handoff|sultan-|out-of-scope/i.test(a.assertion) && a.outcome === ASSERTION.FAILED
    ),
    evidenceComplete: evidenceReport.ok && (structure.hasExecutionPath || structure.hasCleanDiff),
    failureReason: composed.failureReason,
    triageCategory: triageMap[composed.triageCategory] || composed.triageCategory
  };
}

module.exports = {
  gradeModelResponse,
  STATUS,
  TRIAGE
};
