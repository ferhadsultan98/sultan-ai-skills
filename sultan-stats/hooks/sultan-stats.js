#!/usr/bin/env node
// Reads the CURRENT session's real .jsonl transcript and sums real "usage" fields
// logged by Claude Code itself. No estimation, no AI-generated numbers — every
// value here comes directly from the token counts the API already returned.

const fs = require('fs');
const path = require('path');

function findCurrentSessionFile(transcriptPath) {
  if (transcriptPath && fs.existsSync(transcriptPath)) return transcriptPath;
  return null;
}

function sumUsage(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split('\n').filter(Boolean);
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheCreation = 0;
  let cacheRead = 0;
  let assistantMessages = 0;

  for (const line of lines) {
    let obj;
    try { obj = JSON.parse(line); } catch (e) { continue; }
    const usage = obj?.message?.usage || obj?.usage;
    if (!usage) continue;
    inputTokens += usage.input_tokens || 0;
    outputTokens += usage.output_tokens || 0;
    cacheCreation += usage.cache_creation_input_tokens || 0;
    cacheRead += usage.cache_read_input_tokens || 0;
    assistantMessages += 1;
  }

  return { inputTokens, outputTokens, cacheCreation, cacheRead, assistantMessages };
}

function main() {
  // Claude Code passes the transcript path via stdin JSON (hook input) or an env var,
  // depending on hook type. This script accepts either --file <path> or reads stdin.
  const fileArgIdx = process.argv.indexOf('--file');
  let transcriptPath = fileArgIdx !== -1 ? process.argv[fileArgIdx + 1] : null;

  if (!transcriptPath) {
    try {
      const stdinData = fs.readFileSync(0, 'utf8');
      const hookInput = JSON.parse(stdinData);
      transcriptPath = hookInput.transcript_path || hookInput.transcriptPath;
    } catch (e) {
      // no stdin / not JSON — fall through
    }
  }

  const resolved = findCurrentSessionFile(transcriptPath);
  if (!resolved) {
    console.log('sultan-stats: no session transcript found — cannot report real numbers.');
    process.exit(0);
  }

  const stats = sumUsage(resolved);
  const totalIn = stats.inputTokens + stats.cacheCreation + stats.cacheRead;

  const lines = [
    `sultan-stats (real, from this session's transcript — ${path.basename(resolved)}):`,
    `  assistant turns:         ${stats.assistantMessages}`,
    `  output tokens:           ${stats.outputTokens.toLocaleString()}`,
    `  input tokens (fresh):    ${stats.inputTokens.toLocaleString()}`,
    `  input tokens (cache write): ${stats.cacheCreation.toLocaleString()}`,
    `  input tokens (cache read):  ${stats.cacheRead.toLocaleString()}`,
    `  total input (all sources):  ${totalIn.toLocaleString()}`,
  ];
  console.log(lines.join('\n'));
}

main();
