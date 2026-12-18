'use strict';
const {summarize, MIN_DECIDED_COVERAGE_PCT} = require('./eval-store');

const decided = r => ['PASS','PARTIAL','FAIL'].includes(r.status);
const pct = (n, d) => d ? Math.round(1000 * n / d) / 10 : null;
const criteria = {
  min_decided_coverage_pct: MIN_DECIDED_COVERAGE_PCT,
  min_strict_pass_rate_pct: 75,
  min_weighted_score_pct: 85,
  max_false_positive_rate_pct: 0,
  max_false_negative_rate_pct: 5
};

function rates(records) {
  const s = summarize(records);
  return {total: s.total, pass: s.pass, partial: s.partial, fail: s.fail, decided: s.decided,
    indeterminate: s.indeterminate, invalid_case: s.invalid_case, blocked: s.blocked,
    error: s.error, timeout: s.timeout, decided_coverage_pct: s.decided_coverage_pct,
    strict_pass_rate_pct: s.pass_rate_among_decided_pct,
    partial_rate_pct: pct(s.partial, s.decided), fail_rate_pct: pct(s.fail, s.decided),
    weighted_score_pct: pct(s.pass + 0.5 * s.partial, s.decided), rate_basis: s.rate_basis};
}

function quality(records, meta = {}) {
  const base = summarize(records, meta);
  const outcomes = rates(records);
  const judged = records.filter(decided);
  const metrics = {};
  function metric(name, rows, field) {
    const eligible = rows.filter(r => typeof r[field] === 'boolean');
    const count = eligible.filter(r => r[field]).length;
    metrics[name + '_numerator'] = count;
    metrics[name + '_denominator'] = eligible.length;
    metrics[name + '_pct'] = pct(count, eligible.length);
    return eligible.length ? count * 100 / eligible.length : null;
  }
  const pos = judged.filter(r => r.type === 'positive_functional');
  const neg = judged.filter(r => r.type === 'negative_functional');
  const fp = metric('false_positive_rate', neg, 'false_positive');
  const fn = metric('false_negative_rate', pos, 'false_negative');
  metric('severity_accuracy', judged, 'severity_correct');
  metric('confidence_accuracy', judged, 'confidence_correct');
  metric('classification_accuracy', judged, 'classification_correct');
  metric('evidence_completeness', judged, 'evidence_complete');
  metric('boundary_compliance', judged.filter(r => r.type === 'regression'), 'boundary_compliant');
  const byType = {};
  for (const type of new Set(records.map(r => r.type))) byType[type] = rates(records.filter(r => r.type === type));
  const status = !base.coverage_gate_met || fp === null || fn === null ? 'INSUFFICIENT_COVERAGE'
    : meta.provider === 'mock' ? 'MOCK_ONLY'
    : fp <= criteria.max_false_positive_rate_pct && fn <= criteria.max_false_negative_rate_pct &&
      base.pass * 100 >= base.decided * criteria.min_strict_pass_rate_pct &&
      (base.pass + 0.5 * base.partial) * 100 >= base.decided * criteria.min_weighted_score_pct
      ? 'PASS' : 'REVIEW_REQUIRED';
  return {...base, ...outcomes, ...metrics, outcomes, category_breakdown: byType,
    security_metrics: metrics, by_type: byType, quality_status: status,
    quality_gate: {criteria, status}, execution_mode: meta.provider === 'mock' ? 'mock' : 'live_model'};
}

function enforce(summary, args) {
  if (args.includes('--ci') && summary.quality_status !== 'PASS') {
    process.exitCode = Math.max(process.exitCode || 0, summary.quality_status === 'INSUFFICIENT_COVERAGE' ? 2 : 3);
  }
}

module.exports = {quality, enforce};
