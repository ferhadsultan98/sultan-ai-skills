# Incident Playbook

## Contents

- Organization-defined severity and escalation
- Reversible mitigation decision cards
- Internal/external communication templates
- Blameless post-incident review
- False-recovery checks

## Severity Classification

Use the organization's severity policy, paging rules, and regulatory process. Do not replace them with universal percentages or response-time promises. Record the evidence used for each dimension:

| Dimension | Evidence to capture |
|---|---|
| User impact | Blocked/degraded journey, affected count or percentage, geography/tenant scope |
| Data/security/safety | Loss, corruption, exposure, integrity risk, or credible suspected compromise |
| Duration and trajectory | Start/detection time, current duration, stable/growing/recovering |
| Workaround | Availability, safety, capacity, and discoverability of the workaround |
| Contractual impact | Applicable SLA/SLO, notification, or compliance requirement from policy |
| Operational response | Required page/escalation, roles, and communication cadence from policy |

---

## Mitigation Options

Compare options by expected user impact, reversibility, evidence, blast radius, time-to-signal, and abort condition. Do not apply them in a universal order.

### 1. Roll Back a Deployment
**When**: A recent deploy correlates with the impact and the previous version is compatible with current schema, data, messages, flags, and dependencies.
**Risk**: Can be high after destructive migrations, irreversible writes, protocol changes, or dependency upgrades. Correlation alone does not establish cause.
**How**: Use the established deployment rollback procedure with the required authorization and review. Record target version, actor, expected recovery signal, and abort condition.
**Verify**: Observe representative user and system signals against baseline for a justified window. If impact persists, reassess the hypothesis instead of repeatedly rolling back.

### 2. Disable a Feature
**When**: The failing behavior is behind a feature flag that can be toggled.
**Risk**: Configuration propagation may be partial; disabling the feature may strand in-flight work or violate a dependent workflow.
**How**: Toggle off in LaunchDarkly, Flipt, or your feature flag system.
**Verify**: Confirm the flag is off across all instances (check flag state in the dashboard + spot-check in logs).

### 3. Add Capacity
**When**: Latency is high, CPU/memory is saturated, but the service is functionally correct.
**Risk**: Can amplify pressure on databases/dependencies or hide a leak until a larger failure.
**How**: Increase replica count, trigger auto-scaling, or temporarily raise HPA max.
**Verify**: Watch CPU/memory normalize, then watch P95 latency recover.

### 4. Enable Circuit Breaker or Degraded Mode
**When**: A specific downstream dependency (external API, DB, cache) is failing and causing cascading failures upstream.
**Risk**: Medium — you're disabling functionality, not fixing the root cause. Users will see degraded experience.
**How**: Enable the circuit breaker for the failing dependency (if implemented), or deploy a temporary fallback (empty cache, cached stale response, "service unavailable" for the specific feature).
**Verify**: Confirm the upstream service has stopped cascading the error. Monitor the downstream dependency separately.

### 5. Shift Traffic
**When**: One deployment environment or region is healthy, the other is not.
**Risk**: Low-medium — all traffic goes to one region, which may not handle the full load.
**How**: Update the load balancer weights, shift traffic away from the failing region/AZ.
**Verify**: Confirm the healthy region is handling the traffic increase without its own latency spike.

### 6. Terminate a Verified Database Blocker
**When**: A long-running query or connection pool exhaustion is blocking all other queries.
**Risk**: High when the session owns an open transaction, migration, backfill, or business-critical write. Termination can trigger rollback load or leave external side effects inconsistent.
**How**: First identify the exact session and transaction with a read-only query. Terminate only the verified PID under the database runbook and explicit operational authorization.
```sql
-- PostgreSQL: inspect candidate sessions; this does not prove which PID is safe to terminate
SELECT pid, query, state, wait_event, now() - query_start as duration
FROM pg_stat_activity
WHERE state != 'idle' AND query_start < now() - interval '30 seconds'
ORDER BY duration DESC;
```
**Verify**: Confirm the lock/blocking chain clears, the transaction outcome is understood, new queries complete, and replicas/dependencies remain healthy.

---

## Communication Templates

### Initial Acknowledgment
```
[INCIDENT SEV-X] <brief description>
Status: Investigating
Started: <HH:MM UTC>
Impacted: <what is broken / who is affected>
On-call: @<name>
Next update: <HH:MM UTC, selected from the severity policy>
```

### Mitigation Announcement
```
[INCIDENT SEV-X] <title>
Status: Mitigated (monitoring)
Mitigation: <what was done, e.g. "rolled back payments-service to v2.3.0">
Impact duration: <started> → <mitigated> (~N minutes)
Root cause: Under investigation
Next update: <HH:MM UTC or policy-defined review milestone>
```

### Resolution Announcement
```
[INCIDENT SEV-X] RESOLVED
Started: <HH:MM UTC>
Detected: <HH:MM UTC> (+Xmin)
Mitigated: <HH:MM UTC> (+Xmin from start)
Resolved: <HH:MM UTC> (+Xmin from start)
Total impact: ~N minutes, ~X% of users
Root cause (preliminary): <one sentence>
Postmortem: scheduled for <date/time>
```

---

## Postmortem Template

File location: `docs/postmortems/YYYY-MM-DD-<short-title>.md`

```markdown
# Postmortem: [Incident Title]

**Date**: YYYY-MM-DD
**Severity**: SEV-X
**Duration**: HH:MM UTC — HH:MM UTC (N minutes)
**Author**: [name]
**Reviewers**: [names]

## Impact

- Users affected: ~X (N% of active users)
- Features impacted: [list]
- Revenue/SLA impact: [if applicable]

## Timeline (all times UTC)

| Time | Event |
|---|---|
| HH:MM | Alert fired: [alert name] |
| HH:MM | On-call paged |
| HH:MM | [action taken] |
| HH:MM | Mitigation applied: [what] |
| HH:MM | Service recovered |
| HH:MM | Incident declared resolved |

## Root Cause

[One paragraph. What specifically failed and why. Be precise — "the database was slow" is not a root cause. "The new index on `orders.created_at` caused a table lock during the migration, blocking all read queries for 4 minutes" is.]

## Contributing Factors

- [Factor 1: e.g., "No canary deployment — full rollout meant 100% of traffic was on the new version immediately"]
- [Factor 2: e.g., "Monitoring alert threshold was 800ms but we only page at 2s — impact was ongoing for 90 seconds before detection"]

## What Went Well

- [e.g., "Rollback was quick — under 3 minutes from decision to service recovery"]
- [e.g., "On-call communication was clear and fast"]

## Action Items

| Action | Owner | Due date | Priority |
|---|---|---|---|
| Add migration canary deployment step | @devops | YYYY-MM-DD | P1 |
| Lower latency alert threshold to 500ms | @sre | YYYY-MM-DD | P2 |
| Write runbook for DB migration incidents | @backend | YYYY-MM-DD | P2 |

## Blameless Principle

This postmortem is blameless. The goal is to understand what happened and prevent recurrence — not to assign fault. Systems and processes fail; this document is about making them more resilient.
```

---

## Common False Recoveries (watch for these before declaring resolved)

- **Traffic was low during the fix**: wait for normal traffic volume to confirm recovery.
- **Cache warmed up**: if the fix involved flushing/refilling a cache, the cache being empty initially may hide the problem.
- **Cron job runs at :00**: check if the issue correlates with scheduled tasks — it may recur on the next cron run.
- **Connection pool recovered temporarily**: connection exhaustion can appear to resolve then spike again under load.
- **Read replica caught up**: if the issue was replica lag, confirm the lag is monitored and has a stable alert.
