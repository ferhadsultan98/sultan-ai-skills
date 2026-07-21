#!/usr/bin/env node

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
let failures = 0;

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
if (validation.status === 0) pass('structure and eval validation', '20 skills');
else fail('structure and eval validation', validation.stderr || validation.stdout);

const help = runNode('sultan-help/scripts/list-skills.js', ['--root', root, '--json']);
try {
  const catalog = JSON.parse(help.stdout);
  if (help.status !== 0) throw new Error(help.stderr || 'non-zero exit');
  if (catalog.skills.length !== 20 || catalog.invalid.length !== 0) {
    throw new Error(`expected 20 valid skills, got ${catalog.skills.length} valid and ${catalog.invalid.length} invalid`);
  }
  pass('sultan-help discovery', '20 valid skills');
} catch (error) {
  fail('sultan-help discovery', error.message);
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

console.log('All Sultan Skills tests passed.');
