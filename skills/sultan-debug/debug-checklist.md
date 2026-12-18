# Debug Checklist

## Before Forming a Hypothesis

- Do you have the exact reproduction? (input + conditions + error message / stack trace)
- Is the bug consistent or intermittent? If intermittent → suspect timing/race before logic.
- Is the stack trace read bottom-up? The first frame shows *where* it crashed, not *why*.
- Is there a recent change (deploy, config change, dependency bump, data migration) that correlates with when the bug first appeared? Correlation is a hypothesis, not a root cause — but it dramatically narrows the search space.

## Hypothesis Quality Check

Before acting on any hypothesis, ask:
- Can I state it as a falsifiable sentence? ("X is null because Y never sets it when Z happens")
- What evidence would prove this wrong? (If you can't name any, you haven't verified — you've assumed.)
- Is there a simpler explanation I'm ignoring? (Occam's razor — prefer the explanation requiring fewest unknown moving parts)

## Common Root-Cause Categories (check in order of frequency)

### Logic Errors
- Off-by-one: loop bound, array index, pagination offset, date range (is the end inclusive or exclusive?)
- Wrong operator precedence: `a || b && c` evaluates as `a || (b && c)` — use explicit parens
- Implicit type coercion: `"5" == 5` is true in JS; `0 == False` is true in Python
- Early return that drops the rest of the function silently

### Null / Missing Data
- Assuming a value exists without checking — trace *where* the value is first created and under what condition it can be absent
- Default value masking the actual problem (`x = x or 0` hides why x was None)
- ORM lazy-loading returning an empty queryset that looks truthy

### Async / Timing
- Two coroutines/threads modifying shared state without a lock — reproduce by adding artificial delay between steps
- Promise not awaited — the function returns before the async operation completes
- Retry logic creating duplicates instead of idempotent writes
- Cache returning stale data because TTL wasn't set or invalidation was missed

### Distributed Systems
- Does the request have a trace/correlation ID? Follow it across service boundaries before concluding the failure is in the service you're looking at.
- Is a downstream service returning a non-2xx that's being silently swallowed upstream?
- Timeouts: is the request timing out client-side before the server finishes, making the server work look complete while the client sees failure?
- Clock skew between services — timestamps that look sequential may be out of order across nodes

### State / Data
- Stale state from a previous request/session being reused — clear the cache/session and retry
- Database read replica lag — a write is confirmed but a subsequent read hits a replica that hasn't caught up
- Migration applied to dev but not production, or vice versa

### Environment
- "Works on my machine" → check: Python/Node/DB version, env vars, file permissions, OS-specific path separators
- Dependency version pinned locally but floating in CI/production
- Test data that doesn't reflect production data shape (null fields, encoding, timezone)

## Confirming the Root Cause (before writing the fix)

1. Can you make the bug appear and disappear by introducing and removing exactly one change?
2. If you revert your fix, does the exact original bug come back? (→ root cause confirmed)
3. Does the same mistaken assumption exist elsewhere? (Grep for it — one bad assumption usually produces multiple bugs)

## After the Fix

- Does the fix change behavior in any other code path? (Grep for all callers of the changed function)
- Is there a test that would have caught this? Write it now, before closing — a bug with no regression test will be reintroduced.
- Is the fix documented? If the root cause was non-obvious (e.g. a subtle race condition), a comment explaining *why* the fix works saves the next reader from removing it thinking it's redundant.
