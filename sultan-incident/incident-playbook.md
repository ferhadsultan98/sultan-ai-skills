# Incident Playbook

## Severity Classification

| Severity | Definition | Response time | Wake people up? |
|---|---|---|---|
| SEV-1 | Total service outage, data loss, security breach, payment failure | Immediate | Yes, 24/7 |
| SEV-2 | Partial outage >5min, >10% users affected, major feature broken | <15 min | Yes, 24/7 |
| SEV-3 | Minor degradation, <5% users, workaround exists | <4 hours | Business hours only |
| SEV-4 | Cosmetic issue, single-user report, no data impact | Next sprint | No |

---

## Mitigation Options (fastest to slowest — try in order)

### 1. Rollback Last Deploy (2–5 min)
**When**: A recent deploy (within ~2 hours) correlates with when the issue started.
**Risk**: Low — reverting to a known-good version.
**How**:
```bash
# Most CI/CD platforms:
git revert HEAD --no-edit && git push
# Or trigger the previous build in your CD pipeline
# Or Kubernetes: kubectl rollout undo deployment/<name>
```
**Verify**: Check metrics 2–3 minutes after rollback. If not recovering, the deploy may not be the cause — proceed to next option.

### 2. Feature Flag Off (1–2 min)
**When**: The failing behavior is behind a feature flag that can be toggled.
**Risk**: Minimal — doesn't change code, only configuration.
**How**: Toggle off in LaunchDarkly, Flipt, or your feature flag system.
**Verify**: Confirm the flag is off across all instances (check flag state in the dashboard + spot-check in logs).

### 3. Scale Out (3–5 min)
**When**: Latency is high, CPU/memory is saturated, but the service is functionally correct.
**Risk**: Low — adds capacity, doesn't change behavior.
**How**: Increase replica count, trigger auto-scaling, or temporarily raise HPA max.
**Verify**: Watch CPU/memory normalize, then watch P95 latency recover.

### 4. Circuit Breaker / Degraded Mode (5–10 min)
**When**: A specific downstream dependency (external API, DB, cache) is failing and causing cascading failures upstream.
**Risk**: Medium — you're disabling functionality, not fixing the root cause. Users will see degraded experience.
**How**: Enable the circuit breaker for the failing dependency (if implemented), or deploy a temporary fallback (empty cache, cached stale response, "service unavailable" for the specific feature).
**Verify**: Confirm the upstream service has stopped cascading the error. Monitor the downstream dependency separately.

### 5. Traffic Shift (5–10 min)
**When**: One deployment environment or region is healthy, the other is not.
**Risk**: Low-medium — all traffic goes to one region, which may not handle the full load.
**How**: Update the load balancer weights, shift traffic away from the failing region/AZ.
**Verify**: Confirm the healthy region is handling the traffic increase without its own latency spike.

### 6. Database Connection / Query Kill (5–10 min)
**When**: A long-running query or connection pool exhaustion is blocking all other queries.
**Risk**: Medium — killing a query may leave partial state, but blocking state is usually worse.
**How**:
```sql
-- PostgreSQL: find and kill blocking queries
SELECT pid, query, state, wait_event, now() - query_start as duration
FROM pg_stat_activity
WHERE state != 'idle' AND query_start < now() - interval '30 seconds'
ORDER BY duration DESC;

SELECT pg_terminate_backend(<pid>); -- terminate specific query
```
**Verify**: Check `pg_stat_activity` — blocking queries should clear, new queries should complete.

---

## Communication Templates

### Initial Acknowledgment (post within 5 min of paging)
```
[INCIDENT SEV-X] <brief description>
Status: Investigating
Started: <HH:MM UTC>
Impacted: <what is broken / who is affected>
On-call: @<name>
Next update: in 15 min or when status changes
```

### Mitigation Announcement
```
[INCIDENT SEV-X] <title>
Status: Mitigated (monitoring)
Mitigation: <what was done, e.g. "rolled back payments-service to v2.3.0">
Impact duration: <started> → <mitigated> (~N minutes)
Root cause: Under investigation
Next update: Postmortem within 24h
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
