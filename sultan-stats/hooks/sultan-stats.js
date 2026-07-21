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

function numeric(value) {
  return Number.isFinite(value) ? value : 0;
}

function cacheCreationTokens(value) {
  if (Number.isFinite(value)) return value;
  if (!value || typeof value !== 'object') return 0;
  return Object.values(value).reduce((sum, item) => sum + numeric(item), 0);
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
    totals.input_tokens += numeric(usage.input_tokens);
    totals.output_tokens += numeric(usage.output_tokens);
    totals.cache_creation_input_tokens += cacheCreationTokens(usage.cache_creation_input_tokens);
    totals.cache_read_input_tokens += numeric(usage.cache_read_input_tokens);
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
  ];
  if (usage.malformed_nonempty_lines > 0) {
    lines.push(`  warning: malformed lines skipped: ${usage.malformed_nonempty_lines}`);
  }
  console.log(lines.join('\n'));
}

main();
