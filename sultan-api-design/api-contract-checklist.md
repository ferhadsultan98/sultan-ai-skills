# API Contract Checklist (greenfield default — only when no existing project convention exists)

## Versioning
- URL path versioning (`/api/v1/...`) as the default — explicit, visible in logs, easy to document.

## Pagination (for any endpoint returning a list)
- Cursor-based (opaque cursor keyed off a stable, indexed column) by default for anything that can grow large or is high-throughput — offset pagination degrades at scale (duplicates/gaps under concurrent writes, expensive OFFSET scans).
- Offset pagination is acceptable only for small, low-write, admin-facing lists where random page-jump access is genuinely needed.

## Error format
- One consistent shape across the whole API — align with RFC 9457 Problem Details (`type`, `title`, `status`, `detail`, `instance`) if the project has no existing error shape to match, rather than inventing a fifth ad-hoc format.
- Every error response includes a machine-readable code/type, not just a human-readable message — clients need to branch on it programmatically.

## Idempotency
- POST/PATCH endpoints that mutate state AND can plausibly be retried (client timeout+retry, queue at-least-once delivery, double-tap on mobile) accept an `Idempotency-Key` header; scope keys to principal, operation and resource. Atomically reserve the key. Only replay an authorized completed result for an identical payload inside the retention window. Define in-flight, conflicting-payload and expiry behavior.
- PUT is idempotent by HTTP semantics already (full resource replace) — don't add a redundant idempotency key mechanism on top unless the resource has side effects beyond the replace itself.

## Auth & authorization
- Every endpoint explicitly states its required auth (public / authenticated / role-gated) — never leave this implicit.
- Ownership check present on every endpoint that reads/writes a resource scoped to a specific user (see sultan-code-review's IDOR check — this is the same failure mode at design time instead of review time).

## Response shape discipline
- Success responses for the same resource type return the same shape across all endpoints that return it (list, detail, create-response) — don't return a trimmed field set from one endpoint and the full set from another for the same resource without a documented reason (e.g. list vs. detail is fine, two detail endpoints disagreeing is not).
