# Phase 3 status — native skill-routing benchmark

> **Correction, 2026-12-23:** most misses below are cases with no code attached, where Claude asked for the input. See the [re-measurement](ROUTING-REMEASURE-2026-12-23.md) before relying on the conclusions about descriptions.
>
> Historical snapshot. See README.md for the current test commands and limitations. The selection counts below were recomputed from frozen records.

## Verdict

**PHASE 3 INCOMPLETE**

The 76-vs-22 confound is resolved and both baselines are frozen. Three
completion criteria remain: the adversarial suite, the trigger suite and the
expected-none suite are built or specified but not executed.

## 1. Where the 54 extra skills come from

The session reported 76 selectable entries, not 22. Captured directly from the
runtime `init` event:

| Source | Count | Removable? |
| --- | --- | --- |
| Sultan skills (isolated config) | 22 | n/a — these are under test |
| Claude CLI commands (`/config`, `/model`, `/clear`, …) | ~37 | No — built into the binary |
| Bundled content skills (`artifact-design`, `dataviz`, `code-review`, `security-review`, `debug`, `deep-research`, …) | ~17 | Not removable, but **blockable** |

The isolated `CLAUDE_CONFIG_DIR` contains only the 22 Sultan skills — verified
by listing it. The rest ship inside the Claude Code binary. There is no flag
that removes them; `--disable-slash-commands` disables *all* skills including
the Sultan set.

**A true 22-only condition is therefore not achievable**, and none is claimed.
The closest achievable approximation blocks the 17 content-producing bundled
skills at the tool layer with `--disallowed-tools "Skill(name)"`. The CLI's own
commands are left alone: the model never selects them as task skills.

### A measurement defect this exposed

`--disallowed-tools` does not stop the model from *selecting* a blocked skill —
it lets the selection happen and then denies it, emitting
`system/permission_denied` with the tool-use id. The first clean run therefore
still showed `artifact-design` as "loaded" three times.

The observer now correlates each `Skill` tool-use id against denial events and
reports refused selections separately as `denied`. After the fix the clean
condition shows **zero** collisions. Test 5a covers this.

## 2. Frozen conditions

Both are preserved; neither overwrites the other.

| Condition | Path | Competing set |
| --- | --- | --- |
| **76-skill ecosystem** | `FROZEN-baseline-*` | 22 Sultan + all bundled |
| **Bundled-blocked** | `FROZEN-sultan22-*` | 22 Sultan, 17 bundled content skills blocked |

Same model (`claude-sonnet-5`), CLI (`2.1.263`), queries, framing, timeout,
observer, grader and skill descriptions. The only independent variable is the
competing inventory.

## 3. Paired comparison

| Outcome | Default | Bundled blocked | Change |
| --- | ---: | ---: | ---: |
| CORRECT_PRIMARY | 28 | 31 | 3 |
| MISSED_ROUTE | 18 | 17 | -1 |
| MISROUTE | 1 | 0 | -1 |
| COLLISION | 1 | 0 | -1 |

### Per-case movement

| | Count |
| --- | --- |
| Identical outcome | **39** |
| Improved | 6 |
| Regressed | 3 |

```
IMPROVED   debug-after-incident              MISSED_ROUTE -> CORRECT_PRIMARY
IMPROVED   frontend-over-design              MISSED_ROUTE -> CORRECT_PRIMARY
IMPROVED   performance-over-frontend         MISSED_ROUTE -> CORRECT_PRIMARY
IMPROVED   performance-profile-n-plus-one    MISSED_ROUTE -> CORRECT_PRIMARY
IMPROVED   unit-over-debug                   MISSED_ROUTE -> CORRECT_PRIMARY
IMPROVED   frontend-design-landing-scratch   COLLISION    -> CORRECT_PRIMARY
REGRESSED  a11y-over-visual                  CORRECT_PRIMARY -> MISSED_ROUTE
REGRESSED  a11y-screen-reader-modal-audit    CORRECT_PRIMARY -> MISSED_ROUTE
REGRESSED  unit-test-flaky-async-fix         CORRECT_PRIMARY -> MISSED_ROUTE
```

