# Sultan Skills

**why guess senior-level when you can verify senior-level**

Make Claude Code work like a staff engineer on every task — not just when you remind it to.
Same requests, real-code-verified output. Brain already big. Now it proves it.

`19 discipline skills` · `1 subagent crew (4 agents)` · `2 utilities` · `22 skills total` · `MIT`

[See it](#before--after) · [Install](#install) · [The 22 skills](#the-22-skills) · [Sultan Crew](#sultan-crew--subagent-delegation) · [Quality gates](#quality-gates) · [Verification log](#real-world-verification-log)

Sultan Skills is a set of senior/staff-level Agent Skills — one per engineering discipline (code review, debugging, testing, UI/UX, security, migrations, and more). The core `sultan-*` folders follow the portable Agent Skills structure; the bundled installers and four Crew agent definitions currently target Claude Code, while `agents/openai.yaml` carries Codex/OpenAI UI metadata. Each discipline enforces the same core behavior: trace before claiming, measure before optimizing, and verify before shipping.

## Before / After

| 🗣️ Default Claude | 🦴 Sultan Skills |
|---|---|
| "This looks like it might cause an N+1 query issue, you may want to consider adding `select_related` here." | `[views.py:956] app.driver accessed in loop, no select_related — N+1 risk (static, unmeasured). Fix: select_related('driver') on the queryset.` |
| "The contrast here seems a bit low, you might want to darken the text a little for better accessibility." | `[AppButton.jsx:31] dark theme: #FFFFFF on #ECCD6E = 1.55:1, fails WCAG AA 4.5:1. Fix: theme.onPrimary token, verified 13.52:1.` |
| "I've reviewed the migration and it looks safe to me overall, though you might want to double check the lock behavior." | `Classification: additive. PostgreSQL 16 confirmed — constant-default AddField is metadata-only and avoids a table rewrite; it still needs brief ACCESS EXCLUSIVE lock acquisition.` |

Same question, real trace instead of a hedge. Every claim above was checked against actual code before being written — see [verification log](#real-world-verification-log).

## Install

🍎 **Mac / Linux:**
```
bash install.sh
```

🪟 **Windows (PowerShell):**
```
powershell -ExecutionPolicy Bypass -File install.ps1
```

Both scripts clone this repository, copy every `sultan-*` folder into `~/.claude/skills/` (`%USERPROFILE%\.claude\skills\` on Windows), and install the four Sultan Crew definitions into `~/.claude/agents/`. Installation requires Git and network access, but no npm or pip package installation. Restart Claude Code afterward.

Turn it on: just describe the task ("review this PR", "debug this error") — each skill's description is written to trigger on natural phrasing. Or call it directly: `/sultan-code-review`, `/sultan-debug`, etc.

## The 22 skills

| Skill | Command | What it enforces |
|---|---|---|
| [sultan-code-review](sultan-code-review/SKILL.md) | `/sultan-code-review` | High-confidence P0–P2 defects only; severity and confidence are separate, callers/contracts are traced beyond the diff, and skipped scope is disclosed. |
| [sultan-unit-test](sultan-unit-test/SKILL.md) | `/sultan-unit-test` | Risk-based behavior tests, deterministic async/time handling, honest unit-vs-integration classification, and real execution evidence. |
| [sultan-debug](sultan-debug/SKILL.md) | `/sultan-debug` | Ranked hypotheses, one controlled experiment at a time, distributed trace continuity, regression and negative-control verification. |
| [sultan-ui-ux](sultan-ui-ux/SKILL.md) | `/sultan-ui-ux` | Design, review, and system modes; complete state matrices, responsive interaction rules, evidence-aware critique, and accessible handoff. |
| [sultan-frontend-design](sultan-frontend-design/SKILL.md) | `/sultan-frontend-design` | One direction gate with Apple/iOS, Awwwards/editorial, motion, immersive 3D, Swiss, luxury, expressive, data-dense, accessible, and conversion modes; then a locked system, real code, adaptive fallbacks, and visual verification. |
| [sultan-frontend](sultan-frontend/SKILL.md) | `/sultan-frontend` | State/data ownership, async and error states, framework-specific server/client boundaries, hydration safety, and measured render claims. |
| [sultan-refactor](sultan-refactor/SKILL.md) | `/sultan-refactor` | Concrete trigger, preserved behavior invariants, characterization safety net, incremental compatibility, and separately scoped bug fixes. |
| [sultan-git-commit](sultan-git-commit/SKILL.md) | `/sultan-git-commit` | Reads the real staged diff and the repo's actual `git log` convention. Breaking changes marked with `!` in header. Body mandatory for security/migration/revert commits. |
| [sultan-performance](sultan-performance/SKILL.md) | `/sultan-performance` | Workload-defined baseline, profiler evidence, correctness guard, comparable before/after distribution, noise and secondary-resource checks. |
| [sultan-api-design](sultan-api-design/SKILL.md) | `/sultan-api-design` | Stable client contracts: HTTP semantics, error model, pagination, idempotency, async operation lifecycle, webhook replay safety, and evolution. |
| [sultan-db-migration](sultan-db-migration/SKILL.md) | `/sultan-db-migration` | Engine/version-aware locks, mixed-app/schema compatibility, expand-migrate-contract, resumable backfill, per-phase verification and recovery. |
| [sultan-security](sultan-security/SKILL.md) | `/sultan-security` | Layer-routed threat paths with assets and trust boundaries; verified vulnerabilities, exposure-dependent risks, and hardening stay separate. |
| [sultan-docs](sultan-docs/SKILL.md) | `/sultan-docs` | Audience/task-first README, API, ADR formatting, and runbooks grounded in executable configuration with verification disclosure. |
| [sultan-research](sultan-research/SKILL.md) | `/sultan-research` | Query decomposition, primary-source discovery, lateral verification, freshness/version control, contradiction analysis, disconfirming evidence, and claim-level citations. |
| [sultan-a11y](sultan-a11y/SKILL.md) | `/sultan-a11y` | WCAG 2.2 AA target with criterion-accurate keyboard/focus/touch rules, computed contrast, and static-vs-runtime evidence labels. |
| [sultan-observability](sultan-observability/SKILL.md) | `/sultan-observability` | Question-driven logs, metrics, traces, profiles, SLOs, dashboards, bounded cardinality, redaction, sampling, and actionable alerts. |
| [sultan-incident](sultan-incident/SKILL.md) | `/sultan-incident` | Organization-policy severity, UTC source of truth, authorized reversible mitigation, rollback-safety checks, communication cadence, and recovery proof. |
| [sultan-architecture](sultan-architecture/SKILL.md) | `/sultan-architecture` | Measurable quality attributes, equal-criteria option comparison, C4 at the needed level, ADRs, failure scenarios, and reversible evolution. |
| [sultan-data-pipeline](sultan-data-pipeline/SKILL.md) | `/sultan-data-pipeline` | End-to-end delivery boundaries, idempotency/crash points, compatibility, conditional DLQ/quarantine, replay, reconciliation, and quality controls. |

## Sultan Crew — subagent delegation

Four subagents in `sultan-crew/agents/`, plus a decision-guide skill (`sultan-crew`) that tells the main thread when to use each:

| Subagent | Job | Isolation | Output |
|---|---|---|---|
| `sultan-crew-planner` | Read-only multi-file dependency and rollout planner | Read-only / plan permission | Source-backed file × operation × order × verification table |
| `sultan-crew-investigator` | Read-only definition/caller/data-flow locator | Read-only / plan permission | Compact `file:line` evidence map |
| `sultan-crew-builder` | Bounded editor with explicit file ownership and acceptance checks | No scope expansion or shared-file collision | Changed files + actual verification + blockers |
| `sultan-crew-reviewer` | Fresh-context independent diff review | Read-only / no expected-answer leakage | P0–P2 high-confidence findings with evidence |

A subagent's tool result gets injected into the main thread's context verbatim — a compressed table costs a fraction of what a prose explanation would. Across a long session with many delegations, that's the difference between finishing the task and running out of context.

## Utility skills

- **`sultan-help`** — one-shot reference card listing every skill and command. Verifies against the real installed `sultan-*` folders before printing, never recites a stale list from memory.
- **`sultan-stats`** — `/sultan-stats` reads the current session's real `.jsonl` transcript (via `sultan-stats/hooks/sultan-stats.js`) and sums the token-usage fields Claude Code already recorded. No estimation — if there's no transcript, it says so instead of inventing a number.

## Design philosophy

- **One skill, one job.** Each skill names the sibling skill that should handle adjacent work instead (`sultan-ui-ux` designs, `sultan-frontend` implements; `sultan-debug` fixes, `sultan-refactor` restructures).
- **Progressive disclosure.** `SKILL.md` stays short and instructional; long checklists live in separate reference files in the same folder, read only when the skill actually runs — keeps token cost low until the detail is needed.
- **Evidence over guessing.** Every flow ends in "trace/verify before reporting." A finding, fix, or design decision that hasn't been checked against real code/data is treated as a guess and discarded — never softened into a hedge ("this might be an issue").
- **Strict output contract.** Every skill defines exactly what to say when there's nothing to report and the exact shape of a finding when there is. No preamble, no restated request, no narrated investigation.

## Quality gates

Every skill includes:

- `agents/openai.yaml` with a human-facing name, concise description, and `$skill-name` default prompt.
- `evals/evals.json` schema v2 with at least three realistic output-quality cases, objective assertions, and six positive/negative/ambiguous trigger cases.
- A strict validator that checks third-person discovery descriptions, metadata, progressive-disclosure size, long-reference contents maps, cross-platform paths, support-file references, and eval quality.
- A security audit that inventories executable content and rejects embedded credentials or symbolic-link escapes while surfacing network, destructive-command, and parent-path patterns for review.
- A cross-skill routing corpus that covers every primary skill and records supporting and explicitly excluded neighbors for coexistence testing.

Run the full dependency-free validation suite:

```bash
node scripts/validate-skills.js .
node scripts/audit-skills.js .
node scripts/test-skills.js .
```

The first command validates structure, metadata, references, and eval schemas for all 22 skills. The audit performs the static security review. The full suite also validates routing coexistence, executes the dynamic help catalog, runs valid and invalid stats-transcript fixtures, and checks both installer syntaxes. Fresh-context scenario results and iteration history are recorded in `evals/forward-tests.json`.

## Real-world verification log

Earlier core-skill iterations were tested against real code in `tripsify` backend microservices, `tripsify-front`, and `driver-app-last`. The repository now also carries repeatable per-skill evals so later changes can be checked against the same expectations. Selected real findings from those earlier passes:

| Skill | Real finding |
|---|---|
| sultan-code-review | Reviewed a real auth commit (session revocation by role); traced the JWT payload through the RS256 verification backend to confirm it wasn't client-forgeable. |
| sultan-unit-test | Wrote and *ran* real tests for an untested endpoint inside a live Docker container against real Postgres + Redis — surfaced a gap in the skill (needed a rule against mocking infra the project already tests for real) and fixed it. |
| sultan-debug | Found and root-cause-fixed a real bug: a cache in `driver_service/admin_views.py` ignoring its own `country_ids` arg, leaking one driver's EU-status to another. Verified with a revert-test. |
| sultan-ui-ux | Computed a real WCAG ratio for `AppButton.jsx` dark-theme text (1.55:1 → fixed to 13.52:1 via a theme token). Then caught its *own* mistake mid-session — a color that passed in light theme failed in dark — and turned that into a permanent per-theme verification rule. |
| sultan-frontend | Flagged real derived state stuck in `useState`+`useEffect` and unstable inline props breaking memoization. |
| sultan-git-commit | Checked real `git log`, found zero Conventional-Commits history, correctly matched the project's existing plain style instead of imposing a new one. |
| sultan-refactor | Found `_merge_jwt_fields` copy-pasted identically across two services, confirmed no test covers it, proposed the `shared/` module — without touching code (read-only pass). |
| sultan-performance | Flagged a real N+1 candidate (`app.driver` in a loop, no `select_related`) explicitly as unmeasured static risk — refused to call it "measured" without a profiler run. |
| sultan-api-design | Confirmed a real endpoint's project has zero `Idempotency-Key` usage anywhere — treated it as a project convention, not a single-endpoint defect. |
| sultan-db-migration | Reviewed a real 3-step expand-contract chain already in the codebase (add encrypted fields → backfill → drop plaintext with a data-loss guard) — correctly recognized it as already done right. |
| sultan-security | Found a real mass-assignment hole (`approval_override`/`status` writable by any authenticated non-admin) and, separately, confirmed a Dockerfile already runs non-root while flagging an unpinned base image. |
| sultan-docs | Found the real project `README.md` was 0 lines and rewrote it from the actual `Makefile`/`docker-compose.yml`/`.env.example` — every command confirmed before being written. |
| sultan-a11y | Found a real modal with no focus-trap-in on open and no `role="dialog"`, plus an icon-only close button with no `aria-label`. |

## How it works

1. Install drops each skill into `~/.claude/skills/sultan-*/` and Sultan Crew agents into `~/.claude/agents/`.
2. Claude Code reads the `description` frontmatter and triggers the matching skill on natural phrasing — no need to remember exact command names.
3. The skill's flow forces a fixed sequence (scope → trace → verify → report) instead of Claude's default free-form response.
4. Reference checklists in the same folder are read only when the flow calls for them — cost stays low until the detail is actually needed.

## Folder structure

```
sultan-<name>/
  SKILL.md              — the skill definition (frontmatter: name + description, then the flow)
  agents/openai.yaml    — Codex/OpenAI UI metadata and default invocation prompt
  evals/evals.json      — output-quality and trigger/near-miss cases
  <checklist>.md         — optional reference file(s), read only when relevant
  scripts/ or hooks/    — optional deterministic helpers
```

## License

MIT — free like the code you already own.
