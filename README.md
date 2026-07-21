# Sultan Skills

**why guess senior-level when you can verify senior-level**

Make Claude Code work like a staff engineer on every task — not just when you remind it to.
Same requests, real-code-verified output. Brain already big. Now it proves it.

`13 discipline skills` · `1 subagent crew` · `1 stats + 1 help` · `MIT`

[See it](#before--after) · [Install](#install) · [The 13 skills](#the-13-skills) · [Sultan Crew](#sultan-crew--subagent-delegation) · [Verification log](#real-world-verification-log) · [How it works](#how-it-works)

Sultan Skills is a set of senior/staff-level Claude Code skills — one per engineering discipline (code review, debugging, testing, UI/UX, security, migrations, and more). Install once. Claude stops giving generic advice and starts running a fixed, senior-engineer flow per discipline: trace before claiming, measure before optimizing, verify before shipping — the same discipline a staff engineer applies whether or not someone's watching.

## Before / After

| 🗣️ Default Claude | 🦴 Sultan Skills |
|---|---|
| "This looks like it might cause an N+1 query issue, you may want to consider adding `select_related` here." | `[views.py:956] app.driver accessed in loop, no select_related — N+1 risk (static, unmeasured). Fix: select_related('driver') on the queryset.` |
| "The contrast here seems a bit low, you might want to darken the text a little for better accessibility." | `[AppButton.jsx:31] dark theme: #FFFFFF on #ECCD6E = 1.55:1, fails WCAG AA 4.5:1. Fix: theme.onPrimary token, verified 13.52:1.` |
| "I've reviewed the migration and it looks safe to me overall, though you might want to double check the lock behavior." | `Classification: additive. Postgres 16 confirmed — AddField with default is metadata-only, no rewrite, no lock risk.` |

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

Both scripts copy every `sultan-*` folder into `~/.claude/skills/` (`%USERPROFILE%\.claude\skills\` on Windows) — the standard Claude Code skills directory. No npm/pip dependency, no network call — plain file copy. Restart Claude Code afterward.

Turn it on: just describe the task ("review this PR", "debug this error") — each skill's description is written to trigger on natural phrasing. Or call it directly: `/sultan-code-review`, `/sultan-debug`, etc.

## The 13 skills

| Skill | Command | What it enforces |
|---|---|---|
| [sultan-code-review](sultan-code-review/SKILL.md) | `/sultan-code-review` | Correctness, security, data-safety findings only — never style/formatting. Every finding traced to the actual code path before being reported. |
| [sultan-unit-test](sultan-unit-test/SKILL.md) | `/sultan-unit-test` | Matches the repo's real test framework/conventions. Never claims "tests pass" without actually executing them. |
| [sultan-debug](sultan-debug/SKILL.md) | `/sultan-debug` | One hypothesis at a time, verified against code before acting. Root cause only — flags (doesn't silently ship) symptom-patches. |
| [sultan-ui-ux](sultan-ui-ux/SKILL.md) | `/sultan-ui-ux` | **Design Mode** (new screen from scratch) + **Review Mode** (audit existing UI). Every color pair contrast-checked per theme before being finalized. Includes a motion/immersive-scroll reference (Lenis + GSAP + WebGL) for flagship-brief work. |
| [sultan-frontend](sultan-frontend/SKILL.md) | `/sultan-frontend` | Component boundaries, state placement, render cost, Core Web Vitals (INP/LCP/CLS). Code-level only — visual design routes to sultan-ui-ux. |
| [sultan-refactor](sultan-refactor/SKILL.md) | `/sultan-refactor` | Requires a concrete trigger + a test safety net before touching structure. Never bundles a bug fix into a "no-op" refactor diff. |
| [sultan-git-commit](sultan-git-commit/SKILL.md) | `/sultan-git-commit` | Reads the real staged diff and the repo's actual `git log` convention — never imposes Conventional Commits on a repo that's never used it. |
| [sultan-performance](sultan-performance/SKILL.md) | `/sultan-performance` | Profile first, fix the single biggest measured bottleneck, re-measure. Refuses to label a static-analysis guess as a "measured" finding. |
| [sultan-api-design](sultan-api-design/SKILL.md) | `/sultan-api-design` | Matches existing project conventions first (versioning, pagination, error shape). Falls back to a 2026-standard default (RFC 9457, cursor pagination, `Idempotency-Key`) only on greenfield work. |
| [sultan-db-migration](sultan-db-migration/SKILL.md) | `/sultan-db-migration` | Classifies additive vs. backward-incompatible. Backward-incompatible = mandatory expand-contract across separate deploys, never one script. |
| [sultan-security](sultan-security/SKILL.md) | `/sultan-security` | Layer-routed: `layer-code.md` (OWASP Top 10:2025), `layer-client.md` (XSS/CSRF/token storage), `layer-infra.md` (containers/secrets/network), `layer-supply-chain.md` (deps/CI) — not one flat checklist for everything. |
| [sultan-docs](sultan-docs/SKILL.md) | `/sultan-docs` | Verifies every documented command/endpoint against the real repo before writing it down. Writes for humans first — examples over exhaustive tables. |
| [sultan-a11y](sultan-a11y/SKILL.md) | `/sultan-a11y` | WCAG 2.2 AA — keyboard operability, screen-reader semantics, computed (not eyeballed) contrast ratios. |

## Sultan Crew — subagent delegation

Three subagents in `sultan-crew/agents/`, plus a decision-guide skill (`sultan-crew`) that tells the main thread when to use each instead of doing the work inline:

| Subagent | Job | Model | Output |
|---|---|---|---|
| `sultan-crew-investigator` | Read-only code locator — "where is X", "what calls Y" | haiku | `file:line — symbol — note` table only |
| `sultan-crew-builder` | Surgical edit, ≤2 files, target already known | sonnet | Change summary + verification status |
| `sultan-crew-reviewer` | Diff/file review, same confidence standard as `sultan-code-review` | haiku | One line per finding: `L<line>: 🔴/🟡/⚪ <problem>. <fix>.` |

A subagent's tool result gets injected into the main thread's context verbatim — a compressed table costs a fraction of what a prose explanation would. Across a long session with many delegations, that's the difference between finishing the task and running out of context.

## Utility skills

- **`sultan-help`** — one-shot reference card listing every skill and command. Verifies against the real installed `sultan-*` folders before printing, never recites a stale list from memory.
- **`sultan-stats`** — `/sultan-stats` reads the current session's real `.jsonl` transcript (via `sultan-stats/hooks/sultan-stats.js`) and sums the token-usage fields Claude Code already recorded. No estimation — if there's no transcript, it says so instead of inventing a number.

## Design philosophy

- **One skill, one job.** Each skill names the sibling skill that should handle adjacent work instead (`sultan-ui-ux` designs, `sultan-frontend` implements; `sultan-debug` fixes, `sultan-refactor` restructures).
- **Progressive disclosure.** `SKILL.md` stays short and instructional; long checklists live in separate reference files in the same folder, read only when the skill actually runs — keeps token cost low until the detail is needed.
- **Evidence over guessing.** Every flow ends in "trace/verify before reporting." A finding, fix, or design decision that hasn't been checked against real code/data is treated as a guess and discarded — never softened into a hedge ("this might be an issue").
- **Strict output contract.** Every skill defines exactly what to say when there's nothing to report and the exact shape of a finding when there is. No preamble, no restated request, no narrated investigation.

## Real-world verification log

Every skill here was tested against real code in real projects (`tripsify` backend microservices, `tripsify-front` admin panel, `driver-app-last` mobile app) — never a synthetic demo file. What each pass actually found:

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

1. Install drops each `SKILL.md` into `~/.claude/skills/sultan-*/`.
2. Claude Code reads the `description` frontmatter and triggers the matching skill on natural phrasing — no need to remember exact command names.
3. The skill's flow forces a fixed sequence (scope → trace → verify → report) instead of Claude's default free-form response.
4. Reference checklists in the same folder are read only when the flow calls for them — cost stays low until the detail is actually needed.

## Folder structure

```
sultan-<name>/
  SKILL.md              — the skill definition (frontmatter: name + description, then the flow)
  <checklist>.md         — optional reference file(s), read only when relevant
```

## License

MIT — free like the code you already own.
