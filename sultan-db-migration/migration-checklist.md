# Migration Safety Checklist

## Blocking operations to always flag
- `CREATE INDEX` without `CONCURRENTLY` (Postgres) — takes a lock that blocks writes for the duration of the index build on the whole table.
- Adding a column with a non-null default on a large table in engines/versions that rewrite the table for this (check the specific DB engine/version — some modern Postgres versions handle this without a rewrite, but never assume without checking).
- `ALTER TABLE` that changes a column type — usually requires a full table rewrite and an exclusive lock.
- Dropping a column/table that's still read by any currently-deployed application version — must happen strictly after all readers are migrated off it (contract phase, not before).
- An unbounded `UPDATE`/backfill touching every row in one transaction — locks rows for the whole duration and risks long-running-transaction issues; batch it instead (chunk by ID range or a bounded LIMIT loop with commits between batches).

## Expand-contract sequence for any backward-incompatible change
1. **Expand**: add the new column/table alongside the old one (nullable, no constraint yet).
2. **Dual-write**: application writes to both old and new simultaneously (requires an app deploy before the data step).
3. **Backfill**: populate the new structure for existing rows, in batches, not one giant transaction.
4. **Switch reads**: application reads from the new structure (another app deploy). Old structure still exists as a safety net.
5. **Contract**: once confident (days/weeks, not minutes), drop the old structure in a final, separate migration.

Never collapse these into fewer steps for convenience — each step is a separate deploy specifically so a problem at any stage can be caught before the next one ships.

## Rollback
- Every migration needs a stated rollback: either a literal down-migration, or (if truly irreversible, e.g. a drop after backfill) an explicit note of what data would be unrecoverable and why the risk is accepted.
- Test the rollback path, don't just write it and assume it works — an untested rollback is a hope, not a plan.

## Before running against production
- Dry-run against a clone of production schema (and ideally a representative data volume) to measure actual lock duration — dev-database timing is not a reliable predictor.
- Set a `lock_timeout` on the migration so it fails fast and visibly instead of queueing behind production traffic indefinitely if it does hit a lock conflict.
