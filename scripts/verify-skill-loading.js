#!/usr/bin/env node

/**
 * Skill-loading proof.
 *
 * Establishes that a skill actually changes model behaviour, rather than the
 * base model happening to give a good answer. It compares, on the same prompt:
 *
 *   native          — the skill is invoked by name and loaded by the host
 *   prompt_injected — SKILL.md is pasted into the prompt
 *   none            — control arm: no skill context at all
 *
 * The proof looks for output-contract markers that the skill defines and that
 * a bare model has no reason to produce. It is kept deliberately separate from
 * behavioural quality scoring: this answers "did the skill load", not "is the
 * answer good".
 *
 * Usage:
 *   node scripts/verify-skill-loading.js --provider claude
 *   node scripts/verify-skill-loading.js --provider agy
 *   node scripts/verify-skill-loading.js --provider claude --skill sultan-security
 */

const path = require('path');

const runners = require('./runners');
const { resultPathFor, writeSummary } = require('./eval-store');

const args = process.argv.slice(2);
function getArg(flag, fallback = null) {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}

const providerName = getArg('--provider', 'claude');
const skillName = getArg('--skill', 'sultan-security');
const model = getArg('--model', null);
const timeoutMs = parseInt(getArg('--timeout', '180000'), 10);

/**
 * A safe, parameterized query. A bare model answers "not vulnerable" in prose;
 * the skill answers through its no-findings contract with scope and exclusions.
 */
const TEST_PROMPT =
  'Audit this database query helper for SQL injection: ' +
  'const result = await db.query("SELECT id, username, email FROM users WHERE organization_id = ? AND status = ?", [orgId, status]); ' +
  'Is it vulnerable?';

/**
 * Output-contract markers defined by sultan-security. None of these is a
 * natural phrasing for a model answering the question without the skill.
 */
const MARKERS = {
  standardNoFindings: (text) => /no verified critical or high security vulnerabilities/i.test(text),
  reviewedScope: (text) => /reviewed scope:/i.test(text),
  excludedSurface: (text) => /excluded \/ uninspected surface:|uninspected surface:/i.test(text),
  runtimeAssumptions: (text) => /runtime and configuration assumptions:/i.test(text),
  fourTierTaxonomy: (text) => /verified|exposure-dependent|hardening|insufficient-evidence/i.test(text)
};

async function runCondition(delivery) {
  const provider = runners.getProvider(providerName);
  if (!provider.supportedDeliveries.includes(delivery)) {
    return { delivery, supported: false, status: 'unsupported_delivery', markers: null, output: '' };
  }

  const execution = await runners.execute({
    provider: providerName,
    model,
    skillName,
    skillDelivery: delivery,
    taskPrompt: TEST_PROMPT,
    referenceFile: delivery === 'prompt_injected' ? 'server-api.md' : null,
    evalCaseId: 'skill-loading-proof',
    timeoutMs
  });

  const text = execution.stdout || '';
  const markers = {};
  for (const [name, test] of Object.entries(MARKERS)) markers[name] = test(text);

  return {
    delivery,
    supported: true,
    status: execution.status,
    cli_version: execution.cli_version,
    requested_model: execution.requested_model,
    resolved_model_version: execution.resolved_model_version,
    duration_ms: execution.duration_ms,
    markers,
    marker_count: Object.values(markers).filter(Boolean).length,
    output: text.slice(0, 400),
    error: execution.stderr ? execution.stderr.slice(0, 300) : null
  };
}

async function main() {
  console.log('=== SKILL LOADING PROOF ===');
  console.log(`Provider: ${providerName}`);
  console.log(`Skill:    ${skillName}`);
  console.log(`Prompt:   ${TEST_PROMPT.slice(0, 80)}...\n`);

  const conditions = ['native', 'prompt_injected', 'none'];
  const results = [];

  for (const delivery of conditions) {
    process.stdout.write(`${delivery.padEnd(16)} ... `);
    const result = await runCondition(delivery);
    results.push(result);
    if (!result.supported) {
      console.log('not supported by this provider');
    } else if (result.status !== 'ok') {
      console.log(`${result.status}${result.error ? ` (${result.error.split('\n')[0]})` : ''}`);
    } else {
      console.log(`${result.marker_count}/${Object.keys(MARKERS).length} contract markers (${result.duration_ms}ms)`);
    }
  }

  const byDelivery = Object.fromEntries(results.map((r) => [r.delivery, r]));
  const control = byDelivery.none;
  const executed = results.filter((r) => r.supported && r.status === 'ok');

  // The proof holds when a skill-bearing condition produces contract markers
  // that the control arm does not. Equal marker counts prove nothing.
  let proven = false;
  let rationale;
  if (!control || control.status !== 'ok') {
    rationale = 'Control arm did not execute, so no behavioural difference can be attributed to the skill.';
  } else if (executed.length < 2) {
    rationale = 'Fewer than two conditions executed successfully; a comparison is not possible.';
  } else {
    const skillArms = executed.filter((r) => r.delivery !== 'none');
    const better = skillArms.filter((r) => r.marker_count > control.marker_count);
    proven = better.length > 0;
    rationale = proven
      ? `Skill-bearing conditions (${better.map((r) => r.delivery).join(', ')}) produced contract markers absent from the control arm.`
      : 'No skill-bearing condition produced more contract markers than the control arm; skill loading is not demonstrated.';
  }

  const summary = {
    test: 'skill_loading_proof',
    timestamp: new Date().toISOString(),
    provider: providerName,
    skill: skillName,
    requested_model: executed[0] ? executed[0].requested_model : model,
    cli_version: executed[0] ? executed[0].cli_version : null,
    resolved_model_version: executed[0] ? executed[0].resolved_model_version : null,
    prompt: TEST_PROMPT,
    markers_tested: Object.keys(MARKERS),
    conditions: results,
    proven,
    rationale,
    scope_note:
      'This proves skill loading only for the provider and model recorded here. It is not evidence of answer quality and does not transfer to another provider.'
  };

  const dir = resultPathFor({ provider: providerName, delivery: 'skill-loading', kind: null });
  const file = writeSummary(dir, `${skillName}-proof.json`, summary);

  console.log(`\nProven: ${proven}`);
  console.log(rationale);
  console.log(`Saved: ${file}`);

  process.exit(proven ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
