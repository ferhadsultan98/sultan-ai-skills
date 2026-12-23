# Routing re-measurement, 2026-12-23

The same 48 coexistence cases as [Phase 3](PHASE-3-STATUS.md), run once each after 11 skill descriptions were rewritten in `8729f9a`.

## Result

| Group | Before | After | Cases |
| --- | ---: | ---: | ---: |
| Skills with a rewritten description (11) | 11 | 12 | 28 |
| Skills with an unchanged description (11) | 17 | 13 | 20 |
| All | 28 | 25 | 48 |

All 23 failures were missed routes. There were no misroutes, collisions, errors or timeouts. Code review stayed at 0/3 and refactor went from 1/3 to 0/3.

**This does not show that the rewrite helped.** Ten cases improved and thirteen got worse.

## The cases themselves are a problem

Many cases ask for work on code, a diff or a stack trace that the prompt does not contain. Reading the replies by hand, 15 of the 18 misses in the Phase 3 default run and 15 of the 23 misses here are Claude asking for the missing input. A skill has nothing to work on at that point, so these cases do not measure description strength. The Phase 3 reading that the misses point to description phrasing is not supported.

The next version of the corpus needs real input attached to each case.

## Differences from Phase 3

- Claude Code 2.1.355 instead of 2.1.263, with a different set of bundled skills. The model is `claude-sonnet-5` in both.
- The skills were installed as project skills with only project settings loaded. Phase 3 used an isolated profile, but several of its replies are in Azerbaijani and very short, which suggests that the maintainer's personal instructions were loaded.
- One run per case. The unchanged skills moved by four cases, so differences of that size are noise or come from the environment.

Raw records: [REMEASURE-2026-12-23-results.jsonl](claude/native/routing/REMEASURE-2026-12-23-results.jsonl).
