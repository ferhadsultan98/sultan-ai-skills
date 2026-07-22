#!/usr/bin/env node
// UserPromptSubmit hook. Reads the submitted prompt from stdin JSON, detects
// which sultan-* skill/command it targets, and writes that name to a flag
// file so the statusline script can show "Sultan: <skill> active" this turn.
// Silent-fails on any error — must never block prompt submission.

const fs = require('fs');
const path = require('path');
const os = require('os');

const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const FLAG_PATH = path.join(CONFIG_DIR, '.sultan-active');

const KNOWN_SKILLS = [
  'sultan-code-review', 'sultan-unit-test', 'sultan-debug', 'sultan-ui-ux',
  'sultan-frontend', 'sultan-refactor', 'sultan-git-commit', 'sultan-performance',
  'sultan-api-design', 'sultan-db-migration', 'sultan-security', 'sultan-docs',
  'sultan-a11y', 'sultan-stats', 'sultan-crew', 'sultan-help',
  'sultan-architecture', 'sultan-data-pipeline', 'sultan-incident', 'sultan-observability',
];

function safeWriteFlag(content) {
  try {
    const tmp = FLAG_PATH + '.tmp-' + process.pid;
    fs.writeFileSync(tmp, content, { mode: 0o600 });
    fs.renameSync(tmp, FLAG_PATH);
  } catch (e) {
    // silent — never block the prompt
  }
}

function safeClearFlag() {
  try {
    if (fs.existsSync(FLAG_PATH)) fs.unlinkSync(FLAG_PATH);
  } catch (e) {
    // silent
  }
}

function main() {
  let prompt = '';
  try {
    const stdinData = fs.readFileSync(0, 'utf8');
    const input = JSON.parse(stdinData);
    prompt = input.prompt || input.user_prompt || '';
  } catch (e) {
    process.exit(0);
  }

  const trimmed = prompt.trim();
  const match = KNOWN_SKILLS.find(
    (name) => trimmed === '/' + name || trimmed.startsWith('/' + name + ' ')
  );

  if (match) {
    safeWriteFlag(match);
    const output = {
      hookSpecificOutput: {
        hookEventName: 'UserPromptSubmit',
        additionalContext: `Sultan Skills: ${match} activated for this turn.`,
      },
    };
    console.log(JSON.stringify(output));
  } else {
    safeClearFlag();
  }

  process.exit(0);
}

main();
