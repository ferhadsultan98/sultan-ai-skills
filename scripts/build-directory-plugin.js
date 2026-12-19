#!/usr/bin/env node
'use strict';

// Builds the Claude plugin directory edition: Markdown, JSON and one PNG only.
// The directory refuses scripts, hooks and restricted frontmatter from
// unverified publishers and caps non-image files at 500 KiB, so this edition
// leaves out script-dependent utilities and executable helpers.

const fs = require('node:fs');
const path = require('node:path');
const {skillNames, copySkill} = require('./runtime-files.js');

const repo = path.resolve(__dirname, '..');
const EXCLUDED_SKILLS = new Set(['sultan-help', 'sultan-stats', 'sultan-research']);
const AGENT_KEYS = new Set(['name', 'description', 'tools', 'disallowedTools', 'model']);
const ALLOWED_EXT = new Set(['.md', '.json', '.png']);
const TEXT_LIMIT = 500 * 1024;
const NAME = 'sultan-engineering';

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

function filterAgent(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!m) throw Error('agent without frontmatter');
  const kept = m[1].split(/\r?\n/).filter(line => {
    const key = (/^([A-Za-z][\w-]*):/.exec(line) || [])[1];
    if (!key) throw Error('unsupported agent frontmatter line: ' + line);
    return AGENT_KEYS.has(key);
  });
  return '---\n' + kept.join('\n') + '\n---\n' + text.slice(m[0].length);
}

function build(out) {
  if (fs.existsSync(out) && fs.readdirSync(out).some(n => n !== '.git')) {
    for (const n of fs.readdirSync(out)) if (n !== '.git') fs.rmSync(path.join(out, n), {recursive: true});
  }
  fs.mkdirSync(path.join(out, '.claude-plugin'), {recursive: true});
  const source = JSON.parse(fs.readFileSync(path.join(repo, '.claude-plugin', 'plugin.json'), 'utf8'));
  const skills = skillNames(repo).filter(n => !EXCLUDED_SKILLS.has(n));

  for (const name of skills) {
    const target = path.join(out, 'skills', name);
    copySkill(repo, name, target);
    for (const sub of ['scripts', 'hooks', 'agents']) fs.rmSync(path.join(target, sub), {recursive: true, force: true});
  }
  const agentDir = path.join(repo, 'sultan-crew', 'agents');
  fs.mkdirSync(path.join(out, 'agents'));
  for (const f of fs.readdirSync(agentDir).filter(f => f.endsWith('.md')).sort()) {
    fs.writeFileSync(path.join(out, 'agents', f), filterAgent(fs.readFileSync(path.join(agentDir, f), 'utf8')));
  }

  fs.copyFileSync(path.join(repo, '.github', 'plugin-icon.png'), path.join(out, '.claude-plugin', 'icon.png'));
  const plugin = {
    name: NAME,
    displayName: 'Sultan Skills',
    version: source.version,
    description: `${skills.length} evidence-based engineering skills for Claude Code: code review, security, frontend design, UI/UX, accessibility, debugging, performance, migrations and incidents. Findings come with file:line evidence instead of hedging.`,
    author: source.author,
    homepage: source.homepage,
    repository: source.repository,
    license: source.license,
    keywords: source.keywords,
    icon: './.claude-plugin/icon.png',
    privacyPolicyUrl: `${source.repository}/blob/main/PRIVACY.md`,
    supportUrl: `${source.repository}/issues`,
    documentationUrl: `${source.repository}#readme`
  };
  fs.writeFileSync(path.join(out, '.claude-plugin', 'plugin.json'), JSON.stringify(plugin, null, 2) + '\n');
  fs.copyFileSync(path.join(repo, 'LICENSE'), path.join(out, 'LICENSE'));
  fs.writeFileSync(path.join(out, 'README.md'), [
    '# Sultan Skills (Claude directory edition)',
    '',
    `Generated from [${source.repository.replace('https://github.com/', '')}](${source.repository}) by \`scripts/build-directory-plugin.js\`. Do not edit this branch by hand.`,
    '',
    `This edition ships ${skills.length} skills and the four Sultan Crew agents as Markdown only. It leaves out executable helpers, hooks, the ${[...EXCLUDED_SKILLS].join(', ')} utilities and the evals. The full set, with the reviewed local installer and evals, is in the main repository.`,
    '',
    '## Skills',
    '',
    ...skills.map(n => `- \`${n}\``),
    ''
  ].join('\n'));
  return check(out);
}

function check(out) {
  const files = walk(out).filter(f => !f.split(path.sep).includes('.git'));
  const problems = [];
  let text = 0;
  for (const f of files) {
    const rel = path.relative(out, f).split(path.sep).join('/');
    const ext = path.extname(f).toLowerCase();
    if (rel === 'LICENSE') { text += fs.statSync(f).size; continue; }
    if (!ALLOWED_EXT.has(ext)) problems.push('disallowed file type: ' + rel);
    if (/(^|\/)(scripts|hooks|bin|node_modules)\//.test(rel)) problems.push('restricted folder: ' + rel);
    if (/(^|\/)(claude|agents)\.md$/i.test(rel) || /(^|\/)claude\.local\.md$/i.test(rel)) problems.push('reserved name: ' + rel);
    if (ext === '.png') continue;
    const body = fs.readFileSync(f, 'utf8');
    text += Buffer.byteLength(body);
    if (body.startsWith('#!')) problems.push('shebang: ' + rel);
    // The directory refuses a new plugin whose text names an image or font file.
    if (ext === '.md' && /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf)\b/i.test(body)) problems.push('names an image or font file: ' + rel);
    if (/^agents\/.+\.md$/.test(rel)) {
      const fm = /^---\n([\s\S]*?)\n---\n/.exec(body)[1];
      for (const line of fm.split('\n')) {
        const key = line.split(':')[0];
        if (!AGENT_KEYS.has(key)) problems.push(`agent key ${key}: ${rel}`);
      }
    }
  }
  if (text > TEXT_LIMIT) problems.push(`non-image files total ${text} bytes, limit ${TEXT_LIMIT}`);
  return {files: files.length, textBytes: text, problems};
}

if (require.main === module) {
  const out = process.argv[2];
  if (!out) { console.error('Usage: build-directory-plugin.js <output-dir>'); process.exit(2); }
  const result = build(path.resolve(out));
  console.log(`${result.files} files, ${result.textBytes} text bytes`);
  for (const p of result.problems) console.error('PROBLEM ' + p);
  process.exit(result.problems.length ? 1 : 0);
}

module.exports = {build, check, EXCLUDED_SKILLS, NAME};
