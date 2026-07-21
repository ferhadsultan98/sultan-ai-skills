# Review Checklist (read fully before reviewing risky files)

## Correctness
- Null/undefined/empty input: does the new code assume a value exists?
- Off-by-one: loop bounds, array slicing, pagination offsets
- Boundary values: 0, negative numbers, empty string, empty array, max int
- Async/race conditions: can two callers hit this concurrently and corrupt shared state?
- Error paths: does a caught exception get silently swallowed, or does it propagate correctly?
- Does the diff actually do what the commit message / PR description claims?

## Security (OWASP-aligned)
- Untrusted input reaching a DB query, shell command, file path, or HTML output without the sink-appropriate control: query parameterization, argument-array/process API, canonicalized allowlisted path, or contextual output encoding/sanitization.
- Auth/authorization: is the check present on every new endpoint, not just the happy-path one?
- Secrets: API keys, tokens, passwords hardcoded or logged
- Deserialization of untrusted data
- IDOR: does the code check that the requesting user owns the resource being accessed/modified?
- Sensitive data (tokens, passwords, PII) sent as a URL query parameter on any verb, including GET — OWASP "Information Exposure Through Query Strings in URL" (AASVS 8.3.1/9.3): query params leak via server logs, proxy logs, browser history, and the Referer header regardless of HTTPS. If a client sends a token via query param and the server accepts it as a fallback, that acceptance is itself the finding — flag both sides.

## Data safety
- Destructive operations (delete, overwrite, migration) — is there a confirmation, backup, or reversible path?
- Does a schema/type change break existing stored data or other services reading it?

## Breaking change
- Public API/contract signature changed without version bump or backward-compat shim
- Removed/renamed field that another service or the frontend still reads

## Test gap (only flag if concrete)
- A new branch/condition with zero test covering it — name the exact branch, not "add more tests"

## Generated or large repetitive changes

Apply when provenance is explicit or the diff contains these risks. Do not infer or accuse an author based on style; the checks are useful regardless of who produced the code.
- Hallucinated API: does the code call an SDK/library method that doesn't exist in the version this project uses? (AI commonly generates plausible-looking but non-existent method names)
- Copy-paste pattern: identical logic blocks that should be a shared function — AI output tends to repeat instead of abstract
- Over-mocking: test files that mock every dependency instead of testing real behavior — produces 100% coverage with zero actual validation
- Missing error handling on every external call: AI-generated happy-path code often omits the failure branches entirely

## GraphQL mutations
- Is the mutation resolver guarded with the same auth/ownership checks as its REST equivalent? GraphQL resolvers are often written separately and auth checks are omitted.
- Does the mutation accept a batch input? Unguarded batch mutations can be exploited to process thousands of records in one call — check for per-operation rate limiting.
- Introspection: does production exposure match the API's threat model and authorization policy? Public schema discovery is not automatically a vulnerability; report it only when sensitive/private surface exposure creates a concrete impact.

## Timezone / locale edge cases
- Datetime stored as naive (no timezone) when the application handles multiple timezones — naive datetimes assume server timezone, which is usually wrong.
- Datetime compared or sorted across timezone boundaries without normalization to UTC first.
- Python UTC timestamps use an aware value such as `datetime.now(timezone.utc)` rather than naive `datetime.now()` or deprecated/naive `datetime.utcnow()`. JavaScript `Date` stores an epoch instant; check parsing/formatting and locale boundaries rather than flagging `new Date()` by itself.
- String-formatted dates used in comparisons or sorts instead of actual datetime types.
