---
name: sultan-crew
description: Decision guide for delegating to sultan-crew subagents. Tells the main thread WHEN to spawn sultan-crew-investigator (locate code, read-only), sultan-crew-builder (surgical 1-2 file edit), or sultan-crew-reviewer (diff review) instead of doing the work inline or using vanilla Explore/Agent. Subagent output is compressed to a fixed table/block format, so the tool-result injected back into main context is much smaller — main context lasts longer across long sessions. Trigger: "delegate to subagent", "use sultan-crew", "spawn investigator/builder/reviewer", "save context".
---

# Why this exists

A subagent's tool result gets injected into the main thread's context verbatim. A vanilla `Explore` agent returning 2k tokens of prose costs 2k tokens of main-context budget every time it's called. A `sultan-crew-*` subagent returns a fixed, compressed format (a table or a short block) instead of prose — the same finding costs a fraction as much. Across many delegations in one long session, that's the difference between running out of context and finishing the task.

# When to spawn each subagent

**`sultan-crew-investigator`** — locate code, read-only.
- Use for "where is X defined", "what calls Y", "list every use of Z", "map this directory."
- Never for design opinions, fixes, or code review — it refuses and redirects.
- Returns a `file:line — symbol — note` table, nothing else.

**`sultan-crew-builder`** — surgical edit, 1–2 files.
- Only when the target file(s) are already known (from investigator output or the user's own message) — never use it to search.
- Refuses scope beyond 2 files; for a 3+ file change, do the investigation/planning in the main thread instead, or split into multiple builder calls each scoped to ≤2 files.
- Returns a structured change summary + what was verified (tests run, etc.) — not prose narration.

**`sultan-crew-reviewer`** — diff/file audit.
- Use to check a diff, branch, or specific file(s) for real bugs — same confidence-scored, traced-not-guessed standard as `sultan-code-review`, compressed to one line per finding.
- Not for architecture opinions or style feedback — route those to the main thread using `sultan-code-review` directly if a full report is needed.

# Anti-patterns

- Don't hand `sultan-crew-builder` a task without a known target file — it will refuse rather than search.
- Don't chain investigator→builder for a change spanning 5+ files — that's a refactor, use `sultan-refactor` in the main thread, not a subagent chain.
- Don't ask `sultan-crew-reviewer` for "general feedback" — it only returns structured findings, and only ones it traced.
- Don't spawn a subagent for a single, already-known file read — that's slower than just reading it in the main thread.

# Explicitly out of scope

This skill only decides whether/which subagent to spawn — it does not do the investigating, building, or reviewing itself. The actual work happens in the three sibling agent definitions (`sultan-crew-investigator.md`, `sultan-crew-builder.md`, `sultan-crew-reviewer.md`, installed as Claude Code subagents).
