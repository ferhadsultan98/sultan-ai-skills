#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const fileIndex = argv.indexOf('--file');
  return {
    file: fileIndex >= 0 ? argv[fileIndex + 1] : null,
    json: argv.includes('--json'),
  };
}

function tokenCount(value, totals) {
  if (Number.isSafeInteger(value) && value >= 0) return value;
  if (value !== undefined && value !== null) totals.invalid_usage_values += 1;
  return 0;
}

function cacheCreationTokens(value, totals) {
  if (Number.isSafeInteger(value) && value >= 0) return value;
  if (value === undefined || value === null) return 0;
  if (typeof value !== 'object') {
    totals.invalid_usage_values += 1;
    return 0;
  }
  return Object.values(value).reduce((sum, item) => sum + tokenCount(item, totals), 0);
}

function resolveTranscript(explicitPath) {
  if (explicitPath) return explicitPath;
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    return input.transcript_path || input.transcriptPath || null;
  } catch {
    return null;
  }
}

function sumUsage(filePath) {
  const rawLines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const totals = {
    assistant_usage_records: 0,
    duplicate_snapshots: 0,
    records_without_id: 0,
    ignored_nonassistant: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    malformed_nonempty_lines: 0,
    invalid_usage_values: 0,
  };

  const snapshots = new Map();
  for (const line of rawLines) {
    if (!line.trim()) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      totals.malformed_nonempty_lines += 1;
      continue;
    }

    const usage = record?.message?.usage || record?.usage;
    if (!usage || typeof usage !== 'object' || Array.isArray(usage)) continue;
    const role = record?.message?.role ?? record?.role;
    if ((role && role !== 'assistant') || (record.type && record.type !== 'assistant')) {
      totals.ignored_nonassistant++;
      continue;
    }
    const id = record.message?.id;
    if (typeof id === 'string' && id.length) {
      const key = JSON.stringify([record.sessionId ?? record.session_id, id]);
      if (snapshots.has(key)) totals.duplicate_snapshots++;
      snapshots.set(key, usage);
    } else {
      totals.records_without_id++;
      snapshots.set(Symbol(), usage);
    }
  }
  for (const usage of snapshots.values()) {
    totals.input_tokens += tokenCount(usage.input_tokens, totals);
    totals.output_tokens += tokenCount(usage.output_tokens, totals);
    totals.cache_creation_input_tokens += cacheCreationTokens(usage.cache_creation_input_tokens, totals);
    totals.cache_read_input_tokens += tokenCount(usage.cache_read_input_tokens, totals);
    totals.assistant_usage_records += 1;
  }

  // Count the final recorded usage snapshot per assistant message.
  totals.total_input_tokens_recorded =
    totals.input_tokens +
    totals.cache_creation_input_tokens +
    totals.cache_read_input_tokens;
  if (!Object.values(totals).every(Number.isSafeInteger)) throw Error('usage exceeds safe integer range');
  return totals;
}

function fail(message, asJson) {
  if (asJson) console.log(JSON.stringify({ error: message }, null, 2));
  else console.log(`sultan-stats: ${message}`);
  process.exitCode = 2;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const transcriptPath = resolveTranscript(args.file);
  if (!transcriptPath) return fail('no verified session transcript path provided.', args.json);

  let stat;
  try {
    stat = fs.statSync(transcriptPath);
  } catch {
    return fail(`transcript does not exist: ${transcriptPath}`, args.json);
  }
  if (!stat.isFile()) return fail(`transcript path is not a file: ${transcriptPath}`, args.json);

  let usage;
  try {
    usage = sumUsage(transcriptPath);
  } catch (error) {
    return fail(`could not read transcript: ${error.message}`, args.json);
  }

  const result = {
    source: path.resolve(transcriptPath),
    ...usage,
  };
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const lines = [
    `sultan-stats (recorded usage from ${path.basename(transcriptPath)}):`,
    `  assistant usage records:       ${usage.assistant_usage_records.toLocaleString()}`,
    `  duplicate snapshots replaced:  ${usage.duplicate_snapshots}`,
    `  records without id:             ${usage.records_without_id}`,
    `  non-assistant usage ignored:    ${usage.ignored_nonassistant}`,
    `  output tokens:                 ${usage.output_tokens.toLocaleString()}`,
    `  input tokens (fresh):          ${usage.input_tokens.toLocaleString()}`,
    `  input tokens (cache creation): ${usage.cache_creation_input_tokens.toLocaleString()}`,
    `  input tokens (cache read):     ${usage.cache_read_input_tokens.toLocaleString()}`,
    `  total input tokens recorded:   ${usage.total_input_tokens_recorded.toLocaleString()}`,
    `  malformed nonempty lines:       ${usage.malformed_nonempty_lines.toLocaleString()}`,
    `  invalid usage values:           ${usage.invalid_usage_values.toLocaleString()}`,
  ];
  console.log(lines.join('\n'));
}

main();
