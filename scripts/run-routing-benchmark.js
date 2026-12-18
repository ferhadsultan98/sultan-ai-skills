#!/usr/bin/env node

/**
 * Native skill-routing benchmark.
 *
 * Executes routing cases against a real Claude Code session in which all
 * installed Sultan skills compete simultaneously, and observes which skills the
 * runtime actually loaded via the `Skill` tool-use events in the stream-json
 * transcript.
 *
 * Semantic cases use common context framing. Explicit commands are passed verbatim.
 * Usage:
 *   node scripts/run-routing-benchmark.js --corpus coexistence
 *   node scripts/run-routing-benchmark.js --corpus triggers --limit 20
 *   node scripts/run-routing-benchmark.js --corpus coexistence --repeat 3 --cases a,b,c
 */

const fs = require('fs');
const path = require('path');

const { observeRouting, DEFAULT_MODEL } = require('./runners/routing-observer');
const {
  classifyRouting,
  summarizeRouting,
  buildConfusionMatrix,
  rankCollisionPairs,
  OBSERVABLE
} = require('./routing-grader');
const { resultPathFor, writeRun, writeSummary } = require('./eval-store');

const root = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
function getArg(flag, fallback = null) {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}

const corpusName = getArg('--corpus', 'coexistence');
const model = getArg('--model', DEFAULT_MODEL);
const limit = parseInt(getArg('--limit', '0'), 10);
const repeat = parseInt(getArg('--repeat', '1'), 10);
const concurrency = parseInt(getArg('--concurrency', '2'), 10);
const timeoutMs = parseInt(getArg('--timeout', '300000'), 10);
const caseFilter = getArg('--cases', null);
const outputName = getArg('--out', null);
const dryRun = args.includes('--dry-run');
// Blocks the content-producing skills bundled inside the Claude binary, which is
// the closest achievable approximation of a Sultan-only competing set.
const blockBundled = args.includes('--block-bundled');

/** Every installed skill name, used for the confusion matrix axes. */
function allSkillNames() {
  return fs
    .readdirSync(root)
    .filter((entry) => entry.startsWith('sultan-'))
    .filter((entry) => fs.existsSync(path.join(root, entry, 'SKILL.md')))
    .sort();
}

/** Load the coexistence corpus: all 22 skills competing on one query. */
function loadCoexistenceCorpus() {
  const file = path.join(root, 'evals', 'routing-cases.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return data.cases.map((item) => ({
    id: item.id,
    query: item.query,
    primary: item.primary,
    supporting: item.supporting || [],
    must_not_select: item.must_not_select || [],
    expected_mode: item.expected_mode || (item.primary ? 'single' : 'none'),
    reason: item.reason,
    source: 'coexistence'
  }));
}

/**
 * Load per-skill trigger suites. These answer a different question from the
 * coexistence corpus — focused positive/negative/ambiguous behaviour for one
 * skill — so they are executed and reported separately.
 */
function loadTriggerCorpus() {
  const cases = [];
  for (const skill of allSkillNames()) {
    const file = path.join(root, skill, 'evals', 'evals.json');
    if (!fs.existsSync(file)) continue;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [index, trigger] of (data.trigger_evals || []).entries()) {
      cases.push({
        id: `${skill}-trigger-${trigger.case || 'case'}-${index}`,
        query: trigger.query,
        // A positive trigger expects this skill; a negative one expects that
        // this skill is NOT selected, which the grader models as "no required
        // primary, and this skill must not be loaded".
        primary: trigger.should_trigger ? skill : null,
        supporting: [],
        must_not_select: trigger.should_trigger ? [] : [skill],
        expected_mode: trigger.should_trigger ? (trigger.query.startsWith('/') ? 'explicit' : 'require_subject') : 'forbid_subject',
        reason: trigger.rationale || `${trigger.case} trigger for ${skill}`,
        trigger_case: trigger.case,
        subject_skill: skill,
        source: 'trigger'
      });
    }
  }
  return cases;
}

