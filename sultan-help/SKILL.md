---
name: sultan-help
description: Quick-reference card for all Sultan Skills — one-shot display, not a persistent mode. Trigger on /sultan-help, "sultan help", "what sultan skills", "how do I use sultan skills", "list sultan commands".
---

# What this does

Print the reference table below verbatim (updating only if a skill was actually added/removed/renamed in this installation — verify against the real `~/.claude/skills/sultan-*` folders before claiming a skill exists, don't recite from memory if unsure). This is a one-shot display: it does not change any mode or persist anything, unlike `sultan-crew` (a decision guide consulted per-task) or any of the discipline skills.

# Reference table

| Command | Discipline |
|---|---|
| `/sultan-code-review` | Diff/PR review — confidence-scored findings, traced not guessed |
| `/sultan-unit-test` | Write/run tests matching repo convention, real execution only |
| `/sultan-debug` | Root-cause debugging, one hypothesis at a time |
| `/sultan-ui-ux` | Design Mode (new screen) + Review Mode (audit UI) |
| `/sultan-frontend` | Component architecture, state, render cost, Core Web Vitals |
| `/sultan-refactor` | Behavior-preserving structural change, trigger + safety net required |
| `/sultan-git-commit` | Conventional Commits v1.0.0, matches repo's real convention |
| `/sultan-performance` | Profile first, fix biggest measured bottleneck, re-measure |
| `/sultan-api-design` | REST contract design, matches project convention first |
| `/sultan-db-migration` | Zero-downtime migration safety, expand-contract |
| `/sultan-security` | Layer-routed: code / client / infra / supply-chain |
| `/sultan-docs` | README/API docs, every command verified against real repo |
| `/sultan-a11y` | WCAG 2.2 AA audit — keyboard, screen reader, real contrast |
| `/sultan-stats` | Real session token usage — reads the real transcript, never estimates |
| `/sultan-crew` | Decision guide: when to spawn investigator/builder/reviewer subagents |

# Output contract

Print the table, then stop — no elaboration, no "let me know if you want details on any of these." If the user then asks about one specific skill, answer that follow-up normally (not compressed) since that's a new question, not this card.
