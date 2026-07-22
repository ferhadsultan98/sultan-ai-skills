---
name: sultan-help
description: Discovers installed Sultan Skills and routes a described task to the current catalog. Use when the user asks which skills or commands are installed, which Sultan skill fits a task, or invokes /sultan-help or $sultan-help. Reads real folders instead of a hard-coded list and operates only as an explicit one-shot utility.
---

# Workflow

1. Run `node scripts/list-skills.js --root <skills-root> --json` from this skill directory. Use an explicit existing installed skills root (`~/.claude/skills`, `$CODEX_HOME/skills`, the current repository root, or the fixture/path supplied by the user). Resolve repository-relative paths against the current repository; never substitute a different root. Treat malformed `sultan-*` folders as invalid entries, keep unrelated directories out of the catalog, and surface each invalid directory and its error separately.
2. Print the generated catalog. If the user described a task, recommend one primary skill and at most one supporting skill based on the discovered descriptions.
3. If discovery fails, report the exact path/error and do not fall back to a stale embedded list.

# Routing rules

- Active production impact -> `sultan-incident` before debugging.
- Reproducible defect -> `sultan-debug`; review of a proposed change -> `sultan-code-review`.
- Visual/interaction design -> `sultan-ui-ux`; component implementation -> `sultan-frontend`; formal accessibility -> `sultan-a11y`.
- Schema rollout safety -> `sultan-db-migration`; API client contract -> `sultan-api-design`; cross-component decision -> `sultan-architecture`.
- Telemetry design -> `sultan-observability`; measured optimization -> `sultan-performance`.

# Output contract

Return the discovered catalog and, when asked, a one-sentence routing recommendation. Do not claim a skill is installed unless the discovery script found a valid `SKILL.md`.
