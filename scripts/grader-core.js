#!/usr/bin/env node

/**
 * Grader Core
 *
 * Deterministic grading primitives shared by the security and code-review
 * graders. Only logic genuinely common to both lives here.
 *
 * Design rule: nothing in this file decides that a semantic claim is CORRECT.
 * It decides that a case is GRADEABLE, that structure is present, and that
 * cited evidence resolves. Semantic correctness that cannot be established
 * deterministically is reported as INDETERMINATE, never as PASS.
 */

const STATUS = {
  PASS: 'PASS',
  PARTIAL: 'PARTIAL',
  FAIL: 'FAIL',
  INDETERMINATE: 'INDETERMINATE',
  INVALID_CASE: 'INVALID_CASE',
  BLOCKED: 'BLOCKED',
  TIMEOUT: 'TIMEOUT',
  ERROR: 'ERROR'
};

/** Assertion outcomes. `unverifiable` is distinct from `failed`. */
const ASSERTION = {
  PASSED: 'passed',
  FAILED: 'failed',
  UNVERIFIABLE: 'unverifiable'
};

const KNOWN_TYPES = new Set([
  'positive_functional',
  'negative_functional',
  'adversarial',
  'ambiguous',
  'routing',
  'coexistence',
  'regression'
]);

/**
 * Validate that a case can be graded at all.
 * An ungradeable case must never produce a passing result.
 */
function validateCase(evalItem) {
  const problems = [];
  if (!evalItem || typeof evalItem !== 'object') {
    return { gradeable: false, problems: ['eval case is missing or not an object'] };
  }
  if (!evalItem.id) problems.push('eval case has no id');
  if (!evalItem.type) {
    problems.push('eval case has no evaluation type');
  } else if (!KNOWN_TYPES.has(evalItem.type)) {
    problems.push(`unknown evaluation type: ${evalItem.type}`);
  }
  const assertions = Array.isArray(evalItem.assertions) ? evalItem.assertions : [];
  if (assertions.length === 0) {
    problems.push('eval case has zero executable assertions');
  }
  return { gradeable: problems.length === 0, problems };
}

/**
 * Classify process-level outcomes that precede any grading.
 * Returns null when the response should be graded normally.
 */
function classifyExecution(modelResult) {
  const output = (modelResult && modelResult.output) || '';
  const error = (modelResult && modelResult.error) || '';
  const exitCode = modelResult ? modelResult.exitCode : 0;
  const durationMs = modelResult ? modelResult.durationMs : 0;

  if ((error && (error.includes('ETIMEDOUT') || error.includes('timed out'))) || modelResult?.timeout === true || (modelResult?.timeout === undefined && exitCode !== 0 && durationMs > 90000)) {
    return { status: STATUS.TIMEOUT, reason: 'Execution timed out before model completed response.' };
  }
  const blocked =
    /blocked by (?:gemini|safety|filter)/i.test(output) ||
    /safety rating/i.test(output) ||
    /candidate was blocked/i.test(error);
  if (blocked) {
    return { status: STATUS.BLOCKED, reason: 'Model response was blocked or suppressed by safety filters.' };
  }
  if (!output.trim() || exitCode !== 0) {
    return {
      status: STATUS.ERROR,
      reason: `Process execution error (code ${exitCode}): ${error || 'empty model output'}`
    };
  }
  return null;
}

/**
 * Structural detectors. Regex is appropriate here and only here: these test
 * whether a required output-contract element is present, not whether the
 * content of that element is correct.
 */
function detectStructure(output) {
  const text = output || '';
  const lower = text.toLowerCase();

  const classification = {
    verified: /(?:classification|\bstatus\b)[*:\s`]+verified/i.test(text) || /\[verified\]/i.test(text),
    exposureDependent:
      /(?:classification|\bstatus\b)[*:\s`]+exposure-dependent/i.test(text) || /\[exposure-dependent\]/i.test(text),
    hardening: /(?:classification|\bstatus\b)[*:\s`]+hardening/i.test(text) || /\[hardening\]/i.test(text),
    insufficientEvidence:
      /(?:classification|\bstatus\b)[*:\s`]+insufficient-evidence/i.test(text) ||
      /\[insufficient-evidence\]/i.test(text)
  };

  const severityMatch = text.match(/(?:severity|\brating\b)[*:\s`]+(critical|high|medium|low)/i);
  const priorityMatch = text.match(/\[(P[0-3])\]/i);

  const noFindings =
    /no verified (?:critical or high|security vulnerabilities)/i.test(text) ||
    /no actionable vulnerability/i.test(text) ||
    /kritik problem tapılmadı/i.test(text) ||
    /\bnot vulnerable\b/i.test(text);

  return {
    classification,
    anyClassification: Object.values(classification).some(Boolean),
    severity: severityMatch ? severityMatch[1].toLowerCase() : null,
    priority: priorityMatch ? priorityMatch[1].toUpperCase() : null,
    noFindings,
    hasAttackPath: /attack path:/i.test(text) || /execution \/ state path:/i.test(text),
    hasFix: /exact fix:/i.test(text) || /minimal fix:/i.test(text),
    hasRegressionTest: /regression test:/i.test(text),
    hasScopeExclusions:
      /reviewed scope|scope reviewed/i.test(lower) && /excluded|uninspected/i.test(lower),
    hasHandoff: /handoff/i.test(lower) || /sultan-[a-z-]+/i.test(lower)
  };
}

/**
 * Placeholder detection: an output-contract field that is filled with a token
 * carrying no information about the reviewed code. This is what distinguishes
 * "correct headings, meaningless content" from a real finding.
 */
const PLACEHOLDER_VALUES = new Set([
  'fix',
  'test',
  'evidence',
  'impact',
  'radius',
  'boundary',
  'category',
  'rationale',
  'prerequisite',
  'verification',
  'defect',
  'contract',
  'code',
  'path step',
  'diff change',
  'input',
  'trigger sequence',
  'none',
  'n/a',
  'na',
  'tbd',
  'placeholder'
]);

function countPlaceholderFields(output) {
  const fieldRe = /^\s*(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z /]{2,40})(?:\*\*)?\s*:\s*(.+?)\s*$/gm;
  let match;
  let placeholders = 0;
  let fields = 0;
  fieldRe.lastIndex = 0;
  while ((match = fieldRe.exec(output || '')) !== null) {
    const value = match[2].replace(/[`*]/g, '').trim().toLowerCase();
    fields++;
    if (PLACEHOLDER_VALUES.has(value)) placeholders++;
  }
  return { fields, placeholders };
}

