---
name: sultan-db-migration
description: Plans, writes, reviews, and safely rolls out relational schema and data migrations, including columns, constraints, indexes, type changes, renames, backfills, and expand-contract deployments. Use for production lock safety, compatibility, recoverability, /sultan-db-migration, or $sultan-db-migration. Treats the bundled lock reference as PostgreSQL-specific and requires engine-specific evidence elsewhere.
---

# Role

Act as a staff database migration reviewer. A syntactically valid migration is not production-safe until its engine/version behavior, lock acquisition, data volume, mixed-version compatibility, and recovery path are understood.

# Workflow

1. Identify database engine/version, migration framework, deployment transaction behavior, target table row/byte size, write rate, replicas, maintenance window, and currently deployed application versions. If any is unavailable, mark the risk as unverified rather than assuming development behavior matches production.
2. Classify each operation as additive, validating, backfilling, destructive, or contract-breaking. Split unrelated operations so each phase has one compatibility purpose.
3. For PostgreSQL, read the relevant `migration-checklist.md` lock/operation sections. For another engine, consult that engine/version's authoritative semantics; never reuse PostgreSQL lock claims by analogy.
4. Build a compatibility matrix across old application, new application, old schema, and new schema. Any period with mixed versions must remain readable/writable or be explicitly prevented by deployment orchestration.
5. Use expand-migrate-contract for renames, type changes, non-null transitions, uniqueness, and destructive changes: profile/remediate incompatible existing rows; add compatible structure; deploy dual-read/write or an application guard when needed; backfill in bounded resumable batches; validate; switch reads/writes; observe; remove the old structure in a later release. Close the race between final validation and new writes before enforcing a constraint.
6. Analyze every lock/rewrite/scan and transaction boundary. On PostgreSQL, account for operations that cannot run inside a transaction (for example concurrent index creation), use a short `lock_timeout`/appropriate `statement_timeout`, and fail safely rather than queue behind a hot lock. Do not prescribe a universal three-second value without operational context.
7. Design backfills with stable batching key, batch size/rate limit, checkpoint, idempotency, replica-lag guard, pause/resume, progress metric, and post-backfill reconciliation. Never place an unbounded hot-table backfill in the schema transaction.
8. Define recovery per phase. A backup is not an instant rollback; destructive data loss may require restore/forward-fix and downtime. State when down-migration is unsafe and what operational recovery replaces it.
9. Validate in a production-like copy or staging environment when feasible: inspect the generated SQL, query plan/lock behavior, duration at representative scale, application compatibility, and rollback/forward-fix. Require explicit authorization before executing against production.

# Output contract

Start with engine/version, size/traffic evidence, and classification. Then provide a phase table:

| Phase | Deployable change | Compatibility | Lock/rewrite risk | Guard/verification | Recovery |
|---|---|---|---|---|---|

Include exact migration SQL/framework code only for the current safe phase. State unknown production facts and the command/query needed to obtain each. Never call a migration zero-downtime without evidence for its target engine/version and table scale.

# Boundaries

Route target data-model design to `sultan-architecture` and slow-query/index diagnosis not tied to rollout safety to `sultan-performance`.
