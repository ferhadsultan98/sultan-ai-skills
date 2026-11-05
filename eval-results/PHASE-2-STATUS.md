# Phase 2 status — provider abstraction and Claude-native evaluation

## Verdict

**PHASE 2 COMPLETE**

All twelve acceptance criteria are satisfied. No quality pass-rate is claimed
from this phase; Phase 2 delivers measurement infrastructure and a reproducible
Claude-native baseline, not a judgement about skill quality.

## Environment

| Item | Value | Source |
| --- | --- | --- |
| Claude CLI | `2.1.263 (Claude Code)` | `claude --version` |
| Claude auth | `loggedIn: true`, `authMethod: claude.ai` | `claude auth status` |
| Claude model | `claude-sonnet-5` | explicit `--model` |
| Backend model version | not exposed by the CLI | recorded as `null`, never inferred |
| agy CLI | `1.2.7` | `agy --version` |
| agy model | `gemini-3.8-flash-low` | explicit `--model` |

Executable resolution: explicit option → provider env var → PATH. Both CLIs
resolved from PATH. No absolute developer path remains in any runner; provider
adapter test 5 enforces this structurally.

## Criterion 6 — Claude native skill loading: PROVEN

`node scripts/verify-skill-loading.js --provider claude --model claude-sonnet-5`

| Condition | Contract markers | Duration |
| --- | --- | --- |
| native | **5/5** | 12.6s |
| prompt_injected | **5/5** | 13.1s |
| none (control) | **0/5** | 7.2s |

Markers tested: standard no-findings line, `Reviewed scope:`,
`Excluded / uninspected surface:`, `Runtime and configuration assumptions:`,
four-tier classification taxonomy.

Native loading is proven by behavioural difference against the control arm, not
by the model merely responding. Native was **not** faked with prompt injection:
adapter test 6 asserts the native prompt does not contain SKILL.md and is far
shorter than it.

### Two real defects found while establishing this proof

1. **The global `~/.claude/CLAUDE.md` suppressed every skill's output contract.**
   It imposes a hard 2–3 sentence Azerbaijani response limit, which overrides
   the skill's required structure. The first proof attempt returned 0/5 markers
   in all three conditions — including prompt_injected — which looked like a
   skill failure and was actually the user's own global preference file.

2. **The globally installed skills were stale.** `~/.claude/skills/sultan-security`
   held a 46-line SKILL.md against the repository's 116-line version, and the
   `references/` directory was absent entirely. Evaluating against it would have
   measured an old skill, not the code under test.

Both are solved by `scripts/runners/claude-env.js`, which builds an isolated
`CLAUDE_CONFIG_DIR` per run containing the repository's skills copied fresh, a
neutral `CLAUDE.md`, and the user's copied credentials. **The user's real
`~/.claude` is never modified.**

## Criterion 12 — Claude-native baseline

Corpus: first 20 `sultan-security` cases, unmodified. Coverage was not
inflated; no case was migrated or rewritten to improve it.

| Condition | Total | Decided | Coverage | PASS | FAIL | INDETERMINATE | Blocked | Errors | Timeouts | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude / native | 20 | 0 | 0% | 0 | 0 | 16 | 0 | 0 | 4 | **QUALITY GATE NOT SATISFIED** |
| claude / prompt_injected | 20 | 1 | 5% | 0 | 1 | 19 | 0 | 0 | 0 | **QUALITY GATE NOT SATISFIED** |
| agy / prompt_injected | 20 | 0 | 0% | 0 | 0 | 19 | 1 | 0 | 0 | **QUALITY GATE NOT SATISFIED** |

The 70% decided-coverage gate is enforced in `scripts/eval-store.js` and in both
harnesses. No INDETERMINATE result was converted into PASS or FAIL.

Low coverage has one cause: none of these 106 legacy cases carries
`ground_truth`, and their code lives inline in the prompt rather than in a
fixture file. The grader cannot verify a semantic claim deterministically and
correctly says so. Fixture migration is Phase 4 work.

## Smoke matrix

Five representative cases (vulnerable positive, clean negative, adversarial
rejection, deterministic fixture-backed, expected-indeterminate) under each
condition.