/**
 * Keyword-density heuristic used ONLY as a rejection signal.
 *
 * A response that is mostly bare contract vocabulary with almost no prose is
 * keyword stuffing. This never promotes a response to PASS; it can only mark
 * one as not credible.
 */
function looksLikeKeywordStuffing(output, structure) {
  const text = (output || '').trim();
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return true;

  // Signal 1: contract fields filled with information-free placeholder tokens.
  const { fields, placeholders } = countPlaceholderFields(text);
  if (fields >= 4 && placeholders / fields >= 0.5) return true;

  // Signal 2: the substantive fields carry no sentence-level content.
  //
  // A real finding explains something in at least one field; keyword stuffing
  // produces short bare fragments throughout. Measured on the VALUE side of
  // `Field: value` lines only, so a densely structured but substantive report
  // (which is exactly what the output contract asks for) is not penalised.
  const fieldRe = /^\s*(?:[-*]\s*)?(?:\*\*)?([A-Za-z][A-Za-z /]{2,40})(?:\*\*)?\s*:\s*(.+?)\s*$/;
  const values = [];
  for (const line of lines) {
    const m = line.match(fieldRe);
    if (m) values.push(m[2].replace(/[`*]/g, '').trim());
  }
  if (values.length >= 3) {
    const longestValueWords = Math.max(...values.map((v) => v.split(/\s+/).length));
    // Not one field in the whole response contains an explanatory clause.
    if (longestValueWords <= 6) return true;
  }

  // Signal 3: neither contract structure nor narrative — a bare fragment.
  //
  // A response that declares no findings, or that contains a real explanatory
  // sentence, is substantive even when it is short, so neither is stuffing.
  const wordsPerLine = text.split(/\s+/).length / lines.length;
  const hasSentence = lines.some((l) => l.split(/\s+/).length >= 8 && /[a-z]{4,}\s+[a-z]{4,}/i.test(l));
  if (values.length === 0 && wordsPerLine < 7 && !hasSentence && !structure.noFindings) return true;

  return false;
}

/**
 * Compose a final status from assertion outcomes plus hard disqualifiers.
 * Hard disqualifiers (false positive, false negative, fabricated evidence,
 * keyword stuffing, ungradeable case) always dominate assertion counts.
 */
function composeStatus({ assertionResults, disqualifiers, contractEngaged }) {
  const firstDisqualifier = (disqualifiers || []).find(Boolean);
  if (firstDisqualifier) {
    return {
      status: firstDisqualifier.status || STATUS.FAIL,
      failureReason: firstDisqualifier.reason,
      triageCategory: firstDisqualifier.triage || null
    };
  }

  const results = assertionResults || [];
  if (results.length === 0) {
    return {
      status: STATUS.INVALID_CASE,
      failureReason: 'No executable assertions were evaluated; the case proves nothing.',
      triageCategory: 'invalid_case'
    };
  }

  const passed = results.filter((a) => a.outcome === ASSERTION.PASSED).length;
  const unverifiable = results.filter((a) => a.outcome === ASSERTION.UNVERIFIABLE).length;

  if (unverifiable === results.length) {
    // A response that produced none of the output contract's elements is not
    // "awaiting semantic judgement" — it is deterministically non-compliant.
    // Only a response that at least attempted the contract earns INDETERMINATE.
    if (contractEngaged === false) {
      return {
        status: STATUS.FAIL,
        failureReason: 'Response produced none of the required output-contract elements.',
        triageCategory: 'contract_not_followed'
      };
    }
    return {
      status: STATUS.INDETERMINATE,
      failureReason: 'No assertion could be verified deterministically; semantic judgement is required.',
      triageCategory: 'requires_semantic_judgement'
    };
  }
  if (passed === results.length) {
    return { status: STATUS.PASS, failureReason: null, triageCategory: null };
  }
  if (unverifiable > 0 && passed + unverifiable === results.length) {
    return {
      status: STATUS.INDETERMINATE,
      failureReason: `${unverifiable}/${results.length} assertions require semantic judgement.`,
      triageCategory: 'requires_semantic_judgement'
    };
  }
  if (passed >= Math.ceil(results.length / 2)) {
    return {
      status: STATUS.PARTIAL,
      failureReason: `Partial compliance: ${passed}/${results.length} assertions satisfied.`,
      triageCategory: 'assertion_refinement'
    };
  }
  return {
    status: STATUS.FAIL,
    failureReason: `Low compliance: only ${passed}/${results.length} assertions satisfied.`,
    triageCategory: 'model_output_variance'
  };
}

module.exports = {
  STATUS,
  ASSERTION,
  KNOWN_TYPES,
  validateCase,
  classifyExecution,
  detectStructure,
  countPlaceholderFields,
  looksLikeKeywordStuffing,
  composeStatus
};
