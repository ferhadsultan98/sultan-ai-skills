'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {skillNames, copySkill} = require('../runtime-files');
const repo = path.resolve(__dirname, '../..');
const owned = new Set();

function cleanupConfigDir(dir) {
  if (!owned.has(dir)) return;
  fs.rmSync(dir, {recursive: true, force: true, maxRetries: 3});
  owned.delete(dir);
}

process.once('exit', () => {
  for (const dir of owned) {
    try { cleanupConfigDir(dir); }
    catch { console.error('Could not remove isolated evaluation directory', dir); }
  }
});

function prepareConfigDir({dir, delivery = 'native'} = {}) {
  const parent = path.resolve(dir || process.env.SULTAN_EVAL_CONFIG_DIR || os.tmpdir());
  // Resolve existing ancestors before creating a user-specified parent.
  let existing = parent;
  while (!fs.existsSync(existing)) {
    const next = path.dirname(existing);
    if (next === existing) throw Error('Invalid evaluation root');
    existing = next;
  }
  const real = path.resolve(fs.realpathSync(existing), path.relative(existing, parent));
  for (const p of [path.join(os.homedir(), '.claude'), process.env.CLAUDE_CONFIG_DIR,
    process.env.SULTAN_REAL_CLAUDE_CONFIG].filter(Boolean)) {
    const relative = path.relative(fs.existsSync(p) ? fs.realpathSync(p) : path.resolve(p), real);
    if (!relative || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) {
      throw Error('Evaluation parent must be outside the Claude profile');
    }
  }
  fs.mkdirSync(real, {recursive:true,mode:0o700});
  const configDir = fs.mkdtempSync(path.join(real, 'sultan-eval-'));
  owned.add(configDir);
  try {
    fs.writeFileSync(path.join(configDir, 'settings.json'), '{}\n', {mode: 0o600});
    fs.writeFileSync(path.join(configDir, 'CLAUDE.md'), 'Follow the requested task and any selected skill contract.\n');
    fs.mkdirSync(path.join(configDir, 'cwd'));
    const skills = delivery === 'native' ? skillNames(repo) : [];
    for (const name of skills) copySkill(repo, name, path.join(configDir, 'skills', name));
    return {configDir, skillsInstalled: skills.length, skills, credentialsCopied: false};
  } catch (err) {
    cleanupConfigDir(configDir);
    throw err;
  }
}

function envFor(configDir) {
  if (!owned.has(configDir)) throw Error('Unknown evaluation directory');
  const env = {CLAUDE_CONFIG_DIR: configDir};
  for (const key of ['PATH','HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','TMPDIR',
    'SystemRoot','ComSpec','PATHEXT','LANG','TERM','SHELL','CLAUDE_CODE_GIT_BASH_PATH']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  if (process.env.SULTAN_EVAL_API_KEY) env.ANTHROPIC_API_KEY = process.env.SULTAN_EVAL_API_KEY;
  if (process.env.SULTAN_EVAL_OAUTH_TOKEN) env.CLAUDE_CODE_OAUTH_TOKEN = process.env.SULTAN_EVAL_OAUTH_TOKEN;
  return env;
}

module.exports = {prepareConfigDir, prepareWorkingDir: dir => path.join(dir, 'cwd'), envFor, cleanupConfigDir};
