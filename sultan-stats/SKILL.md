---
name: sultan-stats
description: Use this skill only when the user asks for real token usage from a Claude Code session transcript or invokes /sultan-stats or $sultan-stats. Run the bundled parser against an explicitly verified Claude Code JSONL transcript and report recorded usage fields without estimation. Do not invoke implicitly for general performance/cost questions, and do not claim compatibility with platforms that do not expose this transcript format.
---

# Workflow

1. Confirm the environment is Claude Code and obtain the active `transcript_path` from hook input or an explicit user-provided path. Verify that the exact file exists. Do not choose the most recently modified transcript because it may belong to another concurrent session.
2. Run from the skill directory:

```text
node hooks/sultan-stats.js --file <verified-transcript.jsonl>
```

Use `--json` when machine-readable output is requested.
3. Print the parser result verbatim. The values are recorded API usage fields; they are not a billing estimate and should not be described as cost or savings.
4. If no verified transcript is available or malformed records prevent a complete read, say so exactly. Never infer token counts from message length.

# Output contract

Return only the script output plus, when relevant, one line clarifying that cache/input fields and billing treatment depend on the provider's accounting.

# Boundaries

This skill is intentionally Claude Code-specific. On Codex or another platform, use that platform's own usage interface if available rather than adapting transcript assumptions silently.
