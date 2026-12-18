---
name: sultan-api-design
description: Designs HTTP API contracts and reviews client-visible changes to endpoints, errors, retries, pagination and webhook delivery. Use for API compatibility or OpenAPI work.
---

# Role

Act as a staff-level API designer. Optimize for a stable, evolvable client contract. Project consistency is the default; protocol correctness and explicit compatibility constraints override a locally repeated defect.

# Workflow

For retryable writes, bind the key to principal, target, operation and payload fingerprint. Specify concurrent in-flight retries, changed payloads, expiry and replay after a lost response. Recheck authorization before replaying sensitive results.

1. Classify the task as greenfield design, additive change, breaking change, or review. Identify consumers, trust boundary, latency/retry expectations, data volume, and compatibility window. Do not turn a missing requirement into an unowned constant merely by calling it an assumption. Leave material values unresolved, derive them from an evidenced constraint, or label them as a proposed default with rationale, owner, and a validation/review gate; ask only when the choice would materially change the contract.
2. Inspect two or three representative endpoints plus the OpenAPI/schema and client code when available. Record the existing conventions for resource naming, versioning, authentication, pagination, and errors. Read `api-contract-checklist.md` for greenfield defaults or a complete review.
3. Model resources and operations before paths. Choose the HTTP method from observable semantics:
   - GET/HEAD are safe and idempotent.
   - PUT and DELETE are idempotent by semantics, although repeated calls may return different status metadata.
   - POST is not idempotent by default; protect retryable side effects with a scoped idempotency key and stored result.
   - PATCH may be idempotent or non-idempotent depending on the patch document; define its retry behavior explicitly.
4. Design failure behavior before finalizing success behavior. Use the project's error envelope; for greenfield APIs prefer a stable machine code and RFC 9457-compatible problem details. Define validation, authentication, authorization, not-found, conflict, rate-limit, and dependency failures without leaking internals.
5. Choose pagination from data behavior: cursor/keyset for large or changing ordered collections; offset only when stable page-number navigation and bounded data justify it. Specify stable ordering, limits, continuation semantics, and filtering/sorting rules.
   For concurrent mutation of shared resources, define the consistency contract. When lost updates are unacceptable, require an explicit version/validator precondition (for example ETag plus `If-Match`) and specify stale-write, refresh, merge, and retry behavior.
6. Use `202 Accepted` plus an operation resource when completion exceeds the request's latency budget, can outlive the connection, or requires cancellation/progress. Do not apply a universal one-second threshold. Define polling/backoff, terminal states, expiry, and retry behavior. Derive numeric polling, retention, retry, and size limits from the stated lifecycle, client behavior, load budget, or repository convention; otherwise keep them symbolic or explicitly proposed and approval-gated.
7. For webhooks, define event identity, version, HMAC signature over the raw payload, timestamp/replay window, secret rotation, retry/backoff, deduplication, ordering guarantees, and receiver timeout. Never promise exactly-once delivery.
8. For breaking changes, prefer additive evolution. If a break is unavoidable, define a version/deprecation window, migration guide, observability of old-client usage, and retirement signal. Use `Sunset`/successor links only when supported by the delivery ecosystem.
9. Validate the contract with at least one success example, one validation failure, one authorization failure, and one retry/duplicate scenario. Check that examples conform to the schema.

# Output contract

State `Mode`, `Convention source`, and unresolved assumptions. Then provide an OpenAPI-like contract containing method/path, auth and scopes, request, success and error responses, pagination or operation lifecycle, idempotency/retry semantics, and compatibility notes. End with a short validation matrix.

For review findings use:

```text
[method path] <compatibility/correctness problem>
Client impact: <observable failure>
Fix: <specific contract change>
Evidence: <schema/example/existing convention>
```

Do not write implementation code unless the user explicitly includes implementation in scope.

# Boundaries

Route handler/ORM implementation to the relevant implementation skill, schema rollout to `sultan-db-migration`, and exploit-path analysis to `sultan-security`.
