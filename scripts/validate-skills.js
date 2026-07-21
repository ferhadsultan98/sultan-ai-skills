#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const errors = [];
const warnings = [];

function problem(skill, message) {
  errors.push(`${skill}: ${message}`);
}

function frontmatter(text) {
  const match = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n/);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const item = line.match(/^([a-z][a-z0-9-]*):\s*(.*)$/);
    if (item) fields[item[1]] = item[2].trim();
  }
  return { raw: match[1], fields, body: text.slice(match[0].length) };
}

function yamlQuotedValue(text, key) {
  const match = text.match(new RegExp(`^\\s*${key}:\\s*"([^"]*)"\\s*$`, 'm'));
  return match ? match[1] : null;
}

function validateEval(skill, evalFile) {
  if (!fs.existsSync(evalFile)) return problem(skill, 'missing evals/evals.json');
  let data;
  try {
    data = JSON.parse(fs.readFileSync(evalFile, 'utf8'));
  } catch (error) {
    return problem(skill, `invalid eval JSON: ${error.message}`);
  }
  if (data.skill_name !== skill) problem(skill, 'eval skill_name does not match directory');
  if (!Array.isArray(data.evals) || data.evals.length < 2) {
    problem(skill, 'evals must contain at least two output-quality cases');
  } else {
    const ids = new Set();
    for (const item of data.evals) {
      if (!item.id || ids.has(item.id)) problem(skill, 'eval IDs must be present and unique');
      ids.add(item.id);
      if (!item.prompt || !item.expected_output) problem(skill, `eval ${item.id || '?'} lacks prompt/expected_output`);
      if (!Array.isArray(item.assertions) || item.assertions.length < 3) {
        problem(skill, `eval ${item.id || '?'} needs at least three assertions`);
      }
    }
  }
  if (!Array.isArray(data.trigger_evals) || data.trigger_evals.length < 4) {
    problem(skill, 'trigger_evals must contain at least four near-match cases');
  } else {
    const positives = data.trigger_evals.filter((item) => item.should_trigger === true).length;
    const negatives = data.trigger_evals.filter((item) => item.should_trigger === false).length;
    if (positives < 2 || negatives < 2) problem(skill, 'trigger_evals need at least two positive and two negative cases');
    for (const item of data.trigger_evals) {
      if (typeof item.query !== 'string' || typeof item.should_trigger !== 'boolean') {
        problem(skill, 'trigger eval entries need query:string and should_trigger:boolean');
      }
    }
  }
}

if (!fs.existsSync(root)) {
  console.error(`Root does not exist: ${root}`);
  process.exit(2);
}

const skillDirs = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('sultan-'))
  .map((entry) => entry.name)
  .sort();

if (skillDirs.length === 0) errors.push('No sultan-* skill directories found');

for (const skill of skillDirs) {
  const dir = path.join(root, skill);
  const skillFile = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) {
    problem(skill, 'missing SKILL.md');
    continue;
  }
  const text = fs.readFileSync(skillFile, 'utf8');
  const parsed = frontmatter(text);
  if (!parsed) {
    problem(skill, 'invalid or missing YAML frontmatter');
    continue;
  }
  const keys = Object.keys(parsed.fields).sort();
  if (keys.join(',') !== 'description,name') problem(skill, 'frontmatter must contain only name and description');
  if (parsed.fields.name !== skill) problem(skill, 'frontmatter name must match directory');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skill) || skill.length > 64) problem(skill, 'invalid skill name');
  const description = parsed.fields.description || '';
  if (description.length === 0 || description.length > 1024) problem(skill, `description length is ${description.length}, expected 1..1024`);
  const lineCount = text.split(/\r?\n/).length;
  if (lineCount > 500) problem(skill, `SKILL.md is ${lineCount} lines; maximum is 500`);

  const metadataFile = path.join(dir, 'agents', 'openai.yaml');
  if (!fs.existsSync(metadataFile)) {
    problem(skill, 'missing agents/openai.yaml');
  } else {
    const metadata = fs.readFileSync(metadataFile, 'utf8');
    const display = yamlQuotedValue(metadata, 'display_name');
    const short = yamlQuotedValue(metadata, 'short_description');
    const prompt = yamlQuotedValue(metadata, 'default_prompt');
    if (!display) problem(skill, 'openai.yaml display_name must be a quoted string');
    if (!short || short.length < 25 || short.length > 64) problem(skill, 'short_description must be a quoted 25..64 character string');
    if (!prompt || !prompt.includes(`$${skill}`)) problem(skill, `default_prompt must mention $${skill}`);
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === 'SKILL.md' || !entry.name.endsWith('.md')) continue;
    if (!text.includes(entry.name)) warnings.push(`${skill}: support file is not named in SKILL.md: ${entry.name}`);
  }
  validateEval(skill, path.join(dir, 'evals', 'evals.json'));
}

for (const warning of warnings) console.log(`[WARN] ${warning}`);
if (errors.length > 0) {
  for (const error of errors) console.error(`[FAIL] ${error}`);
  console.error(`Validation failed: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}

for (const skill of skillDirs) console.log(`[PASS] ${skill}`);
console.log(`Validated ${skillDirs.length} skills with ${warnings.length} warning(s).`);
