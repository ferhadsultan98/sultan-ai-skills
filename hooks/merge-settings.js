#!/usr/bin/env node
// Merges the Sultan UserPromptSubmit hook + statusLine command into an
// existing settings.json without clobbering unrelated config. Idempotent —
// safe to re-run on every install/update. Never throws on malformed input;
// exits non-zero so the shell wrapper can print a manual-wiring fallback.

const fs = require('fs');

function readSettings(settingsPath) {
  if (!fs.existsSync(settingsPath)) return {};
  const raw = fs.readFileSync(settingsPath, 'utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    // Strip // and /* */ comments (JSONC tolerance) as a best-effort fallback.
    const stripped = raw
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    return JSON.parse(stripped);
  }
}

function ensureHookEntry(settings, hooksDest) {
  settings.hooks = settings.hooks || {};
  settings.hooks.UserPromptSubmit = settings.hooks.UserPromptSubmit || [];

  const command = `node "${hooksDest}/sultan-activation-tracker.js"`;
  const alreadyPresent = settings.hooks.UserPromptSubmit.some((entry) =>
    (entry.hooks || []).some((h) => h.command && h.command.includes('sultan-activation-tracker.js'))
  );
  if (!alreadyPresent) {
    settings.hooks.UserPromptSubmit.push({
      hooks: [{ type: 'command', command }],
    });
  }
  return settings;
}

function ensureStatusLine(settings, hooksDest) {
  const command = `bash "${hooksDest}/sultan-statusline.sh"`;
  if (!settings.statusLine) {
    settings.statusLine = { type: 'command', command };
  } else if (settings.statusLine.command && !settings.statusLine.command.includes('sultan-statusline.sh')) {
    // A statusline already exists for something else — don't clobber it.
    // Report this so the installer can tell the user to combine manually.
    return { settings, conflict: true };
  }
  return { settings, conflict: false };
}

function main() {
  const [, , settingsPath, hooksDest] = process.argv;
  if (!settingsPath || !hooksDest) {
    console.error('usage: merge-settings.js <settings.json path> <hooks dest dir>');
    process.exit(1);
  }

  let settings;
  try {
    settings = readSettings(settingsPath);
  } catch (e) {
    console.error(`Could not parse existing settings.json (${e.message}) — not modifying it.`);
    process.exit(1);
  }

  settings = ensureHookEntry(settings, hooksDest);
  const { settings: withStatusLine, conflict } = ensureStatusLine(settings, hooksDest);
  settings = withStatusLine;

  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');

  if (conflict) {
    console.log('Hook installed. statusLine already set to something else — add sultan-statusline.sh to it manually if you want the badge.');
  } else {
    console.log('Hook + statusline wired into settings.json.');
  }
}

main();
