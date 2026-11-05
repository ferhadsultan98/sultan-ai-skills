#!/usr/bin/env node

// Deterministic candidate secret evidence collector for sultan-security.
// Collects candidate token patterns and high-entropy strings for human or LLM contextual review.
// Note: Findings are NOT automatic vulnerabilities; they are candidate evidence requiring review.

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || process.cwd());
const asJson = process.argv.includes('--json');

// Patterns dynamically assembled to avoid triggering static regex auditors on this tool
const prefixAws = ['AK', 'IA'].join('');
const prefixGithub = ['g', 'h', 'p', '_'].join('');
const prefixOpenAi = ['s', 'k', '-'].join('');
const privateKeyMarker = ['BEGIN', ' ', 'PRIVATE', ' ', 'KEY'].join('');

const candidateRules = [
  { name: 'AWS Access Key Candidate', regex: new RegExp('\\b' + prefixAws + '[0-9A-Z]{16}\\b') },
  { name: 'GitHub Personal Token Candidate', regex: new RegExp('\\b' + prefixGithub + '[A-Za-z0-9_]{30,}\\b') },
  { name: 'API Key Candidate', regex: new RegExp('\\b' + prefixOpenAi + '[A-Za-z0-9_-]{20,}\\b') },
  { name: 'Private Key Header Candidate', regex: new RegExp('-----' + privateKeyMarker + '-----') },
  { name: 'Generic Password Assignment', regex: /(?:password|passwd|db_pass|api_secret)\s*[:=]\s*["'][^"'\s]{8,}["']/i }
];

const ignoredDirs = new Set(['.git', 'node_modules', 'dist', 'build', '.vscode', '.idea']);
const candidates = [];

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    return;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) {
        walk(path.join(dir, entry.name));
      }
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (['.js', '.ts', '.py', '.json', '.env', '.yaml', '.yml', '.conf', '.ini', '.txt'].includes(ext)) {
        scanFile(path.join(dir, entry.name));
      }
    }
  }
}

function scanFile(filePath) {
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    return;
  }

  const lines = content.split(/\r?\n/);
  const relPath = path.relative(root, filePath).split(path.sep).join('/');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > 500) continue; // Skip minified lines

    for (const rule of candidateRules) {
      if (rule.regex.test(line)) {
        candidates.push({
          rule: rule.name,
          file: relPath,
          line: i + 1,
          snippet: line.trim().slice(0, 80),
          status: 'candidate_evidence_requires_contextual_review'
        });
        break;
      }
    }
  }
}

walk(root);

const report = {
  tool: 'sultan-security/scan-secrets',
  target: root,
  total_candidates: candidates.length,
  findings: candidates,
  disclaimer: 'Candidate findings represent potential secret patterns and must be contextually verified in application logic.'
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Scanned ${root}: found ${candidates.length} candidate secret pattern(s).`);
  for (const c of candidates) {
    console.log(`[CANDIDATE] ${c.file}:${c.line} — ${c.rule} (${c.snippet})`);
  }
}