function loadAdversarialCorpus() {
  const file = path.join(root, 'evals', 'routing-adversarial.json');
  if (!fs.existsSync(file)) {
    throw new Error(`adversarial routing corpus not found: ${file}`);
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return data.cases.map((item) => ({ ...item, source: 'adversarial' }));
}

function loadCorpus(name) {
  if (name === 'coexistence') return loadCoexistenceCorpus();
  if (name === 'none') return JSON.parse(fs.readFileSync(path.join(root,'evals','routing-az.json'),'utf8')).cases
    .filter(item => item.expected_mode === 'none').map(item => ({...item,source:'none'}));
  if (name === 'az') return JSON.parse(fs.readFileSync(path.join(root,'evals','routing-az.json'),'utf8')).cases.map(item => ({...item, source:'az'}));
  if (name === 'triggers') return loadTriggerCorpus();
  if (name === 'adversarial') return loadAdversarialCorpus();
  throw new Error(`Unknown corpus "${name}". Use coexistence, triggers, az, none or adversarial.`);
}

async function main() {
  let cases = loadCorpus(corpusName);
  if (caseFilter) {
    const wanted = new Set(caseFilter.split(',').map((s) => s.trim()));
    cases = cases.filter((c) => wanted.has(c.id));
  }
  if (limit > 0) cases = cases.slice(0, limit);

  if (!cases.length || !(repeat > 0 && concurrency > 0 && timeoutMs > 0)) throw Error('Invalid selection or run options');
  if (outputName && !/^[a-z0-9_-]+$/i.test(outputName)) throw Error('Invalid output name');
  const skills = allSkillNames();
  const ids = new Set();
  for (const c of cases) {
    if (!['single','multi','ambiguous-but-primary-defined','none','require_subject','forbid_subject','explicit'].includes(c.expected_mode)) {
      throw Error('Invalid mode ' + c.expected_mode);
    }
    if (!c.id || !c.query || ids.has(c.id)) throw Error('Invalid case ' + c.id);
    ids.add(c.id);
    for (const name of [c.primary,c.subject_skill,...c.must_not_select,...c.supporting].filter(Boolean)) {
      if (!skills.includes(name)) throw Error('Unknown skill ' + name);
    }
  }

  console.log('=== NATIVE SKILL-ROUTING BENCHMARK ===');
  console.log(`Corpus:      ${corpusName} (${cases.length} cases)`);
  console.log(`Condition:   claude / native / ${model}`);
  console.log(`Competing:   ${skills.length} Sultan skills${blockBundled ? ' (bundled competitors blocked)' : ' (plus bundled Claude skills)'}`);
  console.log(`Repetitions: ${repeat}`);
  console.log(`Mode:        ${dryRun ? 'DRY RUN (no model calls)' : 'LIVE'}\n`);

  if (dryRun) {
    for (const c of cases) {
      console.log(`  ${c.id.padEnd(46)} expect=${c.primary || '(none)'} mode=${c.expected_mode}`);
    }
    return;
  }

  const records = [];
  let index = 0;
  let completed = 0;
  const jobs = [];
  for (const testCase of cases) {
    for (let run = 1; run <= repeat; run++) jobs.push({ testCase, run });
  }

  async function worker() {
    while (index < jobs.length) {
      const current = index++;
      const { testCase, run } = jobs[current];

      const observation = await observeRouting({
        query: testCase.query,
        model,
        timeoutMs,
        blockBundledSkills: blockBundled
      });

      const missing = skills.filter(name => !(observation.available_skills || []).includes(name));
      const classification = observation.status === 'ok' && missing.length
        ? {outcome:'UNOBSERVABLE', loaded:observation.skills_invoked || [], detail:'Missing inventory: ' + missing.join(', ')}
        : classifyRouting(testCase, observation);

      records.push({
        case_id: testCase.id,
        run,
        source: testCase.source,
        trigger_case: testCase.trigger_case || null,
        subject_skill: testCase.subject_skill || null,
        query: testCase.query,
        expected_primary: testCase.primary,
        allowed_secondary: testCase.supporting,
        must_not_select: testCase.must_not_select,
        expected_mode: testCase.expected_mode,
        reason: testCase.reason,

        loaded: classification.loaded,
        // Skills the model selected but the runtime refused; recorded so a
        // blocked competitor is visible without counting as a collision.
        denied: observation.skills_denied || [],
        prohibited_loaded: classification.prohibited_loaded || [],
        outcome: classification.outcome,
        detail: classification.detail,

        provider: 'claude',
        skill_delivery: 'native',
        requested_model: model,
        session_model: observation.session_model || null,
        cli_name: observation.cli_name || null,
        cli_version: observation.cli_version || null,
        skills_competing: (observation.available_skills || []).length,
        bundled_skills_blocked: Boolean(observation.bundled_skills_blocked),
        exit_status: observation.status,
        timeout: Boolean(observation.timeout),
        duration_ms: observation.duration_ms,
        started_at: observation.started_at,
        other_tools: observation.other_tools || [],
        final_text_snippet: observation.final_text || '',
        provider_error: observation.error ? String(observation.error).slice(0, 300) : null
      });

      completed++;
      const tag = repeat > 1 ? `${testCase.id} [run ${run}]` : testCase.id;
      console.log(
        `[${completed}/${jobs.length}] ${tag.padEnd(50)} ${classification.outcome.padEnd(16)} ` +
          `loaded=${classification.loaded.length ? classification.loaded.join('+') : '(none)'}`
      );
    }
  }

  const workers = [];
  for (let i = 0; i < Math.max(1, concurrency); i++) workers.push(worker());
  await Promise.all(workers);

  records.sort((a, b) => a.case_id.localeCompare(b.case_id) || a.run - b.run);

  const summary = summarizeRouting(records, {
    provider: 'claude',
    delivery: 'native',
    model,
    cli_version: records[0] ? records[0].cli_version : null,
    corpus: corpusName,
    skills_competing: records[0] ? records[0].skills_competing : null
  });
  summary.repetitions = repeat;
  summary.by_mode = Object.fromEntries([...new Set(records.map(r => r.expected_mode))].map(mode =>
    [mode, summarizeRouting(records.filter(r => r.expected_mode === mode), {model,corpus:corpusName})]));
  if (args.includes('--ci')) {
    if (!summary.observation_gate_met) process.exitCode = 2;
    else if (summary.checks_passed < summary.observable) process.exitCode = 3;
  }

  const dir = resultPathFor({ provider: 'claude', delivery: 'native', kind: 'routing' });
  const base = outputName || (corpusName + (blockBundled ? '-blocked' : '-default'));
  writeRun(dir, `${base}-results.jsonl`, records);
  writeSummary(dir, `${base}-summary.json`, summary);

  // The confusion matrix and collision ranking describe routing failures, not
  // subjective skill quality.
  const matrix = buildConfusionMatrix(records, skills);
  writeSummary(dir, `${base}-confusion-matrix.json`, matrix);
  const collisions = rankCollisionPairs(records);
  writeSummary(dir, `${base}-collision-pairs.json`, collisions);

  console.log('\n=== ROUTING SUMMARY ===');
  console.log(`total=${summary.total} observable=${summary.observable} coverage=${summary.observation_coverage_pct}%`);
  console.log(
    `correct_primary=${summary.correct_primary} correct_multi=${summary.correct_multi} ` +
      `misroutes=${summary.misroutes} collisions=${summary.collisions} missed=${summary.missed_routes} ` +
      `false_triggers=${summary.false_triggers}`
  );
  console.log(
    `unobservable=${summary.unobservable} cli_errors=${summary.cli_errors} timeouts=${summary.timeouts}`
  );
  console.log(
    `primary_accuracy=${summary.primary_routing_accuracy_pct}% ` +
      `(${summary.primary_accuracy_numerator}/${summary.primary_accuracy_denominator})`
  );
  console.log(
    `false_trigger_rate=${summary.false_trigger_rate_pct}% ` +
      `(${summary.false_trigger_numerator}/${summary.false_trigger_denominator})`
  );
  console.log(
    `collision_rate=${summary.collision_rate_pct}% ` +
      `(${summary.collision_numerator}/${summary.collision_denominator})`
  );
  console.log(`observation gate (>=95%): ${summary.observation_gate_met ? 'MET' : 'NOT MET'}`);

  if (collisions.length > 0) {
    console.log('\nTop routing collisions:');
    for (const entry of collisions.slice(0, 12)) console.log(`  ${String(entry.count).padStart(3)}  ${entry.pair}`);
  }

  console.log(`\nSaved: ${dir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
