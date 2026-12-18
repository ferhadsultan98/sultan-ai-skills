# Concurrency & Asynchronous Programming Reference

This reference provides technical rules and verification patterns for detecting race conditions, asynchronous ordering defects, lost updates, and synchronization errors.

## Defect Proof Requirement for Concurrency
Speculative race condition warnings ("this might race under high load") are prohibited.
A reportable concurrency finding must provide a concrete chronological interleaving sequence demonstrating how two concurrent operations violate an invariant:

```text
T1 reads X (e.g. balance = $100)
T2 reads X (e.g. balance = $100)
T1 writes Y (e.g. deducts $80, writes balance = $20)
T2 writes Z (e.g. deducts $80, writes balance = $20)
-> Violated Invariant: Total deduction $160 exceeds original balance $100 (Lost Update / Double Spend)
```

---

## 1. Asynchronous Execution & Missing Await
- **Floating Promises & Missing Await**:
  - Calling an async function without `await`, `return`, or `.catch()`.
  - The caller proceeds immediately, leading to:
    - Unhandled promise rejection if the asynchronous work fails after caller returns.
    - Subsequent logic reading uninitialized or incomplete data.
    - Serverless/request context terminating before background task completes.
  - In loops: using `array.forEach(async (item) => { await doWork(item); })` instead of `for (const item of array)` or `await Promise.all(...)`. `forEach` does not await inner promises.
- **Promise Rejection & Error Handling**:
  - Missing `.catch()` or `try/catch` around `await`, causing unhandled exceptions that crash the process or leak unhandled rejections.
  - Swallowing rejections inside `.then(..., err => {})` without re-throwing or returning an explicit fallback.

---

## 2. Promise Combinators & Partial Failure Semantics
- **`Promise.all` Fail-Fast Trap**:
  - `Promise.all` rejects immediately upon the first rejection, abandoning awaiting remaining promises.
  - If operations have side effects (e.g., creating resources, charging payments), fail-fast leaves partially completed external actions without cleanup or compensation.
  - Use `Promise.allSettled` when partial successes must be inspected, recorded, or rolled back.
- **Unbounded Parallelism**:
  - Spawning hundreds of simultaneous async operations via `Promise.all(largeArray.map(...))` exhausting database connection pools, file descriptors, or third-party rate limits.

---

## 3. Shared State Mutation & TOCTOU
- **Time-of-Check to Time-of-Use (TOCTOU)**:
  - Checking a precondition (e.g., inventory available, user quota remaining, balance sufficient) and then applying the mutation in a separate, non-atomic step.
  - Interleaving allows another worker or request to invalidate the condition before the mutation occurs.
- **Lost Update (Read-Modify-Write)**:
  - Worker 1 reads row/entity V1.
  - Worker 2 reads row/entity V1.
  - Worker 1 computes V2 based on V1 and writes back.
  - Worker 2 computes V2' based on V1 and writes back, overwriting Worker 1's changes.
  - Fix: Database-level atomic increment (`SET balance = balance - 80 WHERE balance >= 80`), optimistic locking with version column (`WHERE version = expected_version`), or pessimistic locking (`SELECT ... FOR UPDATE`).

---

## 4. Locks, Deadlocks & Synchronization
- **Lock Ordering & Deadlock Risk**:
  - Thread A acquires Lock 1 then attempts to acquire Lock 2.
  - Thread B acquires Lock 2 then attempts to acquire Lock 1.
  - Fix: Global canonical lock acquisition hierarchy (e.g., sort entity IDs before acquiring multiple locks: `ids.sort()`).
- **Missing Lock Release in Failure Paths**:
  - Acquiring a lock or mutex and throwing an error before releasing it, permanently starving future callers.
  - Fix: Always release locks in `finally`, `defer`, or scoped RAII guards.
- **Distributed Lock Leases**:
  - Using Redis distributed locks (e.g. Redlock) without renewal/heartbeat for tasks exceeding lock TTL. Lock expires while worker is still processing, allowing a second worker to acquire the lock concurrently.

---

## 5. Cancellation, Timeouts & Lifecycle Races
- **Zombie Async Operations After Abort/Timeout**:
  - Creating a timeout or abort signal but failing to pass `signal` to fetch/database drivers.
  - Setting a timeout that rejects the client promise, but leaves the underlying database query or network request executing to completion on the server.
- **Worker & Queue Duplicate Delivery**:
  - Message brokers (SQS, RabbitMQ, Kafka) guarantee at-least-once delivery.
  - Handlers must be idempotent; receiving the same message twice concurrently or sequentially must not create duplicate side effects.

---

## 6. Framework-Specific Concurrency Hazards
- **React Stale Closures & Hook Dependency Races**:
  - Asynchronous effect reading component state or props that change while the promise is in-flight.
  - Effect resolves and writes stale data into state, overwriting newer state.
  - Fix: Use functional state updates `setState(prev => ...)` or maintain an active cancellation flag (`let isMounted = true; ... return () => { isMounted = false; };`).
- **Python Asyncio vs Blocking Calls**:
  - Calling synchronous blocking I/O (`time.sleep()`, synchronous HTTP requests, heavy CPU computation) inside an `async def` event loop, stalling all concurrent coroutines.
  - Fix: Use `asyncio.sleep()`, `httpx.AsyncClient`, or `loop.run_in_executor()`.

---

## 7. Cross-Skill Concurrency Boundaries
- If a race condition exposes an exploitable vulnerability (e.g. double spending financial credit, authentication token replay, privilege elevation):
  - Retain local defect finding in diff review if locally proven with concrete trigger sequence.
  - For full threat modeling, exploit weaponization, or comprehensive attack surface analysis, route to `sultan-security`.
