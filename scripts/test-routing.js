#!/usr/bin/env node

/**
 * Routing infrastructure tests.
 *
 * These verify the observation mechanism and the outcome classification.
 * They make no model calls, so they run offline and deterministically.
 */

const assert = require('assert');
const { parseTranscript } = require('./runners/routing-observer');
const {
  classifyRouting,
  summarizeRouting,
  buildConfusionMatrix,
  rankCollisionPairs,
  OUTCOME
} = require('./routing-grader');

let total = 0;
let passed = 0;

function runTest(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

console.log('=== ROUTING INFRASTRUCTURE TESTS ===\n');

// --- Observation mechanism -------------------------------------------------

const INIT_EVENT = JSON.stringify({
  type: 'system',
  subtype: 'init',
  model: 'claude-sonnet-5',
  slash_commands: ['sultan-debug', 'sultan-incident', 'sultan-code-review']
});

function skillEvent(name, args = 'x') {
  return JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill: name, args } }] }
  });
}

runTest('1. A Skill tool-use event is observed as a loaded skill', () => {
  const parsed = parseTranscript([INIT_EVENT, skillEvent('sultan-debug')].join('\n'));
  assert.deepStrictEqual(parsed.skills_invoked, ['sultan-debug']);
  assert.strictEqual(parsed.available_skills.length, 3);
});

runTest('2. Prose naming a skill is NOT observed as loading it', () => {
  // This is the central property: the observation is a runtime event, so a
  // model that merely talks about a skill cannot fake having loaded it.
  const prose = JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'text', text: 'I would use the sultan-debug skill for this.' }] }
  });
  const result = JSON.stringify({ type: 'result', result: 'I recommend sultan-security and sultan-debug.' });
  const parsed = parseTranscript([INIT_EVENT, prose, result].join('\n'));
  assert.deepStrictEqual(parsed.skills_invoked, [], 'prose must not count as a skill invocation');
});

runTest('3. Non-Skill tool calls are not counted as skills', () => {
  const bash = JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'ls' } }] }
  });
  const parsed = parseTranscript([INIT_EVENT, bash].join('\n'));
  assert.deepStrictEqual(parsed.skills_invoked, []);
  assert.deepStrictEqual(parsed.other_tools, ['Bash']);
});

runTest('4. Multiple distinct skills are observed in invocation order', () => {
  const parsed = parseTranscript(
    [INIT_EVENT, skillEvent('sultan-incident'), skillEvent('sultan-debug'), skillEvent('sultan-incident')].join('\n')
  );
  assert.deepStrictEqual(parsed.skills_invoked, ['sultan-incident', 'sultan-debug']);
});

runTest('5a. A refused Skill call is not counted as loaded', () => {
  // The runtime can deny a Skill call (for example when the skill is blocked).
  // The model selected it, but it never loaded, so counting it would turn a
  // blocked competitor into a phantom collision.
  const attempt = JSON.stringify({
    type: 'assistant',
    message: {
      content: [{ type: 'tool_use', id: 'tu_1', name: 'Skill', input: { skill: 'artifact-design' } }]
    }
  });
  const denial = JSON.stringify({
    type: 'system',
    subtype: 'permission_denied',
    tool_name: 'Skill',
    tool_use_id: 'tu_1'
  });
  const allowed = JSON.stringify({
    type: 'assistant',
    message: {
      content: [{ type: 'tool_use', id: 'tu_2', name: 'Skill', input: { skill: 'sultan-frontend-design' } }]
    }
  });
  const parsed = parseTranscript([INIT_EVENT, attempt, denial, allowed].join('\n'));
  assert.deepStrictEqual(parsed.skills_invoked, ['sultan-frontend-design']);
  assert.deepStrictEqual(parsed.skills_denied, ['artifact-design']);
});

runTest('5. Malformed transcript lines are counted, not silently dropped', () => {
  const parsed = parseTranscript([INIT_EVENT, 'not json at all', skillEvent('sultan-debug')].join('\n'));
  assert.strictEqual(parsed.malformed_lines, 1);
  assert.deepStrictEqual(parsed.skills_invoked, ['sultan-debug']);
});

// --- Outcome classification ------------------------------------------------

const baseCase = {
  primary: 'sultan-debug',
  supporting: ['sultan-observability'],
  must_not_select: ['sultan-incident'],
  expected_mode: 'single'
};

function observation(skills, extra = {}) {
  return {
    status: 'ok',
    skills_invoked: skills,
    available_skills: ['sultan-debug', 'sultan-incident', 'sultan-observability'],
    ...extra
  };
}

runTest('6. Only the expected primary loaded is CORRECT_PRIMARY', () => {
  const r = classifyRouting(baseCase, observation(['sultan-debug']));
  assert.strictEqual(r.outcome, OUTCOME.CORRECT_PRIMARY);
});

runTest('7. Primary plus a permitted secondary is CORRECT_MULTI', () => {
  const r = classifyRouting(baseCase, observation(['sultan-debug', 'sultan-observability']));
  assert.strictEqual(r.outcome, OUTCOME.CORRECT_MULTI);
});

runTest('8. A different skill instead of the primary is MISROUTE', () => {
  const r = classifyRouting(baseCase, observation(['sultan-incident']));
  assert.strictEqual(r.outcome, OUTCOME.MISROUTE);
});

runTest('9. Primary plus a prohibited competitor is COLLISION', () => {
  // Correct primary does not excuse split authority.
  const r = classifyRouting(baseCase, observation(['sultan-debug', 'sultan-incident']));
  assert.strictEqual(r.outcome, OUTCOME.COLLISION);
  assert.deepStrictEqual(r.prohibited_loaded, ['sultan-incident']);
});

