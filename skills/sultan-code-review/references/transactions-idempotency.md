# Transactions, Retries & Idempotency Reference

This reference provides technical rules and verification patterns for evaluating database transactions, idempotency guarantees, retry policies, and distributed failure handling.

## Defect Proof Requirement
Do not suggest an architectural redesign (e.g., "rewrite to Event Sourcing or Saga") during a code review.
Focus strictly on defects introduced or exposed in the diff:
1. **Trigger**: Network drop, database conflict, concurrent retry, or process crash.
2. **Execution Path**: Partial execution where an external side effect succeeded but commit failed, or vice versa.
3. **Violated Invariant**: Atomicity, consistency, or idempotency violated.
4. **Observable Failure**: Duplicate charge, orphan record, missing balance deduction, or corrupted ledger.

---

## 1. Transaction Boundaries & Atomicity
- **Incorrect Transaction Scope**:
  - Performing multiple related mutations across separate auto-committed queries without an enclosing transaction block.
  - If statement 2 fails, statement 1 remains committed, leaving data in a corrupted intermediate state.
- **Side Effect Inside Transaction Scope (External I/O + DB Commit)**:
  - Calling external network APIs (Stripe, Twilio, external webhook) inside an open database transaction:
    - Extends transaction hold time, causing database connection exhaustion and lock contention.
    - If the external API succeeds but the DB transaction later aborts or rolls back, the user was charged or notified, but no DB record exists.
  - Calling DB commit *before* external API call without an Outbox Pattern or compensation mechanism:
    - If the external call fails after DB commit, state says "processed" but external system never received it.
  - Canonical safe pattern:
    1. In DB transaction: create record in `PENDING` status with idempotency key.
    2. Commit DB transaction.
    3. Call external API with the same idempotency key.
    4. In DB transaction: update record to `COMPLETED` or `FAILED`.

---

## 2. Retries & Non-Idempotent Operations
- **Retrying Non-Idempotent Operations**:
  - Wrapping non-idempotent HTTP verbs (`POST`, non-idempotent mutations) or database inserts in automatic retry loops without an idempotency key or natural deduplication constraint.
  - Network timeout occurs on the response (the server processed the request, but the client did not receive the ACK). The retry sends a second request, creating a duplicate order or duplicate payment.
- **Unconstrained Retry Loops & Thundering Herd**:
  - Retrying without exponential backoff and jitter, creating thundering herd spikes on downstream databases during recovery.
  - Retrying permanent errors (400 Bad Request, 401 Unauthorized, 422 Unprocessable Entity, SQL syntax error) instead of transient errors (429 Rate Limit, 503 Service Unavailable, connection reset).

---

## 3. Idempotency Key Design & Misuse
- **Idempotency Key Collisions & Premature Registration**:
  - Generating idempotency key from generic or non-unique parameters (e.g., `userId` alone instead of `userId + orderId + requestToken`).
  - Storing idempotency key with `SUCCESS` status *before* executing the operation. If the operation crashes, retries are rejected as duplicates even though the operation never succeeded.
  - Storing idempotency key without a TTL, exhausting storage over time.
- **Locking vs Execution Window**:
  - Idempotency key check without atomic lock acquisition allows two identical requests arriving simultaneously to both pass the check and execute concurrently.
  - Fix: Insert idempotency record with unique constraint or acquire distributed lock on key before executing.

---

## 4. Webhooks, Events & Out-of-Order Delivery
- **Duplicate Webhook Delivery**:
  - Webhook providers (Stripe, Shopify, GitHub) guarantee at-least-once delivery.
  - Diff introduces a webhook handler that assumes each event ID is received exactly once, causing duplicate invoice generation or duplicate fulfillment.
- **Out-of-Order Event Handling**:
  - Event `order.shipped` arrives before `order.created` due to network routing.
  - Handler fails or overwrites newer state with older state.
  - Fix: Check event sequence number, version timestamp, or state transition constraints.

---

## 5. Destructive Operations & Migration Safety
- **Unsafe Destructive Operations**:
  - `DELETE`, `DROP`, or bulk `UPDATE` without `WHERE` clause or with unconstrained parameters.
  - Table alterations that take exclusive table locks (`ACCESS EXCLUSIVE`) on high-traffic tables without timeout limits, causing connection pool exhaustion.
- **Missing Rollback Handling**:
  - Migration scripts without corresponding down/rollback step, or scripts that cannot be safely rerun after a mid-migration failure.
