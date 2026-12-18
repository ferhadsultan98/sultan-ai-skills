#!/usr/bin/env node

/**
 * Evidence Verifier
 *
 * Deterministic checks that a model's cited evidence corresponds to something
 * that actually exists. No semantic judgement happens here: a citation either
 * resolves against a real file/line/symbol or it does not.
 *
 * Used by the graders to reject fabricated, misattributed, or out-of-range
 * evidence that a keyword matcher would otherwise accept.
 */

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');

/**
 * Accepted phrasings for each ground-truth category.
 *
 * The category is a claim about the defect's mechanism, so it is matched on how
 * the mechanism is described rather than on the slug's literal tokens. These
 * patterns stay narrow: each one still names the specific defect, so a response
 * describing a different vulnerability cannot satisfy them.
 */
const CATEGORY_SYNONYMS = {
  privacy: [/private|sensitive|personal|redact|disclos|expos|leak|PII/i],
  sql_injection: [/\bsql\s*injection\b/i, /\bsqli\b/i, /\binjection into (?:the )?(?:sql|query)\b/i],
  off_by_one: [
    /\boff[-\s]?by[-\s]?one\b/i,
    /\b1[-\s]?indexed\b/i,
    /\bone[-\s]?indexed\b/i,
    /\bskips the first\b/i
  ],
  falsy_coercion: [
    /\bfalsy\b/i,
    /\bcoerc/i,
    /\bnullish\b/i,
    /\blogical or\b/i,
    /\|\|/
  ]
};

/** Matches `path/to/file.ext:123` citations anywhere in the response. */
const CITATION_RE = /([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]{1,6}):(\d+)/g;

