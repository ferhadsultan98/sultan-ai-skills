---
name: sultan-stats
description: Reports token fields from a verified Claude Code JSONL transcript. Use /sultan-stats with a known transcript path for recorded totals, excluding price estimates.
---

# Workflow

Count the last usage-bearing record per session and message ID as a complete snapshot. Each legacy record without a message ID counts separately. Ignore explicit non-assistant roles. Show deduplication and legacy ID-less record counts. When snapshot semantics are uncertain, describe the counting policy and avoid billing claims.

1. Confirm the environment is Claude Code and obtain the active `transcript_path` from hook input or an explicit user-provided path. Verify that the exact file exists. Do not choose the most recently modified transcript because it may belong to another concurrent session.
2. Run from the skill directory:

```text
node hooks/sultan-stats.js --file <verified-transcript.jsonl>
```

Use `--json` when machine-readable output is requested.
3. Print the parser result verbatim. Do not reformat it, summarize it, or omit zero-valued fields: `malformed_nonempty_lines` and `invalid_usage_values` must both remain visible so parse failures and invalid numeric fields cannot be conflated. The values are recorded API usage fields; they are not a billing estimate and should not be described as cost or savings. The parser excludes negative, fractional, non-finite, and non-numeric token values and reports their count separately from malformed JSON lines.
4. If no verified transcript is available or malformed/invalid records prevent a complete read, say so exactly. Never infer token counts from message length.

# Output contract

Return only the verbatim script output plus, when relevant, one line clarifying that cache/input fields and billing treatment depend on the provider's accounting. Always preserve both error counters, including when either is zero.

# Boundaries

This skill is intentionally Claude Code-specific. On Codex or another platform, use that platform's own usage interface if available rather than adapting transcript assumptions silently.
