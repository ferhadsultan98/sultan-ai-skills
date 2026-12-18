'use strict';
const path = require('node:path');

module.exports = function mergeSettings(raw, dir) {
  // Refuse formats we cannot round-trip. A parse failure aborts the staged install.
  const settings = JSON.parse(raw.replace(/^\uFEFF/, '').trim() || '{}');
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw Error('Invalid settings');
  const file = path.join(dir, 'sultan-activation-tracker.js').split(path.sep).join('/');
  if (/["$%!\x60\r\n]/.test(file)) throw Error('Unsupported character in hook path');
  const command = 'node "' + file + '"';
  settings.hooks ??= {};
  const events = settings.hooks.UserPromptSubmit ??= [];
  if (!Array.isArray(events)) throw Error('Invalid UserPromptSubmit settings');
  if (!events.some(e => e.hooks?.some(h => h.command === command))) {
    events.push({hooks: [{type: 'command', command}]});
  }
  const legacy = 'bash "' + file.replace('sultan-activation-tracker.js', 'sultan-statusline.sh') + '"';
  if (!settings.statusLine || settings.statusLine.command === legacy) {
    settings.statusLine = {type: 'command', command: command + ' --status'};
  } else if (settings.statusLine.command !== command + ' --status') {
    console.warn('Existing statusLine preserved. Badge disabled.');
  }
  return JSON.stringify(settings, null, 2) + '\n';
};
