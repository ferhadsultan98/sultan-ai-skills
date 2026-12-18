---
name: sultan-crew
description: Coordinates bounded parallel subagents for independent repository mapping, planning, implementation and review, then synthesizes their file:line evidence. Use when the user asks to delegate, parallelize or split work across several agents and ownership can be separated.
---

# Purpose

Choose and coordinate the smallest suitable Sultan subagent while preserving authorization, file ownership, and validation integrity. Subagents start with limited/fresh context; the delegation prompt must carry the task, constraints, source paths, and output contract they cannot infer.

# Routing

When two assignments need the same file, appoint one writer or serialize the changes. Verify the revision before accepting a result, and rerun affected checks after integration. If delegation is unavailable, complete the work in the main session when feasible.

| Agent | Use when | Do not use when | Required return |
|---|---|---|---|
| `sultan-crew-planner` | A multi-file change needs dependency ordering and scope discovery | The task is a one-file edit or still needs product/architecture decisions | File/operation/order plan with risks and verification |
| `sultan-crew-investigator` | A read-only code map, caller search, or evidence collection would flood main context | The task requires edits or judgment | Source-backed `file:line` map and unresolved gaps |
| `sultan-crew-builder` | A bounded implementation has explicit acceptance criteria and owned files | Target/scope is unknown or overlaps another active editor | Changed files, verification, and blockers |
| `sultan-crew-reviewer` | An independent diff review benefits from fresh context | The reviewer would see the intended answer or must implement fixes | Proven findings and separately labeled uncertainties |

# Coordination workflow

1. Confirm delegation is allowed by the platform/user instructions and that the subtask is concrete, independently useful, and within existing authorization. Delegation never broadens permissions.
2. Partition by outcome or non-overlapping file ownership. For concurrent edits, use isolated worktrees when the platform supports them; otherwise keep shared-file edits sequential.
3. Send the minimum sufficient prompt: objective, repository/root, exact scope, source revision or snapshot, constraints, acceptance checks, prohibited actions, and compact output format. Do not leak the expected answer into an independent validation task.
4. Prefer parallel agents only for genuinely independent research/review paths. Use the main conversation for shared-context design, iterative work, and quick known-file changes.
5. On return, verify evidence and inspect actual artifacts/diffs. Check whether relevant source changed after the delegated snapshot; refresh or discard stale findings. Subagent completion is not proof of correctness. Resolve conflicting results from source, not by majority vote.
6. Stop spawning when coordination/token cost exceeds the work saved. Synthesize one result for the user and disclose unverified or conflicting parts.

# Platform note

In Claude Code, the four bundled agent definitions must be available: the installer copies them under `~/.claude/agents/` (or a project's `.claude/agents/`), and the Claude Code plugin ships them as plugin agents. On another agent platform, map these roles to that platform's supported subagent mechanism instead of assuming Claude-specific model/tool names.

# Boundaries

Do not delegate a destructive production action, permission request, or task needing frequent user decisions to an unattended background agent.
