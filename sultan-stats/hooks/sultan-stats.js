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
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    malformed_nonempty_lines: 0,
    invalid_usage_values: 0,
  };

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
    if (!usage || typeof usage !== 'object') continue;
    totals.input_tokens += tokenCount(usage.input_tokens, totals);
    totals.output_tokens += tokenCount(usage.output_tokens, totals);
    totals.cache_creation_input_tokens += cacheCreationTokens(usage.cache_creation_input_tokens, totals);
    totals.cache_read_input_tokens += tokenCount(usage.cache_read_input_tokens, totals);
    totals.assistant_usage_records += 1;
  }

  totals.total_input_tokens_recorded =
    totals.input_tokens +
    totals.cache_creation_input_tokens +
    totals.cache_read_input_tokens;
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
