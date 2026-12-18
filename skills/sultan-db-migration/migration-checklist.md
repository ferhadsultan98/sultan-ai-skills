# Database Migration Checklist

## Contents

- Change classification and PostgreSQL lock matrix
- Timeout guards and bounded backfills
- Expand-migrate-contract sequences
- ORM-specific traps, recovery, duration evidence, and pre-deploy gates

## Step 1 — Classify the Change

| Type | Examples | Default approach |
|---|---|---|
| **Additive / lower-risk** | New nullable column, new table, new index | Usually one compatible phase, after engine/version and lock analysis |
| **Backward-compatible with care** | New NOT NULL column with a DEFAULT, rename with alias | Special handling required — see below |
| **Backward-incompatible** | Remove column, rename without alias, change type, add NOT NULL without default | Expand-contract — never a single-step change |

---

## Step 2 — PostgreSQL Lock Matrix

| Operation | Lock acquired | Risk |
|---|---|---|
| `ADD COLUMN` (nullable, no default) | AccessExclusiveLock | Metadata-only, but lock acquisition can queue behind long transactions |
| `ADD COLUMN` with non-volatile `DEFAULT` (PG 11+) | AccessExclusiveLock | Metadata-only fast default; verify expression is non-volatile and constraints do not force a rewrite |
| `ADD COLUMN` with volatile default / stored generated / constrained domain | AccessExclusiveLock | Table and index rewrite |
| `SET NOT NULL` | AccessExclusiveLock | Scans existing rows unless a valid constraint proves non-nullness |
| `DROP COLUMN` | AccessExclusiveLock | Usually metadata-only, but breaks consumers and may cascade dependencies |
| `ALTER COLUMN TYPE` | AccessExclusiveLock | Usually rewrites table/indexes; binary-coercible exceptions exist |
| `RENAME COLUMN` | AccessExclusiveLock | Usually brief, but immediately breaks old-name consumers |
| `ADD CONSTRAINT CHECK` | AccessExclusiveLock | Scans existing rows while the transaction holds the lock |
| `ADD CONSTRAINT CHECK NOT VALID` | AccessExclusiveLock (brief target) | Skips existing-row scan; still verify lock acquisition time |
| `ADD FOREIGN KEY [NOT VALID]` | ShareRowExclusiveLock on both tables | `NOT VALID` skips existing-row scan; validation is separate |
| `VALIDATE CONSTRAINT` | ShareUpdateExclusiveLock | ✅ Safe — concurrent reads/writes continue |
| `CREATE INDEX` | ShareLock | 🔴 Blocks writes |
| `CREATE INDEX CONCURRENTLY` | ShareUpdateExclusiveLock | ✅ Safe — slower, but allows concurrent writes |
| `DROP INDEX CONCURRENTLY` | ShareUpdateExclusiveLock | ✅ Safe |
| `TRUNCATE` | AccessExclusiveLock | 🔴 Blocks everything |

**Rule**: `ACCESS EXCLUSIVE` conflicts with all table access. Even a metadata-only command can cause an outage if it waits behind a long transaction and queues later traffic. Inspect blockers/write rate and use a short context-specific lock timeout; use `CONCURRENTLY`, `NOT VALID` + `VALIDATE`, or expand-contract where applicable.

---

## Step 3 — Lock Timeout Safeguard

Set a short, context-specific lock timeout for statements that must fail rather than wait behind production traffic:

```sql
SET lock_timeout = '<value derived from the service SLO and deployment policy>';
-- your migration statement here
```

Choose the value from the request latency/SLO, transaction profile, and retry procedure. The objective is fail-fast behavior before lock wait creates an application queue, not a universal three-second number.

---

## Step 4 — Safe Batched Backfill Pattern

**Never backfill millions of rows in a single transaction** — it holds locks for the entire duration.

```sql
-- Execute ONE batch per transaction from an external resumable runner.
BEGIN;
WITH batch AS (
  SELECT id
  FROM orders
  WHERE new_column IS NULL
  ORDER BY id
  LIMIT :batch_size
  FOR UPDATE SKIP LOCKED
)
UPDATE orders AS target
SET new_column = compute(target.old_column)
FROM batch
WHERE target.id = batch.id
  AND target.new_column IS NULL
RETURNING target.id;
COMMIT;
```

