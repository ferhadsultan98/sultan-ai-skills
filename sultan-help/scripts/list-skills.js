#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');

function args(argv) {
  const rootIndex = argv.indexOf('--root');
  return {
    root: rootIndex >= 0 ? argv[rootIndex + 1] : null,
    json: argv.includes('--json'),
  };
}

function skillMetadata(skillFile) {
  const text = fs.readFileSync(skillFile, 'utf8');
  const match = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error('missing YAML frontmatter');
  const lines = match[1].split(/\r?\n/);
  function field(key) {
    const keys = lines.filter(line => line.startsWith(key + ':'));
    if (keys.length !== 1) throw Error('expected one ' + key);
    const line = keys[0];
    let value = line.slice(key.length + 1).trim();
    if (/^[>|][-+]?$/.test(value)) {
      const block = [];
      for (const next of lines.slice(lines.indexOf(line) + 1)) {
        if (next && !/^ +/.test(next)) break;
        block.push(next.trim());
      }
      value = block.join(value[0] === '>' ? ' ' : '\n').trim();
    } else if (value.startsWith('"')) value = JSON.parse(value);
    else if (/^'.*'$/.test(value)) value = value.slice(1,-1).replace(/''/g,"'");
    else if (/^[|>!&*'[{]/.test(value)) throw Error('unsupported YAML ' + key);
    if (typeof value !== 'string' || !value.trim()) throw Error('invalid ' + key);
    return value;
  }
  const name = field('name');
  const description = field('description');
  if (!name || !description) throw new Error('missing name or description');
  return { name, description };
}

function discoverRoot(explicitRoot) {
  if (explicitRoot) return path.resolve(explicitRoot);
  const candidates = [
    path.resolve(__dirname, '..', '..'),
    path.join(os.homedir(), '.claude', 'skills'),
    process.env.CODEX_HOME ? path.join(process.env.CODEX_HOME, 'skills') : null,
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function main() {
  const options = args(process.argv.slice(2));
  const root = discoverRoot(options.root);
  if (!root || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`sultan-help: skills root not found: ${root || '<none>'}`);
    process.exit(2);
  }

  const skills = [];
  const invalid = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('sultan-')) continue;
    const skillFile = path.join(root, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      invalid.push({ directory: entry.name, error: 'missing SKILL.md' });
      continue;
    }
    try {
      const metadata = skillMetadata(skillFile);
      if (metadata.name !== entry.name) throw new Error('name does not match directory');
      skills.push(metadata);
    } catch (error) {
      invalid.push({ directory: entry.name, error: error.message });
    }
  }
  skills.sort((a, b) => a.name.localeCompare(b.name));

  if (options.json) {
    console.log(JSON.stringify({ root, skills, invalid }, null, 2));
    return;
  }
  if (skills.length === 0) {
    console.error(`sultan-help: no valid Sultan skills found under ${root}`);
    process.exit(2);
  }

  console.log(`Sultan Skills discovered under ${root}:`);
  console.log('');
  console.log('| Command | Purpose |');
  console.log('|---|---|');
  for (const skill of skills) {
    const purpose = skill.description
      .replace(/\|/g, '\\|')
      .replace(/; or invokes[\s\S]*$/i, '.')
      .replace(/\s+/g, ' ');
    console.log(`| \`/${skill.name}\` | ${purpose} |`);
  }
  if (invalid.length > 0) {
    console.log('');
    console.log(`Warning: ${invalid.length} invalid skill folder(s) omitted.`);
    for (const item of invalid) {
      console.log(`- ${item.directory}: ${item.error}`);
    }
  }
}

main();