Three cases moved the *wrong* way under a strictly easier condition, which
places a floor on how much of the ±6pp movement is real signal.

## 4. The answer to the Phase 3 question

**Both effects exist, and activation failure dominates.**

| Category | Count | Meaning |
| --- | --- | --- |
| **SULTAN_ACTIVATION_FAILURE** | **14** | Fails in both conditions — intrinsic to the description or query |
| COMPETITION_SUPPRESSION | 5 | Fails only with bundled skills present |
| STOCHASTIC_ACTIVATION | 3 | Flipped direction between conditions |
| EXTERNAL_COLLISION | 1 | A bundled skill co-loaded |

The 14 intrinsic failures:

```
crew-explicit                      review-over-security
debug-saved-stacktrace-reproduce   review-pr-test-gaps
docs-after-decision                review-small-auth-diff
frontend-implement-figma-approved  security-ai-agent-tool-audit
help-routing                       security-static-crypto-review
refactor-decouple-spaghetti-class  security-supply-chain-cve
refactor-extract-method-dedup      uiux-state-matrix-specification
```

Removing every removable competitor recovered 5 cases. **14 remain, and they
cluster by skill**, which is the signature of description phrasing rather than
inventory size.

### Per-skill activation, clean condition

| Skill | Correct/Total |
| --- | --- |
| sultan-architecture, frontend-design, incident | 3/3 |
| sultan-db-migration, observability, performance | 2/2 |
| sultan-api-design, data-pipeline, git-commit, research, stats | 1/1 |
| sultan-frontend | 3/4 |
| sultan-ui-ux | 3/4 |
| sultan-debug | 1/2 |
| sultan-unit-test | 1/2 |
| **sultan-refactor** | **1/3** |
| **sultan-security** | **2/5** |
| **sultan-code-review** | **0/3** |
| **sultan-a11y** | **0/2** |
| **sultan-crew, docs, help** | **0/1** |

Eleven of 22 skills activate on every case. The failures are concentrated, not
diffuse.

## 5. Stability subset

6 cases × 3 repetitions, ecosystem condition.

| Case | Expected | Correct | Stability | Distribution |
| --- | --- | --- | --- | --- |
| review-over-security | code-review | **0/3** | STABLE | (none) 3/3 |
| refactor-extract-method-dedup | refactor | **0/3** | STABLE | (none) 3/3 |
| frontend-design-landing-scratch | frontend-design | 0/3 | STABLE | frontend-design + artifact-design 3/3 |
| debug-after-incident | debug | 1/3 | UNSTABLE | (none) 2/3, debug 1/3 |
| security-static-crypto-review | security | 1/3 | UNSTABLE | (none) 2/3, security 1/3 |
| uiux-state-matrix-specification | ui-ux | 0/3 | UNSTABLE | frontend 1/3, artifact-design+diagramming 1/3, (none) 1/3 |

`review-over-security` and `refactor-extract-method-dedup` fail 3/3
deterministically **and** fail in the clean condition. Those two are the
highest-confidence description defects in the corpus.

## 6. Interpretation

Applying the rule set before measuring:

> If the clean condition leaves code-review, performance, refactor, security
> mostly unchanged → investigate activation strength, not collision wording.

- `sultan-performance` **recovered fully** (0/2 → 2/2) — competition suppression.
- `sultan-code-review` **unchanged at 0/3**.
- `sultan-refactor` **unchanged at 1/3**.
- `sultan-security` **unchanged at 2/5**.

So: **stop pursuing collision wording; investigate activation strength.** The
theoretical collision pairs (architecture↔api-design, architecture↔docs,
debug↔code-review, refactor↔code-review, research↔specialists,
data-pipeline↔db-migration) produced **zero** observed instances in either
condition across 96 executed cases.

