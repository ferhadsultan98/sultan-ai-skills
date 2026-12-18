#!/usr/bin/env node

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
let failures = 0;
const skillNames = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('sultan-'))
  .map((entry) => entry.name)
  .sort();
const expectedSkillCount = skillNames.length;

function pass(name, detail = '') {
  console.log(`[PASS] ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail) {
  failures += 1;
  console.error(`[FAIL] ${name} — ${detail}`);
}

function runNode(script, args = []) {
  return spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

const validation = runNode('scripts/validate-skills.js', [root]);
if (validation.status === 0) pass('structure and eval validation', `${expectedSkillCount} skills`);
else fail('structure and eval validation', validation.stderr || validation.stdout);

const audit = runNode('scripts/audit-skills.js', [root, '--json']);
try {
  const result = JSON.parse(audit.stdout);
  if (audit.status !== 0) throw new Error(audit.stderr || 'non-zero exit');
  if (result.errors.length !== 0 || result.review_items.length !== 0) {
    throw new Error(`expected a clean audit, got ${result.errors.length} error(s) and ${result.review_items.length} review item(s)`);
  }
  if (result.skills_audited !== expectedSkillCount) throw new Error(`expected ${expectedSkillCount} audited skills, got ${result.skills_audited}`);
  pass('skill security audit', `${expectedSkillCount} clean skill bundles`);
} catch (error) {
  fail('skill security audit', error.message);
}

try {
  const routingFile = path.join(root, 'evals', 'routing-cases.json');
  const routing = JSON.parse(fs.readFileSync(routingFile, 'utf8'));
  const known = new Set(skillNames);
  if (routing.schema_version !== 1 || !Array.isArray(routing.cases) || routing.cases.length < skillNames.length) {
    throw new Error('routing corpus must be schema v1 with at least one case per skill');
  }
  const ids = new Set();
  const covered = new Set();
  for (const item of routing.cases) {
    if (!item.id || ids.has(item.id)) throw new Error(`missing or duplicate routing ID: ${item.id || '<none>'}`);
    ids.add(item.id);
    if (!known.has(item.primary)) throw new Error(`${item.id}: unknown primary ${item.primary}`);
    covered.add(item.primary);
    if (typeof item.query !== 'string' || item.query.length < 20) throw new Error(`${item.id}: query is too vague`);
    if (typeof item.reason !== 'string' || item.reason.length < 30) throw new Error(`${item.id}: reason is too vague`);
    for (const field of ['supporting', 'must_not_select']) {
      if (!Array.isArray(item[field])) throw new Error(`${item.id}: ${field} must be an array`);
      for (const skill of item[field]) {
        if (!known.has(skill)) throw new Error(`${item.id}: unknown ${field} skill ${skill}`);
        if (skill === item.primary) throw new Error(`${item.id}: primary cannot also appear in ${field}`);
      }
    }
    if (item.supporting.some((skill) => item.must_not_select.includes(skill))) {
      throw new Error(`${item.id}: a skill cannot be both supporting and excluded`);
    }
  }
  const missing = skillNames.filter((skill) => !covered.has(skill));
  if (missing.length > 0) throw new Error(`routing corpus misses primary coverage for: ${missing.join(', ')}`);
  pass('routing coexistence corpus', `${routing.cases.length} case definitions validated with primary coverage for all ${skillNames.length} skills`);
} catch (error) {
  fail('routing coexistence corpus', error.message);
}

const help = runNode('sultan-help/scripts/list-skills.js', ['--root', root, '--json']);
try {
  const catalog = JSON.parse(help.stdout);
  if (help.status !== 0) throw new Error(help.stderr || 'non-zero exit');
  if (catalog.skills.length !== expectedSkillCount || catalog.invalid.length !== 0) {
    throw new Error(`expected ${expectedSkillCount} valid skills, got ${catalog.skills.length} valid and ${catalog.invalid.length} invalid`);
  }
  pass('sultan-help discovery', `${expectedSkillCount} valid skills`);
} catch (error) {
  fail('sultan-help discovery', error.message);
}

const helpFixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sultan-help-'));
try {
  const validDir = path.join(helpFixtureRoot, 'sultan-valid');
  const invalidDir = path.join(helpFixtureRoot, 'sultan-invalid');
  const missingDir = path.join(helpFixtureRoot, 'sultan-missing');
  const unrelatedDir = path.join(helpFixtureRoot, 'notes');
  fs.mkdirSync(validDir);
  fs.mkdirSync(invalidDir);
  fs.mkdirSync(missingDir);
  fs.mkdirSync(unrelatedDir);
  fs.writeFileSync(path.join(validDir, 'SKILL.md'), '---\nname: sultan-valid\ndescription: Valid discovery fixture.\n---\n', 'utf8');
  fs.writeFileSync(path.join(invalidDir, 'SKILL.md'), '# missing frontmatter\n', 'utf8');
  fs.writeFileSync(path.join(unrelatedDir, 'SKILL.md'), '---\nname: unrelated\ndescription: Ignore this.\n---\n', 'utf8');
  const fixture = runNode('sultan-help/scripts/list-skills.js', ['--root', helpFixtureRoot, '--json']);
  const catalog = JSON.parse(fixture.stdout);
  if (fixture.status !== 0) throw new Error(fixture.stderr || 'non-zero exit');
  if (catalog.skills.length !== 1 || catalog.skills[0].name !== 'sultan-valid') {
    throw new Error(`expected only sultan-valid, got ${catalog.skills.map((item) => item.name).join(', ')}`);
  }
  const invalidNames = catalog.invalid.map((item) => item.directory).sort();
  if (invalidNames.join(',') !== 'sultan-invalid,sultan-missing') {
    throw new Error(`malformed or missing-file Sultan folders were not isolated: ${invalidNames.join(',')}`);
  }
  pass('sultan-help invalid-folder fixture', 'valid, malformed, missing-file, and unrelated folders separated');
} catch (error) {
  fail('sultan-help invalid-folder fixture', error.message);
} finally {
  fs.rmSync(helpFixtureRoot, { recursive: true, force: true });
}

const transcript = path.join(root, 'sultan-stats', 'evals', 'files', 'sample-transcript.jsonl');
const stats = runNode('sultan-stats/hooks/sultan-stats.js', ['--file', transcript, '--json']);
try {
  const result = JSON.parse(stats.stdout);
  if (stats.status !== 0) throw new Error(stats.stderr || 'non-zero exit');
  const expected = {
    assistant_usage_records: 2,
    input_tokens: 150,
    output_tokens: 50,
    cache_creation_input_tokens: 30,
    cache_read_input_tokens: 20,
    malformed_nonempty_lines: 1,
    total_input_tokens_recorded: 200,
  };
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) throw new Error(`${key}: expected ${value}, got ${result[key]}`);
  }
  pass('sultan-stats fixture', 'recorded usage totals match');
} catch (error) {
  fail('sultan-stats fixture', error.message);
}

const invalidTranscript = path.join(root, 'sultan-stats', 'evals', 'files', 'invalid-usage-transcript.jsonl');
const invalidStats = runNode('sultan-stats/hooks/sultan-stats.js', ['--file', invalidTranscript, '--json']);
try {
  const result = JSON.parse(invalidStats.stdout);
  if (invalidStats.status !== 0) throw new Error(invalidStats.stderr || 'non-zero exit');
  const expected = {
    assistant_usage_records: 2,
    input_tokens: 100,
    output_tokens: 20,
    cache_creation_input_tokens: 10,
    cache_read_input_tokens: 5,
    invalid_usage_values: 4,
    total_input_tokens_recorded: 115,
  };
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) throw new Error(`${key}: expected ${value}, got ${result[key]}`);
  }
  pass('sultan-stats invalid-value fixture', 'invalid counts excluded and reported');
} catch (error) {
  fail('sultan-stats invalid-value fixture', error.message);
}

if (process.platform === 'win32') {
  const psCommand = `$null = [scriptblock]::Create((Get-Content -Raw -Encoding UTF8 '${path.join(root, 'install.ps1').replace(/'/g, "''")}'))`;
  const ps = spawnSync('powershell.exe', ['-NoProfile', '-Command', psCommand], { encoding: 'utf8' });
  if (ps.status === 0) pass('install.ps1 syntax');
  else fail('install.ps1 syntax', ps.stderr || ps.stdout);

  const gitBashCandidates = [
    'C:\\Program Files\\Git\\bin\\bash.exe',
    'C:\\Program Files\\Git\\usr\\bin\\bash.exe',
  ];
  const gitBash = gitBashCandidates.find((candidate) => fs.existsSync(candidate));
  if (gitBash) {
    const shell = spawnSync(gitBash, ['-n', path.join(root, 'install.sh')], { encoding: 'utf8' });
    if (shell.status === 0) pass('install.sh syntax');
    else fail('install.sh syntax', shell.stderr || shell.stdout);
  } else {
    console.log('[SKIP] install.sh syntax — Git Bash unavailable');
  }
} else {
  const shell = spawnSync('bash', ['-n', path.join(root, 'install.sh')], { encoding: 'utf8' });
  if (shell.status === 0) pass('install.sh syntax');
  else fail('install.sh syntax', shell.stderr || shell.stdout);
}

if (failures > 0) {
  console.error(`Test suite failed: ${failures} failure(s).`);
  process.exit(1);
}

console.log('All currently defined Sultan Skills tests passed.');
