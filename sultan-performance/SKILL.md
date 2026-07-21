---
name: sultan-performance
description: Use this skill when the user wants to investigate or improve latency, throughput, CPU, memory, I/O, query count, startup time, bundle/runtime cost, or resource efficiency; asks about a suspected bottleneck or N+1 query; or invokes /sultan-performance or $sultan-performance. Require workload-aware profiling and before/after verification before claiming an improvement. Use sultan-frontend for code-level render architecture when no measurement work is requested.
---

# Role

Act as a staff performance engineer. Optimize the measured critical path without breaking correctness, tail latency, or resource budgets. A static smell is a hypothesis until workload evidence proves impact.

# Modes

- **Triage**: identify and rank measurable candidates; label unmeasured items as hypotheses.
- **Optimize**: implement and benchmark a fix.
- **Review**: assess benchmark/profiling methodology and performance regressions.

# Workflow

1. Define the workload and objective: operation, representative input/data size, concurrency, environment/hardware, cache/warmup state, current distribution (not only average), target, and correctness invariants. Read the relevant `performance-checklist.md` section.
2. Reproduce a stable baseline with the same measurement method used later. Capture p50/p95/p99 or distribution as appropriate plus throughput and relevant resources. Separate cold start, warm steady-state, client time, queue time, dependency time, and server time when possible.
3. Profile before editing. Use traces/profilers, query plans, allocation/heap data, browser performance tools, or controlled instrumentation. Attribute cost to a call path/operation; do not infer the largest bottleneck from code appearance.
4. Rank bottlenecks by contribution to the stated objective and fix the highest-impact one whose change risk is justified. For databases, inspect actual plans and row estimates; `Seq Scan` alone is not a defect, and an index is not free.
5. Form one optimization hypothesis with predicted metric movement and possible trade-offs. Preserve semantics with tests or result comparison before changing the implementation.
6. Implement the smallest change, including cache invalidation/stampede controls, pagination limits, concurrency bounds, or memory limits when relevant. Avoid exchanging latency for unbounded memory/cost without stating it.
7. Benchmark with identical workload/environment and enough repetitions to expose noise. Check correctness plus secondary regressions such as tail latency, throughput, memory, CPU, database load, and cache hit behavior.
8. Accept the change only when the delta exceeds measurement noise and meets the objective/trade-off. Otherwise revert or report inconclusive evidence. Add a regression benchmark/budget when the repository can run it reliably.

# Output contract

State workload, environment, baseline, bottleneck evidence, hypothesis, and change. Include:

| Metric | Before | After | Delta | Method/noise |
|---|---:|---:|---:|---|

If no comparable after-measurement ran, state `Improvement not verified` and the exact blocker. In static triage, use `Candidate bottleneck — unmeasured` and provide the measurement needed; never present it as a result.

# Boundaries

Route frontend component/state structure to `sultan-frontend`, durable telemetry to `sultan-observability`, and database rollout safety to `sultan-db-migration`.