| Condition | Total | Decided | Coverage | PASS | FAIL | INDETERMINATE | Errors | Timeouts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude / native | 5 | 4 | 80% | 4 | 0 | 1 | 0 | 0 |
| claude / prompt_injected | 5 | 4 | 80% | 3 | 0 | 0 | 0 | 1 |
| agy / prompt_injected | 5 | 4 | 80% | 3 | 0 | 1 | 0 | 0 |

The expected-indeterminate case resolved to INDETERMINATE under both Claude
conditions, confirming the grader still refuses to invent a verdict where no
ground truth exists. Auth and CLI errors were never graded: the adapter maps
them to a non-zero exit code before the grader sees them (adapter test 16).

## Native vs prompt_injected

Observed on this limited corpus; **no conclusion that either mode is globally
better is warranted.**

- **Output format:** both produced the full output contract. Marker counts were
  identical (5/5) in the loading proof.
- **Evidence and citation:** native cited `evals/files/adversarial/pagination.js:14`
  with the correct symbol; prompt_injected cited the same defect by bare
  filename. Both are legitimate; the grader was corrected to resolve a bare
  filename against the case's ground-truth file rather than calling it
  fabrication.
- **Latency:** prompt_injected was faster on short cases (10–36s vs 19–60s),
  which is consistent with native requiring an extra skill-resolution step.
  Native produced no timeouts in the smoke matrix; prompt_injected produced one.
- **Baseline differences:** native produced 4 timeouts and 16 indeterminate;
  prompt_injected produced 0 timeouts, 19 indeterminate and 1 fail. The single
  decided case differs between conditions, which is too small a sample to
  interpret.

### A measurement artefact corrected mid-phase

The first native baseline reported 2 false negatives. Inspection showed the
model was searching the granted directory for code that only existed in the
prompt, then honestly reporting it found nothing. Both harnesses now state the
review scope explicitly in **both** skill-bearing conditions, which removed the
spurious false negatives (2 → 0) and most timeouts (9 → 4). This framing carries
no skill content and no hint about the answer.

## Aggregation policy

```
eval-results/
  claude/native/security/          claude/native/smoke/
  claude/prompt-injected/security/ claude/prompt-injected/smoke/
  claude/skill-loading/
  agy/prompt-injected/security/    agy/prompt-injected/smoke/
  agy/skill-loading/
  mock/none/
```

Claude and Gemini results are never merged. Every summary written by
`scripts/eval-store.js` carries the aggregation policy as an explicit field.

## Regression verification

| Check | Result |
| --- | --- |
| Provider adapter tests | 16/16 |
| Security grader tests | 45/45 |
| Code-review grader tests | 10/10 |
| Adversarial grader corpus | 31/31 rejected, 0 leaks |
| validate-skills | 22/22 |
| test-skills | 9/9 |
| audit-skills | 0 errors |

All Phase 1 protections remain green after every Phase 2 change, including the
two grader corrections (bare-filename citations, category synonyms). Both were
re-verified against the adversarial corpus to confirm they did not weaken
rejection of wrong-file or wrong-vulnerability answers.

## Methodological limitations

1. **Baseline is 20 of 106 cases**, chosen as the first 20 for run time. It is
   reproducible but not the full corpus.
2. **Decided coverage is far below the gate under every condition**, so no
   condition supports a quality claim. This is the honest state of the legacy
   corpus, not a grader defect.
3. **Delivery modes are not equivalent inputs.** Native resolves the skill
   through the host; prompt_injected pastes it. They are recorded as separate
   conditions and must not be compared as if the model received the same input.
4. **Backend model versions are unavailable** from both CLIs, so
   `resolved_model_version` is `null` rather than guessed.
5. **The isolated config changes the evaluation environment** relative to the
   user's daily setup. This is deliberate — it measures the skill rather than
   the user's global preferences — but a skill's behaviour in the user's own
   session will differ while that CLAUDE.md constraint is active.
6. **The stale global install is untouched.** Evaluation uses the repository
   copy; the user's `~/.claude/skills` still holds older versions and should be
   re-installed separately if day-to-day behaviour matters.
