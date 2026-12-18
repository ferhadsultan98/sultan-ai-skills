#!/usr/bin/env node

/**
 * Result storage and summary semantics.
 *
 * Two rules are enforced structurally rather than by convention:
 *
 *  1. Each provider x delivery condition writes to its own directory, so one
 *     condition can never overwrite another and results are never aggregated
 *     into a single cross-provider quality number.
 *
 *  2. Rates are computed over DECIDED cases only. INDETERMINATE is never
 *     converted into PASS or FAIL to improve coverage, and a run whose decided
 *     coverage falls below the gate is not reported as passed even when every
 *     decided case passed.
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const RESULTS_ROOT = path.join(root, 'eval-results', 'runs');

/** Minimum share of cases that must be decided before a quality claim is allowed. */
const MIN_DECIDED_COVERAGE_PCT = 70;

const ACCEPTED = 'PASS';
const REJECTED = 'FAIL';
const UNDECIDED = ['INDETERMINATE', 'INVALID_CASE', 'BLOCKED', 'TIMEOUT', 'ERROR'];

/**
 * Directory for one experimental condition.
 * e.g. eval-results/claude/native/, eval-results/agy/prompt-injected/
 */
function resultPathFor({ provider, delivery, kind = null }) {
  const deliverySlug = String(delivery).replace(/_/g, '-');
  const parts = [RESULTS_ROOT, provider, deliverySlug];
  if (kind) parts.push(kind);
  for (const part of parts.slice(1)) {
    if (!/^[a-z0-9_-]+$/i.test(part)) throw Error('Invalid condition');
  }
  const dir = path.join(...parts);
  fs.mkdirSync(dir, { recursive: true });
  return provider === 'mock' ? dir : fs.mkdtempSync(path.join(dir, 'run-'));
}

function writeRun(dir, filename, records) {
  const file = path.join(dir, filename);
  fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');
  return file;
}

function writeSummary(dir, filename, summary) {
  const file = path.join(dir, filename);
  fs.writeFileSync(file, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  return file;
}

/**
 * Build a summary with explicit decided/undecided accounting.
 */
function summarize(records, meta = {}) {
  const total = records.length;

  const pass = records.filter((r) => r.status === ACCEPTED).length;
  const fail = records.filter((r) => r.status === REJECTED).length;
  const partial = records.filter((r) => r.status === 'PARTIAL').length;
  const indeterminate = records.filter((r) => r.status === 'INDETERMINATE').length;
  const invalidCase = records.filter((r) => r.status === 'INVALID_CASE').length;
  const blocked = records.filter((r) => r.status === 'BLOCKED').length;
  const timeout = records.filter((r) => r.status === 'TIMEOUT' || r.timeout === true).length;
  const error = records.filter((r) => r.status === 'ERROR' || r.exit_status === 'cli_error' ||
    r.exit_status === 'spawn_error' || r.exit_status === 'executable_unresolved').length;

  // Decided = the population any rate may legitimately be computed over.
  const decided = pass + partial + fail;
  const decidedCoverage = total > 0 ? (decided / total) * 100 : 0;
  const passRateAmongDecided = decided > 0 ? (pass / decided) * 100 : 0;

  const coverageMet = decidedCoverage >= MIN_DECIDED_COVERAGE_PCT;

  return {
    timestamp: new Date().toISOString(),
    provider: meta.provider || null,
    requested_model: meta.model || null,
    skill_delivery: meta.delivery || null,
    corpus: meta.corpus || null,
    cli_name: records[0] ? records[0].cli_name : null,
    cli_version: records[0] ? records[0].cli_version : null,
    // Reported only when the CLI actually exposed it; never inferred.
    resolved_model_version: records[0] ? records[0].resolved_model_version : null,

    total,
    decided,
    pass,
    partial,
    fail,
    indeterminate,
    invalid_case: invalidCase,
    blocked,
    timeout,
    error,

    decided_coverage_pct: Math.round(decidedCoverage * 10) / 10,
    pass_rate_among_decided_pct: decided ? Math.round(passRateAmongDecided * 10) / 10 : null,

    rate_basis:
      'decided cases only (pass + partial + fail); indeterminate, invalid, blocked, timeout and error are excluded and are never reclassified',
    min_decided_coverage_pct: MIN_DECIDED_COVERAGE_PCT,
    coverage_gate_met: coverageMet,
    // A quality claim requires both a high pass rate AND enough decided cases.
    quality_status: coverageMet ? (passRateAmongDecided >= 75 ? 'PASS' : 'REVIEW_REQUIRED') : 'INSUFFICIENT_COVERAGE',
    aggregation_policy:
      'results are stored per provider and delivery condition and must never be merged into a single cross-provider score'
  };
}

module.exports = {
  RESULTS_ROOT,
  MIN_DECIDED_COVERAGE_PCT,
  resultPathFor,
  writeRun,
  writeSummary,
  summarize
};
