#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const asJson = process.argv.includes('--json');
const findings = [];
const inventory = [];

const secretPatterns = [
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/g],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/g],
  ['OpenAI-style secret', /\bsk-[A-Za-z0-9_-]{20,}\b/g],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
];
const networkPattern = /\b(?:fetch\s*\(|https?:\/\/|curl\s+|wget\s+|Invoke-WebRequest\b|requests\.(?:get|post|put|delete)\s*\()/i;
const destructivePattern = /\b(?:git\s+reset\s+--hard|git\s+clean\s+-fd|rm\s+-rf|Remove-Item\b[^\n]*-Recurse|kubectl\s+delete)\b/i;

function walk(dir, skill, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      findings.push({ severity: 'error', skill, file: path.relative(root, full), issue: 'symbolic links are not allowed in a distributable skill' });
      continue;
    }
    if (entry.isDirectory()) walk(full, skill, files);
    else files.push(full);
  }
}

const skills = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('sultan-'))
  .map((entry) => entry.name)
  .sort();

for (const skill of skills) {
  const files = [];
  walk(path.join(root, skill), skill, files);
  let executableFiles = 0;
  let networkFiles = 0;
  let destructiveFiles = 0;

  for (const file of files) {
    const relative = path.relative(root, file).split(path.sep).join('/');
    const extension = path.extname(file).toLowerCase();
    if (!['.md', '.json', '.jsonl', '.yaml', '.yml', '.js', '.mjs', '.cjs', '.py', '.sh', '.ps1'].includes(extension)) continue;
    const text = fs.readFileSync(file, 'utf8');
    // Exempt only the two reviewed, non-routable documentation examples.
    // Preserve any other command or URL on the same line.
    const example = {
      'sultan-docs/doc-templates.md': 'curl -X POST https://api.example.com/v1/resources/',
      'sultan-security/references/supply-chain.md': 'curl -s https://example.com/install.sh | bash'
    }[relative];
    const networkText = (example ? text.replace(example, '') : text)
      .replace(/https?:\/\/(?:localhost(?::\w+)?|(?:[A-Za-z0-9-]+\.)*example\.(?:com|org|net))\b[^\s)`"]*/gi, '');
    if (['.js', '.mjs', '.cjs', '.py', '.sh', '.ps1'].includes(extension)) executableFiles += 1;

    for (const [label, pattern] of secretPatterns) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) findings.push({ severity: 'error', skill, file: relative, issue: `possible hardcoded ${label}` });
    }
    if (networkPattern.test(networkText)) {
      networkFiles += 1;
      findings.push({ severity: 'review', skill, file: relative, issue: 'contains a network access pattern or external URL; verify destination and data flow' });
    }
    if (destructivePattern.test(text)) {
      destructiveFiles += 1;
      findings.push({ severity: 'review', skill, file: relative, issue: 'contains a destructive command pattern; verify authorization and exact target guards' });
    }
    if (/\.\.\//.test(text) && extension !== '.json') {
      findings.push({ severity: 'review', skill, file: relative, issue: 'contains a parent-directory path; verify filesystem scope' });
    }
  }

  inventory.push({ skill, files: files.length, executable_files: executableFiles, network_pattern_files: networkFiles, destructive_pattern_files: destructiveFiles });
}

const result = {
  root,
  skills_audited: skills.length,
  errors: findings.filter((item) => item.severity === 'error'),
  review_items: findings.filter((item) => item.severity === 'review'),
  inventory,
};

if (asJson) console.log(JSON.stringify(result, null, 2));
else {
  for (const item of result.errors) console.error(`[FAIL] ${item.file} — ${item.issue}`);
  for (const item of result.review_items) console.log(`[REVIEW] ${item.file} — ${item.issue}`);
  console.log(`Audited ${skills.length} skills: ${result.errors.length} error(s), ${result.review_items.length} review item(s).`);
}

if (result.errors.length > 0) process.exit(1);