- Repeat until a final reconciliation proves no eligible rows remain. A server-side `DO` loop is one transaction and is not a commit-per-batch strategy.
- Calibrate batch size and pause/rate from row width, WAL/replica lag, lock time, and foreground latency; do not copy a universal 500–5000 value.
- Make backfill idempotent (`WHERE new_column IS NULL`) — safe to re-run if interrupted.
- Run as a separate deploy step, not inside the schema migration.

---

## Step 5 — Expand-Contract for Backward-Incompatible Changes

Keep compatibility gates independently deployable and observable. Combine phases only when the mixed-version matrix proves the combination safe and rollback remains clear.

### Rename column (example: `user_name` → `username`)

| Deploy | Migration | Code change |
|---|---|---|
| 1 — Expand | `ADD COLUMN username VARCHAR` | Dual-write: write to both `user_name` AND `username` |
| 2 — Backfill | Batched backfill of `username` from `user_name` | No code change |
| 3 — Switch reads | — | All reads now use `username`; still dual-writing |
| 4 — Contract | `DROP COLUMN user_name` | Remove dual-write, write to `username` only |

### Remove column

| Deploy | Action |
|---|---|
| 1 | Remove all code references (no migration yet) |
| 2 | Deploy, verify nothing reads the column |
| 3 | Drop the column from the schema |

---

## Step 6 — ORM-Specific Traps

### Django
- `RunSQL` with schema changes: runs inside a transaction by default — set `atomic=False` for `CREATE INDEX CONCURRENTLY`.
- `SeparateDatabaseAndState`: use when database migration and Django's migration state need to differ.
- `django-zero-downtime-migrations`: library that wraps unsafe operations with safe equivalents automatically.
- `squashmigrations`: check that squashed migrations don't collapse expand-contract steps into one unsafe step.

### Alembic (SQLAlchemy)
- Set a policy/SLO-derived `lock_timeout` before statements whose wait could impact traffic.
- `op.batch_alter_table`: required for SQLite — not needed for PostgreSQL.

### Flyway / Liquibase
- Each change must be in a separate, immutable versioned file — never edit a deployed migration.
- `runInTransaction="false"` (Liquibase) or `splitStatements=true` for statements that can't run in a transaction.

---

## Step 7 — Rollback

State the rollback for every migration before shipping:

| Migration type | Rollback |
|---|---|
| Add nullable column | Logical rollback is possible before consumers depend on it; `DROP COLUMN` still needs a lock and dependency review |
| Add index CONCURRENTLY | Usually `DROP INDEX CONCURRENTLY`; verify engine/version, dependencies, and invalid-index state |
| Backfill step | Prefer leaving compatible data in place or a forward-fix; clearing it is safe only if no new reader/writer depends on it |
| Drop column (expand-contract final step) | **Not safely reversible** — requires point-in-time restore. Mitigate by keeping old column for a monitoring period before dropping. |

If rollback requires restoring from backup, state that explicitly: "This migration is not safely reversible without a point-in-time restore."

---

## Step 8 — Duration Evidence

Row count alone cannot predict lock or rewrite duration. Capture table/index bytes, row width, write rate, long-running transactions, storage throughput, WAL/replica lag, and the exact engine/version plan. Benchmark on representative scale and retain an abort threshold. If production facts are unknown, stop before shipping or mark the plan unverified.

---

## Pre-Deploy Checklist

- [ ] Change classified (additive / backward-incompatible)
- [ ] Lock type identified for each statement
- [ ] `CREATE INDEX` uses `CONCURRENTLY` (if applicable)
- [ ] `ADD CONSTRAINT` uses `NOT VALID` + separate `VALIDATE CONSTRAINT` (if applicable)
- [ ] Context-specific lock/statement timeouts and retry/abort procedure set
- [ ] Backfill is batched and idempotent (if applicable)
- [ ] Expand-contract sequence documented with separate deploy steps (if backward-incompatible)
- [ ] Rollback path stated
- [ ] Production row count known or flagged as unknown
- [ ] Dry-run performed on a production schema clone (or explicitly waived)
