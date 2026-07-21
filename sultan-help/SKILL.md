---
name: sultan-help
description: Use this skill when the user asks what Sultan Skills are installed, wants a current command/catalog list, asks which Sultan skill fits a task, or invokes /sultan-help or $sultan-help. Discover the installed folders instead of reciting a hard-coded catalog. This is a one-shot routing aid, not a persistent mode.
---

# Workflow

1. Run `node scripts/list-skills.js --root <skills-root>` from this skill directory. Use the actual installed skills root (`~/.claude/skills`, `$CODEX_HOME/skills`, or the repository root supplied by the user). Verify the root exists; do not guess installed skills.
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
