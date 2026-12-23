<p align="center"><img src=".github/logo.svg" width="96" alt="Sultan Skills logo: an amber S under a crown"></p>

# Sultan Skills

**Claude Code skills that answer with `file:line` evidence instead of "you may want to consider".**

22 engineering skills for evidence-based development: code review, security, frontend design, UI/UX, debugging, performance, database migrations, incidents, and more. Each discipline defines its scope, checks, and output contract, and ships with evals.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757.svg)](#quick-install)
[![skills.sh](https://skills.sh/b/ferhadsultan98/sultan-ai-skills)](https://skills.sh/ferhadsultan98/sultan-ai-skills)

19 engineering disciplines · 1 coordination skill with 4 Claude agents · 2 utilities

<p align="center"><img src=".github/demo.svg" width="860" alt="Animated demo: asked why an endpoint is slow, sultan-performance reports views.py:956, an N+1 risk marked static and unmeasured, the select_related fix and how to prove it"></p>

<sub>Illustrative replay of a logged `sultan-performance` finding from the [verification log](#real-world-verification-log).</sub>

[Quick install](#quick-install) · [Catalog](#the-22-skills) · [Crew](#sultan-crew--subagent-delegation) · [Checks](#quality-gates)

## Quick install

**Claude Code plugin** (skills + the four Crew agents):

```text
/plugin marketplace add ferhadsultan98/sultan-ai-skills
/plugin install sultan-skills@sultan-skills
```

Plugin skills are namespaced, for example `/sultan-skills:sultan-code-review`. The plugin also registers a lightweight prompt hook that only acts on skills installed under the user's skills directory; it changes no settings.

**Any agent with the skills CLI** (Claude Code, Codex, Cursor, Gemini CLI, Copilot and others):

```bash
npx skills add ferhadsultan98/sultan-ai-skills
```

**Reviewed local install** with hash-tracked updates and optional status line: see [Manual install](#install).

## Before / After

| 🗣️ Default Claude | 🦴 Sultan Skills |
|---|---|
| "This looks like it might cause an N+1 query issue, you may want to consider adding `select_related` here." | `[views.py:956] app.driver accessed in loop, no select_related — N+1 risk (static, unmeasured). Fix: select_related('driver') on the queryset.` |
| "The contrast here seems a bit low, you might want to darken the text a little for better accessibility." | `[AppButton.jsx:31] dark theme: #FFFFFF on #ECCD6E = 1.55:1, fails WCAG AA 4.5:1. Fix: theme.onPrimary token, verified 13.52:1.` |
| "I've reviewed the migration and it looks safe to me overall, though you might want to double check the lock behavior." | `Classification: additive. PostgreSQL 16 confirmed — constant-default AddField is metadata-only and avoids a table rewrite; it still needs brief ACCESS EXCLUSIVE lock acquisition.` |

The examples above illustrate the intended evidence standard. The historical verification log is separate from the release checks.

## Install

Manual install. Use a reviewed checkout or extracted release with Node.js 20 or later. Run from its root. Both entrypoints use that local copy, with no network clone. They install under CLAUDE_CONFIG_DIR or the user's .claude directory. The installer does not install into Codex.

On Windows run `powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`. On macOS or Linux run `bash install.sh`. Both call `node scripts/install.js` and accept the same options.

- The default installs 22 runtime skills and four Crew agents. No settings are changed on first install. Existing managed hook files continue to receive updates.
- Add `--hooks` to register the optional command tracker and status line. This edits settings.json. The file must be valid JSON. An unrelated status line is preserved. The session-specific badge indicates a requested slash command, without implying successful skill execution.
- Local edits or unmanaged installations that differ from the package stop the update. Inspect them before using `--backup-local`. This replaces conflicting entries and retains their previous versions under the printed private backup directory. Keep that backup private. Merge needed local changes manually.
- The installer stages files, tracks hashes in .sultan-manifest.json, and reverses completed swaps on caught errors. Concurrent installers are locked out. For a hard interruption, stop concurrent updates and inspect .sultan-stage-*/old and the lock before recovery. Preserve the affected config and restore the saved entries before retrying.
- Restart Claude Code and invoke a skill such as `/sultan-code-review`. Verify the listing and run a representative task. The installer reports the checkout revision or a local payload identifier. Test helpers for the repository are excluded from runtime bundles.

## The 22 skills

| Skill | Command | What it enforces |
|---|---|---|
| [sultan-code-review](sultan-code-review/SKILL.md) | `/sultan-code-review` | Evidence-backed P0–P3 defects, with medium confidence separated for verification; severity and confidence are separate, callers/contracts are traced beyond the diff, and skipped scope is disclosed. |
| [sultan-unit-test](sultan-unit-test/SKILL.md) | `/sultan-unit-test` | Risk-based behavior tests, deterministic async/time handling, honest unit-vs-integration classification, and real execution evidence. |
| [sultan-debug](sultan-debug/SKILL.md) | `/sultan-debug` | Ranked hypotheses, one controlled experiment at a time, distributed trace continuity, regression and negative-control verification. |
| [sultan-ui-ux](sultan-ui-ux/SKILL.md) | `/sultan-ui-ux` | Design, review, and system modes; complete state matrices, responsive interaction rules, evidence-aware critique, and accessible handoff. |
| [sultan-frontend-design](sultan-frontend-design/SKILL.md) | `/sultan-frontend-design` | One direction gate with Apple/iOS, Awwwards/editorial, motion, immersive 3D, Swiss, luxury, expressive, data-dense, accessible, and conversion modes; then a locked system, real code, adaptive fallbacks, and visual verification. Measured craft rules (OKLCH color, type, spacing, motion tokens, states), a Floor/Reflex/Finish anti-slop gate with a bundled static linter, brand-context extraction, logo design, and polish rounds. |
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
| `sultan-crew-reviewer` | Fresh-context independent diff review | Read-only / no expected-answer leakage | P0–P3 findings with evidence and separate uncertainties |

Always verify delegated results against the current source revision.

## Utility skills

- **`sultan-help`** — one-shot reference card listing every skill and command. Verifies against the real installed `sultan-*` folders before printing, never recites a stale list from memory.
- **sultan-stats** reads a verified Claude JSONL transcript. The last usage snapshot per session and message ID counts once. ID-less rows are counted individually. Explicit non-assistant records are excluded. The parser reports duplicates, malformed lines and invalid values. These totals are not a bill.

## Design philosophy

- **One skill, one job.** Each skill names the sibling skill that should handle adjacent work instead (`sultan-ui-ux` designs, `sultan-frontend` implements; `sultan-debug` fixes, `sultan-refactor` restructures).
- **Progressive disclosure.** `SKILL.md` stays short and instructional; long checklists live in separate reference files in the same folder, read only when the skill actually runs — keeps token cost low until the detail is needed.
- **Evidence over guessing.** Every flow ends in "trace/verify before reporting." A finding, fix, or design decision that hasn't been checked against real code/data is treated as a guess and discarded — never softened into a hedge ("this might be an issue").
- **Strict output contract.** Every skill defines exactly what to say when there's nothing to report and the exact shape of a finding when there is. No preamble, no restated request, no narrated investigation.

## Quality gates

Run `node scripts/check.js` in the source checkout. No model or package installation is required. It checks syntax, structure, nested references, all four routing inventories, grading, packaged commands, settings, rollback and synthetic behavioral fixtures. Windows uses Git Bash for the Bash test when available. GitHub Actions defines separate jobs on Windows and Ubuntu with Node 22 and 24.

- The 320 per-skill output cases are a catalog of expectations. The 40 paired cases in the two review disciplines include executable input and expected behavior. They cover option defaults and audit-event privacy. Legacy text cases may need human grading. An offline pass does not measure model quality.
- Dry-run inventory counts are 48 coexistence, 37 adversarial, 140 targeted triggers and 32 Azerbaijani cases. The none corpus is the six no-Sultan cases from the Azerbaijani set. A targeted negative excludes one named skill. A none case disallows any in-scope skill. Command recognition, activation and output quality have separate evidence.
- The optional Claude harness expects a native executable on PATH or SULTAN_CLAUDE_BIN. Supply a dedicated SULTAN_EVAL_API_KEY or SULTAN_EVAL_OAUTH_TOKEN through a secret manager. Never commit credentials. SULTAN_EVAL_CONFIG_DIR is a parent for disposable directories outside a personal profile. The harness copies no user credential files. A temporary configuration directory is not a security sandbox. Run in a disposable environment.
- New results go under ignored `eval-results/runs/`. Treat logs and model responses as sensitive. Review run metadata and use a new output name for each routing comparison. Legacy results, including invalidated figures in [the archive notice](eval-results/INVALIDATED.md), are historical only.

### Optional live checks

These commands call a provider and may incur costs. Run the dry run first. Compare matching model, input and provider conditions with `--delivery none` and `--delivery native`. Repeat selection checks on different prompts before drawing broader conclusions.

```sh
node scripts/run-routing-benchmark.js --corpus az --dry-run
node scripts/run-routing-benchmark.js --corpus az --repeat 3 --out az-candidate --ci
node scripts/run-security-evals.js --provider claude --delivery native --prefix fixture- --ci
node sultan-code-review/scripts/run-code-review-evals.js --provider claude --delivery native --prefix fixture- --ci
```

With `--ci`, exit 2 indicates insufficient coverage and exit 3 indicates a failed gate. Output gating requires at least 70% decided coverage, decided positive and negative cases, at least 75% strict and 85% weighted success, zero observed false positives and at most 5% observed false negatives. An empty denominator is null. Mock data cannot satisfy a release gate. Routing CI requires 95% observability and no failed observable checks. A host that expands slash commands without a Skill event can leave explicit activation unobservable. Inspect those commands separately.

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

## Folder structure

```
sultan-<name>/
  SKILL.md              — the skill definition (frontmatter: name + description, then the flow)
  agents/openai.yaml    — Codex/OpenAI UI metadata and default invocation prompt
  evals/evals.json      — output-quality and trigger/near-miss cases
  <checklist>.md         — optional reference file(s), read only when relevant
  scripts/ or hooks/    — optional deterministic helpers

.claude-plugin/
  marketplace.json      — Claude Code marketplace (one plugin: sultan-skills)
  plugin.json           — plugin manifest listing the 22 skills and 4 Crew agents
```

## License

See [LICENSE](LICENSE).