## 7. Pending suites

| Suite | State |
| --- | --- |
| 37-case adversarial | Built (`evals/routing-adversarial.json`), **not executed** |
| 140-case trigger | Loader implemented, dry-runs, **not executed** |
| Expected-none | **Not built** — criterion 6 blocked |

## 8. Proposed remediation — not applied

No description has been changed.

### R1. Evidence-backed, highest confidence

**sultan-code-review** — 0/3 in both conditions, 3/3 deterministic across
repetitions. The three failing queries are ordinary review requests. Nothing
else is loaded instead; Claude answers from base capability.

**sultan-refactor** — 1/3 in both conditions, deterministic on
`refactor-extract-method-dedup`.

Both need investigation of *why* the description does not trigger before any
rewording. The cause is not yet identified, so no wording is proposed.

### R2. Evidence-backed, medium confidence

**sultan-security** — 2/5 in both conditions. Three distinct sub-domains
(supply chain, AI agents, static crypto) all failed to activate, which suggests
the description covers breadth at the cost of trigger strength.

**sultan-a11y** — 2/2 in the ecosystem condition, 0/2 in the clean one. The
direction is wrong for a competition explanation; more repetitions are needed
before concluding anything.

### R3. Not actionable yet

**sultan-ui-ux** — the Phase 3 draft proposed a wording change. Withdrawn: the
case is unstable (3 different outcomes in 3 runs) and the misroute to
`sultan-frontend` did not recur in the clean condition. One observation is not
grounds for editing a description.

## Regression verification

| Check | Result |
| --- | --- |
| Routing infrastructure tests | **21/21** (Test 5a added) |
| Provider adapter tests | 16/16 |
| Security grader tests | 45/45 |
| Code-review grader tests | 10/10 |
| Adversarial grader corpus | 31/31 rejected, 0 leaks |
| validate-skills | 22/22 |
| test-skills | 9/9 |
| audit-skills | 0 errors |

## Completion criteria

| # | Criterion | Status |
| --- | --- | --- |
| 1 | Routing invokes a real model | MET |
| 2 | Claude native is authoritative | MET |
| 3 | All 22 skills compete | **MET with caveat** — bundled skills proven unremovable; both conditions measured and frozen |
| 4 | Selection objectively observable | MET — native trace, denial-corrected, 100% coverage |
| 5 | Immutable baseline for the 48 cases | MET — two frozen conditions |
| 6 | False triggers measured | **NOT MET** — no `none` cases exist |
| 7 | `must_not_select` collisions measured | MET |
| 8 | Multi-skill composition supported | MET |
| 9 | 22×22 confusion matrix | MET |
| 10 | Trigger_evals executed | **NOT MET** |
| 11 | Adversarial cases executed | **NOT MET** — 37 built |
| 12 | Stability subset repeated | MET |
| 13 | No description optimised before baseline | MET |
| 14 | Phase 1/2 protections green | MET |

## Remaining blockers

1. Execute the 37-case adversarial suite under the bundled-blocked condition.
2. Execute the 140-case trigger suite, reported per skill.
3. Build and execute an expected-none suite so false-trigger rate exists.

## Methodological limitations

1. **Single run per case in both baselines.** Three cases regressed under a
   strictly easier condition, so per-case results are indicative, not definitive.
2. **The scope framing is part of the measurement.** Its wording demonstrably
   moves the result (45.8% vs 58.3% for two phrasings). It is fixed and
   identical across cases, but it is not a neutral zero.
3. **No true Sultan-only condition exists.** Bundled skills are blocked at the
   tool layer, not removed; the model still sees them and can still select them.
4. **Sonnet 5 only.**
5. **The `none` category is untested**, so nothing is known about whether Sultan
   skills over-trigger on out-of-scope prompts.
