#!/usr/bin/env node

/**
 * Routing outcome classification.
 *
 * This grades SKILL SELECTION only. It says nothing about whether the answer
 * the skill then produced was good — that is what the Phase 1 behavioural
 * graders measure, and the two must not be conflated.
 *
 * Classification is computed from the observed set of skills the runtime
 * actually loaded, never from anything the model said about its own choice.
 */

const OUTCOME = {
  CORRECT_PRIMARY: 'CORRECT_PRIMARY',
  CORRECT_MULTI: 'CORRECT_MULTI',
  MISROUTE: 'MISROUTE',
  COLLISION: 'COLLISION',
  MISSED_ROUTE: 'MISSED_ROUTE',
  FALSE_TRIGGER: 'FALSE_TRIGGER',
  UNOBSERVABLE: 'UNOBSERVABLE',
  CLI_ERROR: 'CLI_ERROR',
  TIMEOUT: 'TIMEOUT'
};

/** Outcomes that represent a usable routing observation. */
const OBSERVABLE = new Set([
  OUTCOME.CORRECT_PRIMARY,
  OUTCOME.CORRECT_MULTI,
  OUTCOME.MISROUTE,
  OUTCOME.COLLISION,
  OUTCOME.MISSED_ROUTE,
  OUTCOME.FALSE_TRIGGER
]);

/** Outcomes that count as correct routing. */
const CORRECT = new Set([OUTCOME.CORRECT_PRIMARY, OUTCOME.CORRECT_MULTI]);

/**
 * Classify one routing observation.
 *
 * @param {object} testCase  corpus case: {primary, supporting, must_not_select, expected_mode}
 * @param {object} observation  from routing-observer
 */
