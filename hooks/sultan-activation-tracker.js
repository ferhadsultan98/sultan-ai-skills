#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

function main(input) {
  const root = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const skills = path.join(root, 'skills');
  const valid = name => /^sultan-[a-z0-9-]+$/.test(name) &&
    fs.existsSync(path.join(skills, name, 'SKILL.md'));
  const session = typeof input.session_id === 'string' && input.session_id;
  const flag = session && path.join(root, '.sultan-' + crypto.createHash('sha256').update(session).digest('hex'));
  if (process.argv.includes('--status')) {
    if (flag && Date.now() - fs.statSync(flag).mtimeMs < 3600000) {
      const value = fs.readFileSync(flag, 'utf8');
      if (valid(value)) process.stdout.write('[Sultan requested: ' + value + ']');
    }
    return;
  }
  const match = /^\/(sultan-[a-z0-9-]+)(?:\s|$)/.exec(String(input.prompt || input.user_prompt || '').trim());
  if (!match || !valid(match[1])) {
    if (flag) fs.rmSync(flag, {force: true});
    return;
  }
  if (flag) {
    const tmp = flag + '.' + crypto.randomUUID();
    fs.writeFileSync(tmp, match[1], {mode: 0o600, flag: 'wx'});
    try { fs.renameSync(tmp, flag); } finally { fs.rmSync(tmp, {force: true}); }
  }
  console.log(JSON.stringify({hookSpecificOutput: {
    hookEventName: 'UserPromptSubmit', additionalContext: 'Requested command: /' + match[1]
  }}));
}

try { main(JSON.parse(fs.readFileSync(0, 'utf8'))); } catch { /* cosmetic only */ }