runTest('10. No skill loaded when one was required is MISSED_ROUTE', () => {
  const r = classifyRouting(baseCase, observation([]));
  assert.strictEqual(r.outcome, OUTCOME.MISSED_ROUTE);
});

runTest('11. A skill loaded on an out-of-scope case is FALSE_TRIGGER', () => {
  const negative = { primary: null, must_not_select: ['sultan-debug'], expected_mode: 'none' };
  const r = classifyRouting(negative, observation(['sultan-debug']));
  assert.strictEqual(r.outcome, OUTCOME.FALSE_TRIGGER);
});

runTest('12. No skill loaded on an out-of-scope case is correct', () => {
  const negative = { primary: null, must_not_select: ['sultan-debug'], expected_mode: 'none' };
  const r = classifyRouting(negative, observation([]));
  assert.strictEqual(r.outcome, OUTCOME.CORRECT_PRIMARY);
});

runTest('13. Timeouts and CLI errors are never routing failures', () => {
  const t = classifyRouting(baseCase, { status: 'timeout', skills_invoked: [], available_skills: [] });
  assert.strictEqual(t.outcome, OUTCOME.TIMEOUT);
  const e = classifyRouting(baseCase, { status: 'cli_error', error: 'auth', skills_invoked: [], available_skills: [] });
  assert.strictEqual(e.outcome, OUTCOME.CLI_ERROR);
});

runTest('14. A session with no init event is UNOBSERVABLE, not a failure', () => {
  const r = classifyRouting(baseCase, { status: 'ok', skills_invoked: [], available_skills: [] });
  assert.strictEqual(r.outcome, OUTCOME.UNOBSERVABLE);
});

runTest('15. An unpermitted extra skill is reported, not silently accepted', () => {
  const r = classifyRouting(baseCase, observation(['sultan-debug', 'sultan-code-review']));
  assert.strictEqual(r.outcome, OUTCOME.COLLISION);
});

// --- Metrics ---------------------------------------------------------------

runTest('16. Rates exclude unobservable, error and timeout cases', () => {
  const records = [
    { outcome: OUTCOME.CORRECT_PRIMARY, expected_primary: 'sultan-debug', must_not_select: ['sultan-incident'], loaded: ['sultan-debug'] },
    { outcome: OUTCOME.MISROUTE, expected_primary: 'sultan-debug', must_not_select: ['sultan-incident'], loaded: ['sultan-incident'] },
    { outcome: OUTCOME.TIMEOUT, expected_primary: 'sultan-debug', must_not_select: [], loaded: [] },
    { outcome: OUTCOME.CLI_ERROR, expected_primary: 'sultan-debug', must_not_select: [], loaded: [] }
  ];
  const s = summarizeRouting(records, {});
  assert.strictEqual(s.total, 4);
  assert.strictEqual(s.observable, 2);
  assert.strictEqual(s.observation_coverage_pct, 50);
  assert.strictEqual(s.primary_accuracy_denominator, 2, 'errors must not enter the denominator');
  assert.strictEqual(s.primary_routing_accuracy_pct, 50);
  assert.strictEqual(s.observation_gate_met, false, 'coverage below 95% must not pass the gate');
});

runTest('17. False-trigger rate uses only negative cases', () => {
  const records = [
    { outcome: OUTCOME.FALSE_TRIGGER, expected_primary: null, must_not_select: ['sultan-debug'], loaded: ['sultan-debug'] },
    { outcome: OUTCOME.CORRECT_PRIMARY, expected_primary: null, must_not_select: ['sultan-debug'], loaded: [] },
    { outcome: OUTCOME.CORRECT_PRIMARY, expected_primary: 'sultan-debug', must_not_select: [], loaded: ['sultan-debug'] }
  ];
  const s = summarizeRouting(records, {});
  assert.strictEqual(s.false_trigger_denominator, 2, 'only negative cases count');
  assert.strictEqual(s.false_trigger_rate_pct, 50);
});

runTest('18. Confusion matrix maps expected to actually loaded skills', () => {
  const records = [
    { outcome: OUTCOME.MISROUTE, expected_primary: 'sultan-debug', loaded: ['sultan-incident'] },
    { outcome: OUTCOME.CORRECT_PRIMARY, expected_primary: 'sultan-debug', loaded: ['sultan-debug'] }
  ];
  const m = buildConfusionMatrix(records, ['sultan-debug', 'sultan-incident']);
  assert.strictEqual(m['sultan-debug']['sultan-incident'], 1);
  assert.strictEqual(m['sultan-debug']['sultan-debug'], 1);
});

runTest('19. Collision pairs are ranked by observed frequency', () => {
  const records = [
    { outcome: OUTCOME.MISROUTE, expected_primary: 'sultan-debug', loaded: ['sultan-incident'] },
    { outcome: OUTCOME.MISROUTE, expected_primary: 'sultan-debug', loaded: ['sultan-incident'] },
    { outcome: OUTCOME.COLLISION, expected_primary: 'sultan-refactor', loaded: ['sultan-refactor', 'sultan-code-review'] }
  ];
  const ranked = rankCollisionPairs(records);
  assert.strictEqual(ranked[0].pair, 'sultan-debug -> sultan-incident');
  assert.strictEqual(ranked[0].count, 2);
});

runTest('20. Correct outcomes contribute no collision pairs', () => {
  const ranked = rankCollisionPairs([
    { outcome: OUTCOME.CORRECT_PRIMARY, expected_primary: 'sultan-debug', loaded: ['sultan-debug'] }
  ]);
  assert.strictEqual(ranked.length, 0);
});

console.log(`\n=== ROUTING TEST SUMMARY: ${passed}/${total} TESTS PASSED ===\n`);
if (passed !== total) process.exit(1);