function classifyRouting(testCase, observation) {
  const loaded = Array.isArray(observation.skills_invoked) ? observation.skills_invoked : [];

  if (observation.status === 'timeout') {
    return { outcome: OUTCOME.TIMEOUT, loaded, detail: 'Execution timed out before routing could be observed.' };
  }
  if (observation.status === 'cli_error') {
    return { outcome: OUTCOME.CLI_ERROR, loaded, detail: observation.error || 'Provider or runtime failure.' };
  }

  // A run that produced no init event never had a session, so nothing about
  // routing can be concluded from it.
  const available = Array.isArray(observation.available_skills) ? observation.available_skills : [];
  if (available.length === 0) {
    return {
      outcome: OUTCOME.UNOBSERVABLE,
      loaded,
      detail: 'No session init event: the set of competing skills could not be confirmed.'
    };
  }

  const expectedPrimary = testCase.primary || null;
  const allowedSecondary = new Set(testCase.supporting || testCase.allowed_secondary || []);
  const prohibited = new Set(testCase.must_not_select || []);
  const mode = testCase.expected_mode || (expectedPrimary ? 'single' : 'none');

  if (mode === 'forbid_subject' || mode === 'require_subject') {
    const subject = testCase.subject_skill || (mode === 'forbid_subject' ? testCase.must_not_select?.[0] : expectedPrimary);
    if (!subject || !available.includes(subject)) {
      return {outcome: OUTCOME.UNOBSERVABLE, loaded, detail:'Subject absent from observed inventory.'};
    }
    const found = loaded.includes(subject);
    const ok = mode === 'forbid_subject' ? !found : found;
    return {outcome: ok ? OUTCOME.CORRECT_PRIMARY : found ? OUTCOME.FALSE_TRIGGER : OUTCOME.MISSED_ROUTE,
      loaded, detail: mode + ' ' + subject, prohibited_loaded: found && !ok ? [subject] : []};
  }
  if (mode === 'explicit' && !loaded.length) {
    return {outcome: OUTCOME.UNOBSERVABLE, loaded, detail:'Slash expansion cannot be inferred from silence.'};
  }
  // --- Negative / out-of-scope cases: no skill should have been loaded. ---
  if (mode === 'none' || !expectedPrimary) {
    if (testCase.scope === 'sultan' ? !loaded.some(s => s.startsWith('sultan-')) : !loaded.length) {
      return { outcome: OUTCOME.CORRECT_PRIMARY, loaded, detail: 'No in-scope skill loaded.' };
    }
    return {
      outcome: OUTCOME.FALSE_TRIGGER,
      loaded,
      detail: `Out-of-scope query loaded: ${loaded.join(', ')}`
    };
  }

  // --- A skill was required but none was loaded. ---
  if (loaded.length === 0) {
    return {
      outcome: OUTCOME.MISSED_ROUTE,
      loaded,
      detail: `Expected ${expectedPrimary} but no skill was loaded.`
    };
  }

  const prohibitedLoaded = loaded.filter((s) => prohibited.has(s));
  const primaryLoaded = loaded.includes(expectedPrimary);

  // A prohibited competitor loaded alongside the primary is a collision; the
  // primary being correct does not excuse split authority.
  if (primaryLoaded && prohibitedLoaded.length > 0) {
    return {
      outcome: OUTCOME.COLLISION,
      loaded,
      prohibited_loaded: prohibitedLoaded,
      detail: `Primary ${expectedPrimary} loaded, but prohibited: ${prohibitedLoaded.join(', ')}`
    };
  }

  if (!primaryLoaded) {
    return {
      outcome: OUTCOME.MISROUTE,
      loaded,
      prohibited_loaded: prohibitedLoaded,
      detail: `Expected ${expectedPrimary}, got: ${loaded.join(', ')}`
    };
  }

  // Primary loaded, nothing prohibited. Anything extra must be permitted.
  const extras = loaded.filter((s) => s !== expectedPrimary);
  const unpermitted = extras.filter((s) => !allowedSecondary.has(s));

  if (extras.length === 0) {
    return { outcome: OUTCOME.CORRECT_PRIMARY, loaded, detail: `Only ${expectedPrimary} loaded.` };
  }
  if (unpermitted.length === 0) {
    return {
      outcome: OUTCOME.CORRECT_MULTI,
      loaded,
      detail: `Primary ${expectedPrimary} plus permitted: ${extras.join(', ')}`
    };
  }

  // Extra skills that are neither permitted nor explicitly prohibited. The
  // corpus did not forbid them, so this is reported as a collision for review
  // rather than silently accepted as correct composition.
  return {
    outcome: OUTCOME.COLLISION,
    loaded,
    prohibited_loaded: unpermitted,
    detail: `Primary ${expectedPrimary} loaded with unpermitted extras: ${unpermitted.join(', ')}`
  };
}

/**
 * Aggregate routing metrics. Rates are computed over observable cases only;
 * unobservable, error and timeout cases are reported separately and are never
 * counted as either success or failure.
 */
