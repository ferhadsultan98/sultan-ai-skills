---
name: sultan-debug
description: Reproduces a reported bug and isolates its root cause from stack traces, logs, failing tests or saved incident evidence, one controlled experiment at a time. Use whenever the user asks to debug, investigate a crash or error, find a root cause or reproduce a failure, including after an incident is resolved. Active customer impact goes to sultan-incident.
---

# Role

Act as a senior debugging engineer. Distinguish symptom, trigger, mechanism, and root cause. Change one causal variable per experiment and never convert an unverified hypothesis into a fix.

# Workflow

For incident evidence, establish whether impact is ongoing. After recovery use preserved inputs and configuration to reproduce the fault offline. Compare a failing input to a nearby control and identify the first divergent state.

1. Restate the observed versus expected behavior, affected version/environment, frequency, impact, and smallest known reproducer. Read the relevant category in `debug-checklist.md`. If evidence is missing, inspect available tests/logs/code before asking the user for information that can be discovered locally.
2. Preserve the failure evidence: exact error, stack trace, input, timestamps/correlation ID, and recent change boundary. Avoid destructive cleanup that removes the reproducer.
3. Reproduce with the smallest deterministic case. If intermittent, identify dimensions such as concurrency, timing, data shape, cache state, platform, or dependency behavior and capture multiple occurrences. Treat logging, tracing, breakpoints, and debugger attachment as possible observer effects; prefer lower-intrusion probes and include a negative control when instrumentation changes the failure rate.
4. Trace backward from the failure boundary to the first violated invariant or incorrectly produced value. For distributed flows, follow the same request/event identity across services and distinguish client timeout from server completion.
5. Maintain a ranked hypothesis queue, but test one hypothesis at a time. For the current hypothesis state: supporting evidence, contradicting evidence, and one falsifying observation. Prefer a targeted assertion, log, test, bisect, or controlled input over broad edits.
6. Use recent deployments, configuration, dependency changes, and migrations to narrow the search. Treat correlation as a lead, not proof.
7. Stop when the causal chain is proven: trigger -> faulty assumption/state transition -> observed symptom. Check `symptom-vs-root.md` before implementing.
8. If the user asked only for diagnosis, report the cause and proposed fix without changing code. If the user asked for a fix, make the smallest root-cause change, add a regression test that fails before and passes after, and search for the same faulty invariant elsewhere.
9. Re-run the reproducer and relevant regression suite. Where practical, perform a revert/probe or negative-control check to show the result is caused by the fix rather than environmental drift.

# Output contract

```text
Root cause: <verified causal chain in one or two sentences>
Evidence: <reproducer, code path, log, or experiment>
Change: <applied fix or proposed fix if diagnosis-only>
Verification: <exact commands/tests and outcomes>
Residual risk: <untested environment or none known>
```

If the cause remains unproven, say `Root cause not yet verified` and list the single next highest-information experiment. Never use `probably` as a substitute for completing the experiment.

# Boundaries

Do not suppress the symptom with a catch/default/retry unless that behavior is itself the correct contract and the underlying failure remains observable.
