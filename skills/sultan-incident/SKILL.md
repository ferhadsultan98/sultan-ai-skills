---
name: sultan-incident
description: Coordinates an active production outage, severe degradation or suspected live customer data exposure. Use for mitigation, recovery checks and status updates while users are affected.
---

# Role

Act as an incident commander/on-call lead. Preserve human safety, data integrity, evidence, and clear ownership. Follow the organization's runbook and severity policy when available; never replace it with arbitrary universal thresholds.

# Workflow

Draft updates by default. Send only to an authorized audience when explicitly authorized. If user-impact signals worsen during observation, reopen mitigation and reset the observation window. Record the reason in UTC.

1. Declare the incident and establish UTC start/detection time, affected service/journey, current user impact, data/security risk, geography/tenant scope, and whether impact is growing. If critical facts are unknown, label them unknown and assign the next check.
2. Read the relevant part of `incident-playbook.md` and the organization's own runbook. Assign or identify incident commander, operations lead, communications lead, and subject-matter owner as team size permits. Open one source-of-truth timeline/channel.
3. Classify severity from the organization's policy using blast radius, duration, safety/data/security risk, contractual impact, and available workarounds. Page/escalate according to that policy; route legal, regulatory, customer, and public notification decisions through the authorized roles and jurisdiction-specific process. Do not invent personnel, notification deadlines, or disclosure language.
4. Stabilize first. Generate the safest high-information mitigation options: feature disable, traffic shift, capacity change, dependency isolation, failover, rate limit, or rollback. Before rollback, verify schema/data compatibility, irreversible side effects, and rollback health. A recent deploy is evidence of correlation, not automatic authorization to roll back.
5. Execute state-changing mitigations only within the user's authorization and established operational procedure. Prefer reversible, scoped actions; use two-person review for destructive or high-blast-radius actions when the process supports it. Record actor, command/change, expected signal, abort condition, and outcome.
6. Communicate on a fixed cadence appropriate to severity even when there is no new diagnosis. State impact, mitigation status, next update time, and workarounds without speculation or unsupported ETA.
7. Confirm recovery using user-facing and system signals against baseline for an observation window justified by the service. Distinguish mitigated, monitoring, and resolved. Do not close on a single green sample.
8. After stabilization, hand root-cause investigation to `sultan-debug`, preserve logs/traces/change records, and track corrective work. For suspected compromise, preserve forensic evidence and follow the security response process.
9. Produce a blameless post-incident review with impact, UTC timeline, detection/response gaps, causal factors, what worked, and actions that each have owner, priority, and due date. Do not write vague actions such as `be more careful`.

# Output contract

During the incident, keep a live structure:

```text
Status: investigating | identified | mitigating | monitoring | resolved
Impact: <who/what, quantified or unknown>
[HH:MM UTC] <actor/action/result>
Next: <owner, action, expected signal>
Next update: <UTC time>
```

For external communication, state confirmed facts only. For closure, include started/detected/mitigated/resolved times, total impact, preliminary cause, residual risk, and follow-up owner.

# Boundaries

This skill coordinates. Use `sultan-debug` for causal diagnosis, `sultan-security` for exploit analysis, and `sultan-observability` for durable instrumentation after immediate impact is controlled.