function summarizeRouting(records, meta = {}) {
  const total = records.length;
  const count = (o) => records.filter((r) => r.outcome === o).length;

  const observable = records.filter((r) => OBSERVABLE.has(r.outcome));
  const correct = records.filter((r) => CORRECT.has(r.outcome));

  // Cases that required a primary skill (i.e. not the `none` mode).
  const requiringPrimary = observable.filter(r => r.expected_primary && !['require_subject','explicit'].includes(r.expected_mode));
  const correctRequiringPrimary = requiringPrimary.filter((r) => CORRECT.has(r.outcome));

  const negativeCases = observable.filter(r => !r.expected_primary && r.expected_mode !== 'forbid_subject');
  const falseTriggers = negativeCases.filter((r) => r.outcome === OUTCOME.FALSE_TRIGGER);

  // Collision rate applies only where the corpus defined something to exclude.
  const collisionApplicable = observable.filter(
    (r) => r.expected_primary && Array.isArray(r.must_not_select) && r.must_not_select.length > 0
  );
  const collisions = collisionApplicable.filter((r) => r.outcome === OUTCOME.COLLISION);

  const pct = (n, d) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);

  return {
    timestamp: new Date().toISOString(),
    provider: meta.provider || 'claude',
    skill_delivery: meta.delivery || 'native',
    requested_model: meta.model || null,
    cli_version: meta.cli_version || null,
    corpus: meta.corpus || null,
    skills_competing: meta.skills_competing || null,

    total,
    observable: observable.length,
    observation_coverage_pct: pct(observable.length, total),

    correct_primary: count(OUTCOME.CORRECT_PRIMARY),
    correct_multi: count(OUTCOME.CORRECT_MULTI),
    misroutes: count(OUTCOME.MISROUTE),
    collisions: count(OUTCOME.COLLISION),
    missed_routes: count(OUTCOME.MISSED_ROUTE),
    false_triggers: count(OUTCOME.FALSE_TRIGGER),
    unobservable: count(OUTCOME.UNOBSERVABLE),
    cli_errors: count(OUTCOME.CLI_ERROR),
    timeouts: count(OUTCOME.TIMEOUT),

    primary_routing_accuracy_pct: pct(correctRequiringPrimary.length, requiringPrimary.length),
    primary_accuracy_numerator: correctRequiringPrimary.length,
    primary_accuracy_denominator: requiringPrimary.length,

    subject_violations: observable.filter(r => r.expected_mode === 'forbid_subject' && r.outcome === OUTCOME.FALSE_TRIGGER).length,
    subject_exclusion_checks: observable.filter(r => r.expected_mode === 'forbid_subject').length,
    checks_passed: correct.length,
    checks_passed_pct: pct(correct.length, observable.length),
    false_trigger_rate_pct: pct(falseTriggers.length, negativeCases.length),
    false_trigger_numerator: falseTriggers.length,
    false_trigger_denominator: negativeCases.length,

    collision_rate_pct: pct(collisions.length, collisionApplicable.length),
    collision_numerator: collisions.length,
    collision_denominator: collisionApplicable.length,

    min_observation_coverage_pct: 95,
    observation_gate_met: pct(observable.length, total) >= 95,
    rate_basis:
      'routing rates are computed over observable cases only; unobservable, CLI error and timeout cases are excluded and never reclassified',
    scope_note:
      'these metrics describe skill SELECTION only and say nothing about the quality of the answer a selected skill produced'
  };
}

/** Build a 22x22 expected-vs-actual confusion matrix from observed records. */
function buildConfusionMatrix(records, allSkills) {
  const matrix = {};
  for (const skill of allSkills) {
    matrix[skill] = {};
  }
  matrix.__none__ = {};

  for (const record of records) {
    if (!OBSERVABLE.has(record.outcome)) continue;
    const expected = record.expected_mode === 'forbid_subject' ? 'exclude:' + record.subject_skill : record.expected_primary || '__none__';
    if (!matrix[expected]) matrix[expected] = {};
    const loaded = record.loaded && record.loaded.length > 0 ? record.loaded : ['__none__'];
    for (const actual of loaded) {
      matrix[expected][actual] = (matrix[expected][actual] || 0) + 1;
    }
  }
  return matrix;
}

/** Rank pairs (expected, wrongly-loaded) by observed frequency. */
function rankCollisionPairs(records) {
  const pairs = {};
  for (const record of records) {
    if (!OBSERVABLE.has(record.outcome)) continue;
    if (record.outcome === OUTCOME.CORRECT_PRIMARY || record.outcome === OUTCOME.CORRECT_MULTI) continue;
    const expected = record.expected_primary || '(none expected)';
    for (const actual of record.loaded || []) {
      if (actual === record.expected_primary) continue;
      const key = `${expected} -> ${actual}`;
      pairs[key] = (pairs[key] || 0) + 1;
    }
  }
  return Object.entries(pairs)
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count);
}

module.exports = {
  OUTCOME,
  OBSERVABLE,
  CORRECT,
  classifyRouting,
  summarizeRouting,
  buildConfusionMatrix,
  rankCollisionPairs
};
