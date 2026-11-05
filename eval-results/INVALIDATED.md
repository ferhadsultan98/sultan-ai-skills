# Invalidated historical eval metrics

The pass-rate metrics produced before the Phase 1 grader rebuild are **not
quality evidence** and must not be cited. They were produced by a grader that
accepted keyword stuffing.

## What was wrong

The previous graders scored assertions by keyword overlap and fell back to
accepting anything they did not recognise:

- `scripts/security-grader.js` — unconditional `passed = true` for unhandled
  adversarial and regression assertions; a 25% keyword-overlap threshold for
  everything else.
- `sultan-code-review/scripts/code-review-grader.js` — the same two mechanisms.
- Untyped eval cases produced an empty assertion set, so
  `assertionsPassed === assertionsTotal` evaluated as `0 === 0` and returned PASS.

Measured effect: of 31 adversarial grader executions that must all be rejected,
**27 were accepted** (grader credibility 12.9%). See
`grader-baseline-before.json`.

## Metric status

| Metric | File | Status |
| --- | --- | --- |
| `strict_pass_rate_pct: 95.3` | `latest-summary.json` | **Invalid** — a direct function of the accepting grader |
| `weighted_score_pct: 96.2` | `latest-summary.json` | **Invalid** — same basis |
| `severity_accuracy: 100%` | `variance-audit-summary.json` | **Invalid** — no ground truth existed to compare against |
| `classification_accuracy: 100%` | `variance-audit-summary.json` | **Invalid** — same basis |
| `fnr: 0%` | `variance-audit-summary.json` | **Invalid** — false negatives were only detected via a no-findings declaration |
| `fpr: 0%` | `variance-audit-summary.json` | **Weak** — the detection logic was real but required Critical/High severity |
| `blocked` / `timeout` / `error` counts | all | **Valid** — process-level, independent of grading semantics |
| `duration_ms` | all | **Valid** — measurement, not judgement |
| `is_stable` across 3 runs | `consistency-matrix.json` | **Valid but narrow** — proves output repeatability, not correctness |
| A/B skill-loading matrix | `skill-loading-proof.json` | **Valid for the model tested** — Gemini only |

## Additional limitation

Every historical run used `gemini-3.8-flash-low` through `agy-cli`, while these
skills target Claude Code. Those results are a portability signal, not a
Claude-native baseline, and must never be merged into one pass rate.

## Replacement

- `grader-baseline-before.json` — adversarial corpus against the old graders (27/31 wrongly accepted).
- `grader-baseline-after.json` — adversarial corpus against the rebuilt graders (0/31 wrongly accepted).

No new quality pass-rate is claimed from Phase 1. Phase 1 establishes that the
grader can reject bad answers; it does not measure how good the skills are.
