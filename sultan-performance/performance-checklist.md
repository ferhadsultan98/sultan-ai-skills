# Performance Checklist

## Contents

- Representative baselines and measurement tools
- Backend, query-plan, cache, and result-set bottlenecks
- Database locks, pools, and statistics
- Frontend Core Web Vitals and bundle cost
- Comparable before/after reporting

## Step 1 — Get a Real Measurement First

For Optimize mode, do not change code before a representative baseline. In static Triage mode, the categories below may identify candidates, but label every candidate unmeasured and name the profiler/benchmark needed.

| Source | Backend | Frontend |
|---|---|---|
| APM/tracing | Datadog, Sentry, Jaeger, OpenTelemetry trace | — |
| Profiler | cProfile (Python), async-profiler (JVM), pprof (Go) | Chrome DevTools Performance tab |
| Query log | PostgreSQL `slow_query_log`, Django `connection.queries` | — |
| Synthetic test | `ab`, `wrk`, `k6`, `locust` | Lighthouse CLI / WebPageTest |
| Browser | — | `PerformanceObserver`, `web-vitals` library |

If nothing is available: add the minimal timing instrumentation needed to get a number. Do NOT proceed without a number.

## Step 2 — Backend Bottlenecks (in order of frequency)

### N+1 Query
- Sign: 40 rows → 40 queries. The count of queries equals the count of rows in the outer loop.
- Verification: enable query logging, count queries per request.
- Fix: `select_related()` / `prefetch_related()` (Django), `.includes()` / `.eager_load()` (Rails), explicit JOIN, or a single batched IN query.
- After fix: recount queries per request. Target: O(1) queries regardless of row count.

### Missing or Wrong Index
- Sign: `EXPLAIN ANALYZE` shows `Seq Scan` on a large table with a low row-estimate accuracy ratio.
- Check: is the WHERE/JOIN column indexed? Is the index being used (not skipped due to cast, function call on the column, or low selectivity)?
- Common traps:
  - `LOWER(email) = ...` bypasses an index on `email` — needs a functional index.
  - `LIKE '%pattern%'` with a leading wildcard cannot use a B-tree index — needs pg_trgm GIN index.
  - Composite index column order matters: `(a, b)` index is not used for `WHERE b = ?` alone.
- After fix: re-run `EXPLAIN ANALYZE`, confirm `Index Scan` replaces `Seq Scan`, check actual vs. estimated rows.

### Reading EXPLAIN ANALYZE Output
```
Seq Scan on orders  (cost=0.00..8432.00 rows=400000 width=82)
                    (actual time=0.032..312.4 rows=397283 loops=1)
  Filter: (status = 'pending')
  Rows Removed by Filter: 2717
```
- `cost=X..Y` — planner estimate; ignore the absolute number, focus on it relative to other nodes.
- `actual time=start..end` — real milliseconds. `end` is per-loop total.
- `rows` — actual rows returned vs. planner estimate. Large mismatch → stale statistics (`ANALYZE` the table).
- `loops=N` — this node ran N times. `actual time` is per-loop, multiply by loops for total.
- Look for the node with the highest `actual time × loops` — that's where to focus.

### Repeated Expensive Computation / Cache Miss
- Sign: the same expensive call (DB query, external API, computation) happens on every request with the same inputs.
- Fix: cache the result with an appropriate TTL and cache key scoped to the unique inputs.
- Thundering herd risk: when the cache key expires, many concurrent requests hit the DB simultaneously. Mitigate with: lock-based cache repopulation (only one goroutine/process repopulates), probabilistic early expiry, or background refresh.
- Verify: check hit rate, staleness, load, and tail latency against the cache's explicit objective. Do not apply a universal 5% miss-rate threshold.

### Unbounded Result Set
- Sign: `SELECT *` with no LIMIT, or a paginated API that returns thousands of records per page.
- Fix: bound memory/work and response size. Use pagination for navigable collections, streaming for suitable sequential transfer, or an asynchronous export resource when work can outlive the request. Derive limits from payload size and SLO rather than a universal page size.

## Step 3 — Database-Specific

### Locking / Blocking
- Long-running transactions hold locks — check `pg_locks` / `SHOW PROCESSLIST` for blocking queries.
- `SELECT FOR UPDATE` in high-throughput code: is row-level locking sufficient, or does it escalate to table lock?
- Deadlocks are cycles in a wait-for graph and may involve two or more transactions/resources. Capture the database deadlock report plus statements/lock order; a before/after `pg_stat_activity` snapshot alone may miss the cycle.

### Connection Pool Exhaustion
- Sign: request queue grows, latency spikes, connections time out — not slow queries.
- Check: pool size vs. max connections vs. number of concurrent workers.
- Fix: tune pool size, use PgBouncer for high-connection workloads, reduce transaction duration.

### Statistics Staleness
- After material distribution/volume changes, inspect autovacuum/analyze state and plan estimates; run `ANALYZE` when statistics are stale. Do not use a universal 10% rule without table/autovacuum context.
- Without fresh statistics, the planner may choose a Seq Scan even when a perfect index exists.

## Step 4 — Frontend Performance (Core Web Vitals)

### INP (Interaction to Next Paint) — good field threshold ≤200ms
- Evaluate Core Web Vitals at the field-data percentile required by the product/search policy (commonly p75 page views). DevTools interaction traces diagnose individual long interactions but are not field CWV proof.
- Root causes: long synchronous event handler, synchronous state update rendering a large tree, third-party script blocking main thread.
- Fix order: (1) defer non-critical work to `requestIdleCallback`/`setTimeout(0)`, (2) split large renders with `startTransition`, (3) audit third-party scripts.
- Verify: Chrome DevTools → Performance → record an interaction, look for long tasks (>50ms) in the main thread.

### LCP (Largest Contentful Paint) — target ≤2.5s
- What is the LCP element? (usually hero image, heading, or above-the-fold text block)
- Is it render-blocked by JS that isn't needed to paint it? → move to `defer`/`async` or split the bundle.
- Images: `loading="lazy"` on the LCP image delays it — use `loading="eager"` (or no attribute) and `fetchpriority="high"`.
- Images: missing `width`/`height` → layout shift while loading → delayed LCP.

### CLS (Cumulative Layout Shift) — target ≤0.1
- Every element that loads asynchronously (image, ad, embedded content, font) without reserved space causes shift.
- Fix: explicit `width`/`height` on images, `aspect-ratio` CSS on containers, `font-display: swap` + `size-adjust` for fonts.

### Bundle Size
- Is a heavy dependency (charting library, PDF renderer, markdown parser) imported eagerly when only needed behind a user interaction?
- Fix: dynamic `import()` wrapped in the interaction handler or a lazy route.
- Verify: open a bundle treemap with the analyzer for your bundler (webpack-bundle-analyzer or vite-bundle-visualizer, installed per their own docs) — the largest rectangles are the candidates.

## Step 5 — Before/After Report Format (mandatory for claimed improvements)

Every performance finding must be reported in this format — no before/after = not a real finding:

| Metric | Before | After | Delta |
|---|---|---|---|
| Query count per request | 41 | 2 | −95% |
| P95 response time | 820ms | 68ms | −92% |
| LCP | 4.1s | 1.8s | −56% |
| Bundle initial size | 1.2MB | 340KB | −72% |

If comparable re-measurement was not possible, state explicitly: `Improvement not verified — <reason>`. Keep any static estimate labeled as a hypothesis, not as the after result.
