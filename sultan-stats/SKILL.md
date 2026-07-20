---
name: sultan-stats
description: Show real token usage for the current session. Reads directly from the Claude Code session transcript — no AI estimation. Triggers on /sultan-stats. The numbers come from hooks/sultan-stats.js, not from the model.
---

Real numbers only, straight from `hooks/sultan-stats.js`, which reads this session's own `.jsonl` transcript and sums the `usage` fields Claude Code already recorded on every turn (`input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`).

The model does not compute or estimate anything here — run the script and print its output verbatim:

```
node hooks/sultan-stats.js --file <path to the current session's transcript>
```

The current transcript path is available as `transcript_path` in hook input, or can be located under `~/.claude/projects/<project-slug>/<session-id>.jsonl` (most recently modified file for the active project). Do not guess the path — verify it exists before running.

If the script reports no transcript found, say exactly that — never substitute a plausible-sounding number of your own.

Sultan Skills do not shorten output the way caveman does — they add rigor (extra tracing, verification passes), so there is no "% shorter" claim to make here. This command reports raw usage, not savings.
