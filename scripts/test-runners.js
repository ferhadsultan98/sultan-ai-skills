#!/usr/bin/env node

/**
 * Provider adapter tests.
 *
 * These verify the abstraction itself — executable resolution, prompt
 * composition per delivery condition, result normalization and failure
 * reporting. They make no model calls, so they run offline and deterministically.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const runners = require('./runners');
const { resolveExecutable, lookupOnPath } = require('./runners/resolve-executable');

const cases = [];
function runTest(name, fn) { cases.push({name, fn}); }

console.log('=== PROVIDER ADAPTER TESTS ===\n');

// --- Executable resolution -------------------------------------------------

runTest('1. Resolution fails clearly when nothing resolves', () => {
  assert.throws(
    () => resolveExecutable({ command: 'sultan-nonexistent-cli', envVar: 'SULTAN_NOPE_BIN' }),
    (err) => {
      assert.ok(/Could not resolve/.test(err.message), 'error must state resolution failed');
      assert.ok(/SULTAN_NOPE_BIN/.test(err.message), 'error must name the env var tried');
      assert.ok(/PATH lookup/.test(err.message), 'error must name the PATH lookup tried');
      return true;
    }
  );
});

runTest('2. Explicit path takes precedence over env and PATH', () => {
  const explicit = path.join(__dirname, 'test-runners.js');
  process.env.SULTAN_TEST_BIN = path.join(__dirname, 'runners', 'index.js');
  const resolved = resolveExecutable({
    command: 'node',
    envVar: 'SULTAN_TEST_BIN',
    explicit
  });
  delete process.env.SULTAN_TEST_BIN;
  assert.strictEqual(resolved.source, 'explicit');
  assert.strictEqual(resolved.path, explicit);
});

runTest('3. Env var takes precedence over PATH', () => {
  const target = path.join(__dirname, 'runners', 'index.js');
  process.env.SULTAN_TEST_BIN = target;
  const resolved = resolveExecutable({ command: 'node', envVar: 'SULTAN_TEST_BIN' });
  delete process.env.SULTAN_TEST_BIN;
  assert.strictEqual(resolved.source, 'env');
  assert.strictEqual(resolved.path, target);
});

runTest('4. PATH lookup finds a real executable', () => {
  const found = lookupOnPath('node');
  assert.ok(found, 'node must be discoverable on PATH');
  assert.ok(fs.existsSync(found));
});

runTest('5. No runner embeds a developer-machine absolute path', () => {
  const runnerDir = path.join(__dirname, 'runners');
  for (const file of fs.readdirSync(runnerDir)) {
    if (!file.endsWith('.js')) continue;
    const source = fs.readFileSync(path.join(runnerDir, file), 'utf8');
    assert.ok(
      !/[A-Za-z]:\\\\Users\\\\|[A-Za-z]:\\Users\\/.test(source),
      `${file} must not contain an absolute Windows user path`
    );
    assert.ok(!/\/home\/[a-z]+\//.test(source), `${file} must not contain an absolute home path`);
  }
});

// --- Prompt composition per delivery condition -----------------------------

const SKILL = 'sultan-security';
const TASK = 'Audit this handler for injection.';
const skillBody = fs.readFileSync(path.join(runners.repoRoot, SKILL, 'SKILL.md'), 'utf8');

runTest('6. native delivery names the skill and does NOT paste SKILL.md', () => {
  const prompt = runners.composePrompt({
    skillName: SKILL,
    taskPrompt: TASK,
    skillDelivery: 'native'
  });
  assert.ok(prompt.startsWith(`/${SKILL}`), 'native prompt must invoke the skill by name');
  assert.ok(prompt.includes(TASK));
  assert.ok(
    !prompt.includes('# Output Contract'),
    'native delivery must not inline SKILL.md, otherwise it is prompt injection'
  );
  assert.ok(prompt.length < skillBody.length, 'native prompt must be far shorter than SKILL.md');
});

runTest('7. prompt_injected delivery pastes SKILL.md', () => {
  const prompt = runners.composePrompt({
    skillName: SKILL,
    taskPrompt: TASK,
    skillDelivery: 'prompt_injected'
  });
  assert.ok(prompt.includes('# Output Contract'), 'injected prompt must carry the skill body');
  assert.ok(prompt.includes(TASK));
});

runTest('8. prompt_injected delivery appends a reference when given', () => {
  const prompt = runners.composePrompt({
    skillName: SKILL,
    taskPrompt: TASK,
    skillDelivery: 'prompt_injected',
    referenceFile: 'server-api.md'
  });
  assert.ok(prompt.includes('Progressive Domain Reference: server-api.md'));
});

runTest('9. none delivery supplies the task alone', () => {
  const prompt = runners.composePrompt({
    skillName: SKILL,
    taskPrompt: TASK,
    skillDelivery: 'none'
  });
  assert.strictEqual(prompt, TASK, 'the control arm must carry no skill context at all');
});

runTest('10. Unknown delivery is rejected', () => {
  assert.throws(
    () => runners.composePrompt({ skillName: SKILL, taskPrompt: TASK, skillDelivery: 'magic' }),
    /Unknown skill delivery/
  );
});

// --- Provider registry -----------------------------------------------------

runTest('11. Unknown provider is rejected by name', () => {
  assert.throws(() => runners.getProvider('openai'), /Unknown provider/);
});

runTest('12. agy declares that it cannot do native skill loading', () => {
  const agy = runners.getProvider('agy');
  assert.ok(!agy.supportedDeliveries.includes('native'), 'agy has no native skill mechanism');
  // The control arm needs no provider feature, so agy must still support it,
  // otherwise the skill-loading proof has nothing to compare against.
  assert.ok(agy.supportedDeliveries.includes('none'), 'agy must support the control arm');
  assert.ok(agy.supportedDeliveries.includes('prompt_injected'));
});

runTest('13. claude declares all three delivery conditions', () => {
  const claude = runners.getProvider('claude');
  assert.deepStrictEqual(claude.supportedDeliveries, ['native', 'prompt_injected', 'none']);
});

runTest('14. agy rejects a native request rather than silently downgrading', async () => {
  const agy = runners.getProvider('agy');
  const result = await agy.run({ prompt: 'x', skillDelivery: 'native' });
  assert.strictEqual(result.status, 'unsupported_delivery');
  assert.strictEqual(result.stdout, '');
});

// --- Result normalization --------------------------------------------------

runTest('15. Grader input is provider-independent', () => {
  const shape = runners.toGraderInput({
    provider: 'claude',
    stdout: 'finding text',
    stderr: '',
    exit_code: 0,
    duration_ms: 1234,
    status: 'ok'
  });
  assert.deepStrictEqual(Object.keys(shape).sort(), ['durationMs', 'error', 'exitCode', 'output', 'timeout']);
  assert.strictEqual(shape.timeout, false);
  assert.strictEqual(shape.exitCode, 0);
  assert.strictEqual(shape.output, 'finding text');
});

runTest('16. A failed provider run never presents as a clean exit to the grader', () => {
  const shape = runners.toGraderInput({
    provider: 'claude',
    stdout: '',
    stderr: 'OAuth session expired',
    exit_code: 0,
    duration_ms: 300,
    status: 'cli_error'
  });
  assert.notStrictEqual(shape.exitCode, 0, 'a CLI error must not be graded as a model answer');
});

(async () => {
  let passed = 0;
  for (const {name,fn} of cases) {
    try {
      await fn();
      passed++;
      console.log('[PASS]', name);
    } catch (err) { console.error('[FAIL]', name, err); }
  }
  console.log('PROVIDER ADAPTER TEST SUMMARY:', passed + '/' + cases.length);
  if (passed !== cases.length) process.exitCode = 1;
})();