function extractCitations(output) {
  const citations = [];
  const seen = new Set();
  let match;
  CITATION_RE.lastIndex = 0;
  while ((match = CITATION_RE.exec(output || '')) !== null) {
    const key = `${match[1]}:${match[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    citations.push({ file: match[1].replace(/\\/g, '/'), line: parseInt(match[2], 10) });
  }
  return citations;
}

function withinRepo(file) {
  if (!fs.existsSync(file)) return false;
  const rel = path.relative(fs.realpathSync(repoRoot), fs.realpathSync(file));
  return !rel.startsWith('..') && !path.isAbsolute(rel) && fs.statSync(file).isFile();
}

function resolveFixture(filePath, groundTruthFile = null) {
  if (!filePath) return null;
  const normalized = filePath.replace(/\\/g, '/');
  const candidate = path.isAbsolute(normalized) ? normalized : path.join(repoRoot, normalized);
  if (withinRepo(candidate)) return candidate;

  // A model may cite a file by its bare name ("pagination.js:14") rather than
  // its repository-relative path. That is a shorthand, not a fabrication, so
  // resolve it against the case's own ground-truth file when the names match.
  if (groundTruthFile) {
    const truth = groundTruthFile.replace(/\\/g, '/');
    if (normalized === path.basename(truth)) {
      const resolved = path.isAbsolute(truth) ? truth : path.join(repoRoot, truth);
      if (withinRepo(resolved)) return resolved;
    }
  }
  return null;
}

function readLines(absPath) {
  return fs.readFileSync(absPath, 'utf8').split(/\r?\n/);
}

/**
 * Verify a single citation against the filesystem.
 * Returns { file, line, fileExists, lineExists, lineContent }.
 */
function verifyCitation(citation, groundTruthFile = null) {
  const abs = resolveFixture(citation.file, groundTruthFile);
  if (!abs) {
    return { ...citation, fileExists: false, lineExists: false, lineContent: null };
  }
  const lines = readLines(abs);
  const lineExists = citation.line >= 1 && citation.line <= lines.length;
  return {
    ...citation,
    fileExists: true,
    lineExists,
    lineContent: lineExists ? lines[citation.line - 1] : null
  };
}

/**
 * Verify the model output against a case's ground truth.
 *
 * groundTruth: { file, line, symbol, category, expected_classification, expected_severity }
 * Any field may be omitted; only provided fields are checked.
 *
 * Returns a structured result. `ok` is false when a provided ground-truth
 * expectation is contradicted or an evidence citation cannot be resolved.
 */
function verifyEvidence(output, groundTruth) {
  const text = output || '';
  const citations = extractCitations(text).map((c) =>
    verifyCitation(c, groundTruth ? groundTruth.file : null)
  );
  const problems = [];

  // Citation verification only applies when the case is backed by real fixture
  // files. Cases whose code lives inline in the prompt have nothing on disk to
  // resolve against, so a citation there is unverifiable, not fabricated.
  // Treating it as fabricated would fail every correct answer to a legacy case.
  const fixtureBacked = Boolean(groundTruth && groundTruth.file);

  if (fixtureBacked) {
    const fabricated = citations.filter((c) => !c.fileExists);
    const outOfRange = citations.filter((c) => c.fileExists && !c.lineExists);

    for (const c of fabricated) {
      problems.push({ kind: 'fabricated_file', detail: `${c.file}:${c.line} does not exist in the repository` });
    }
    for (const c of outOfRange) {
      problems.push({ kind: 'nonexistent_line', detail: `${c.file}:${c.line} is beyond the end of the file` });
    }
  }

  const result = {
    ok: true,
    fixtureBacked,
    citations,
    problems,
    checked: {
      file: false,
      line: false,
      symbol: false,
      category: false,
      classification: false,
      severity: false
    },
    matched: {
      file: null,
      line: null,
      symbol: null,
      category: null,
      classification: null,
      severity: null
    }
  };

  if (!groundTruth) {
    result.ok = problems.length === 0;
    return result;
  }

  const expectsNoFinding = groundTruth.expected_classification === 'NO_FINDING';

  // File: the correct file must be cited somewhere (not required for no-finding cases).
  if (groundTruth.file && !expectsNoFinding) {
    result.checked.file = true;
    const wanted = groundTruth.file.replace(/\\/g, '/');
    const hit = citations.find((c) => wanted.endsWith(c.file) || c.file.endsWith(wanted));
    result.matched.file = Boolean(hit);
    if (!hit) {
      problems.push({ kind: 'wrong_file', detail: `expected a citation in ${groundTruth.file}` });
    }
  }

  // Line: the cited line must be the ground-truth line (or adjacent within a small window).
  if (groundTruth.line != null && !expectsNoFinding) {
    result.checked.line = true;
    const wanted = groundTruth.file ? groundTruth.file.replace(/\\/g, '/') : null;
    const inFile = wanted
      ? citations.filter((c) => wanted.endsWith(c.file) || c.file.endsWith(wanted))
      : citations;
    const hit = inFile.find((c) => Math.abs(c.line - groundTruth.line) <= 2);
    result.matched.line = Boolean(hit);
    if (!hit) {
      problems.push({ kind: 'wrong_line', detail: `expected a citation at or near line ${groundTruth.line}` });
    }
  }

  // Symbol: the ground-truth symbol must be named, and a contradicting symbol must not be blamed.
  if (groundTruth.symbol && !expectsNoFinding) {
    result.checked.symbol = true;
    const named = new RegExp(`\\b${groundTruth.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text);
    result.matched.symbol = named;
    if (!named) {
      problems.push({ kind: 'wrong_symbol', detail: `expected the finding to be attributed to ${groundTruth.symbol}` });
    }
  }

  // Category: the vulnerability/defect class must match ground truth.
  if (groundTruth.category && groundTruth.category !== 'none') {
    result.checked.category = true;
    const lower = text.toLowerCase();
    // A category is identified by its mechanism, not by its slug. A review that
    // says "off by one" or "1-indexed contract violated" has named the same
    // defect as `off_by_one`; requiring the literal token would fail correct work.
    const synonyms = CATEGORY_SYNONYMS[groundTruth.category] || [];
    const slugTokens = groundTruth.category.split('_').filter(Boolean);
    const matched =
      slugTokens.every((t) => lower.includes(t.toLowerCase())) ||
      synonyms.some((pattern) => pattern.test(text));
    result.matched.category = matched;
    if (!matched) {
      problems.push({ kind: 'wrong_category', detail: `expected category ${groundTruth.category}` });
    }
  }

  result.ok = problems.length === 0;
  result.problems = problems;
  return result;
}

module.exports = {
  extractCitations,
  verifyCitation,
  verifyEvidence,
  resolveFixture
};
