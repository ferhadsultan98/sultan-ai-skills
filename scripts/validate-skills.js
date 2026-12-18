#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const errors = [];
const warnings = [];
const seenEvalPrompts = new Map();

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
  if (data.schema_version !== 2) problem(skill, 'eval schema_version must be 2');
  if (data.skill_name !== skill) problem(skill, 'eval skill_name does not match directory');
  if (!Array.isArray(data.evals) || data.evals.length < 3) {
    problem(skill, 'evals must contain at least three output-quality cases');
  } else {
    const ids = new Set();
    for (const item of data.evals) {
      if (!item.id || ids.has(item.id)) problem(skill, 'eval IDs must be present and unique');
      ids.add(item.id);
      if (item.ground_truth?.file) {
        const {file,line,symbol} = item.ground_truth;
        const target = path.resolve(root, file);
        if (!file.startsWith('evals/files/') || path.relative(root,target).startsWith('..') || !fs.existsSync(target)) {
          problem(skill, 'missing fixture for ' + item.id);
        } else {
          const source = fs.readFileSync(target,'utf8').split(/\r?\n/)[line - 1];
          if (!source?.includes(symbol) || !item.prompt.includes(source)) problem(skill,'fixture drift for ' + item.id);
        }
      }
      if (!item.prompt || !item.expected_output) problem(skill, `eval ${item.id || '?'} lacks prompt/expected_output`);
      if (typeof item.prompt === 'string') {
        const normalized = item.prompt.trim().toLowerCase();
        const owner = seenEvalPrompts.get(normalized);
        if (owner) problem(skill, `eval ${item.id || '?'} duplicates prompt from ${owner}`);
        else seenEvalPrompts.set(normalized, `${skill}/${item.id || '?'}`);
      }
      if (typeof item.expected_output !== 'string' || item.expected_output.trim().length < 40) {
        problem(skill, `eval ${item.id || '?'} needs a specific expected_output of at least 40 characters`);
      }
      if (!Array.isArray(item.assertions) || item.assertions.length < 3) {
        problem(skill, `eval ${item.id || '?'} needs at least three assertions`);
      } else if (item.assertions.some((assertion) => typeof assertion !== 'string' || assertion.trim().length < 20)) {
        problem(skill, `eval ${item.id || '?'} assertions must be specific strings of at least 20 characters`);
      }
      // An evaluation type is mandatory. An untyped case previously produced an
      // empty assertion set in the graders, where `assertionsPassed ===
      // assertionsTotal` evaluated as `0 === 0` and yielded PASS — a case that
      // graded nothing still reported success.
      const allowedTypes = [
        'positive_functional',
        'negative_functional',
        'adversarial',
        'ambiguous',
        'routing',
        'coexistence',
        'regression'
      ];
      if (!item.type) {
        problem(skill, `eval ${item.id || '?'} must declare an evaluation type`);
      } else if (!allowedTypes.includes(item.type)) {
        problem(skill, `eval ${item.id || '?'} type must be one of: ${allowedTypes.join(', ')}`);
      }
    }
  }
  if (!Array.isArray(data.trigger_evals) || data.trigger_evals.length < 6) {
    problem(skill, 'trigger_evals must contain at least six positive, negative, and ambiguous cases');
  } else {
    const positives = data.trigger_evals.filter((item) => item.should_trigger === true).length;
    const negatives = data.trigger_evals.filter((item) => item.should_trigger === false).length;
    if (positives < 2 || negatives < 2) problem(skill, 'trigger_evals need at least two positive and two negative cases');
    const categories = new Set(data.trigger_evals.map((item) => item.case));
    for (const required of ['positive', 'negative', 'ambiguous']) {
      if (!categories.has(required)) problem(skill, `trigger_evals need a ${required} case`);
    }
    if (data.trigger_evals.filter((item) => item.case === 'ambiguous').length < 2) {
      problem(skill, 'trigger_evals need at least two ambiguous boundary cases');
    }
    for (const item of data.trigger_evals) {
      if (typeof item.query !== 'string' || typeof item.should_trigger !== 'boolean') {
        problem(skill, 'trigger eval entries need query:string and should_trigger:boolean');
      }
      if (!['positive', 'negative', 'ambiguous', 'adversarial'].includes(item.case)) {
        problem(skill, 'trigger eval entries need case: positive|negative|ambiguous|adversarial');
      }
      if (item.case === 'positive' && item.should_trigger !== true) problem(skill, 'positive trigger case must trigger');
      if (item.case === 'negative' && item.should_trigger !== false) problem(skill, 'negative trigger case must not trigger');
      if ((item.case === 'ambiguous' || item.case === 'adversarial') && (typeof item.rationale !== 'string' || item.rationale.length < 20)) {
        problem(skill, `${item.case} trigger cases need a boundary rationale of at least 20 characters`);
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
if (fs.existsSync(path.join(root, 'SULTAN-CONTRACT.md')) && skillDirs.length !== 22) errors.push('Incomplete Sultan release inventory');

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
  if (/^description:\s*[>|]/m.test(parsed.raw)) {
    const block = parsed.raw.match(/^description:\s*[>|][+-]?\r?\n((?:[ \t]+.*(?:\r?\n|$))+)/m);
    parsed.fields.description = block ? block[1].trim().replace(/\s+/g,' ') : '';
  }
  if (parsed.fields.name !== skill) problem(skill, 'frontmatter name must match directory');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skill) || skill.length > 64) problem(skill, 'invalid skill name');
  const description = parsed.fields.description || '';
  if (description.length === 0 || description.length > 1024) problem(skill, `description length is ${description.length}, expected 1..1024`);
  if (/[<>]/.test(description)) problem(skill, 'description must not contain XML-like tags');
  if (/^(?:use this skill|i\b|you\b)/i.test(description)) {
    problem(skill, 'description must start with a third-person capability statement, not reader-directed wording');
  }
  const lineCount = text.split(/\r?\n/).length;
  if (lineCount > 500) problem(skill, `SKILL.md is ${lineCount} lines; maximum is 500`);
  if (/`[^`\r\n]*\\[^`\r\n]*`/.test(parsed.body)) problem(skill, 'use forward slashes in paths shown in SKILL.md');

  const metadataFile = path.join(dir, 'agents', 'openai.yaml');
  if (!fs.existsSync(metadataFile)) {
    problem(skill, 'missing agents/openai.yaml');
  } else {
    const metadata = fs.readFileSync(metadataFile, 'utf8');
    const display = yamlQuotedValue(metadata, 'display_name');
    const short = yamlQuotedValue(metadata, 'short_description');
    const prompt = yamlQuotedValue(metadata, 'default_prompt');
    const implicit = metadata.match(/^\s*allow_implicit_invocation:\s*(true|false)\s*$/m)?.[1];
    if (!display) problem(skill, 'openai.yaml display_name must be a quoted string');
    if (!short || short.length < 25 || short.length > 64) problem(skill, 'short_description must be a quoted 25..64 character string');
    if (!prompt || !prompt.startsWith(`Use $${skill} `)) problem(skill, `default_prompt must start with "Use $${skill} "`);
    if (['sultan-help','sultan-stats'].includes(skill) && implicit !== 'false') {
      problem(skill, 'explicit utility needs allow_implicit_invocation: false');
    }
    if (implicit === 'false' && !['sultan-help', 'sultan-stats'].includes(skill)) {
      problem(skill, 'only explicit utility skills may disable implicit invocation');
    }
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === 'SKILL.md' || !entry.name.endsWith('.md')) continue;
    if (!text.includes(entry.name)) warnings.push(`${skill}: support file is not named in SKILL.md: ${entry.name}`);
    const supportText = fs.readFileSync(path.join(dir, entry.name), 'utf8');
    const supportLines = supportText.split(/\r?\n/).length;
    if (supportLines > 100 && !/^## (?:Contents|Table of contents|Mündəricat)\s*$/mi.test(supportText)) {
      problem(skill, `${entry.name} is ${supportLines} lines and needs a top-level contents section`);
    }
    if (/`[^`\r\n]*\\[^`\r\n]*`/.test(supportText)) problem(skill, `${entry.name} contains a Windows-style path`);
  }
  require('./validate-links')(dir, message => problem(skill, message));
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
