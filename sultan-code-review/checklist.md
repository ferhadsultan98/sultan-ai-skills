# Review Checklist (read fully before reviewing risky files)

## Correctness
- Null/undefined/empty input: does the new code assume a value exists?
- Off-by-one: loop bounds, array slicing, pagination offsets
- Boundary values: 0, negative numbers, empty string, empty array, max int
- Async/race conditions: can two callers hit this concurrently and corrupt shared state?
- Error paths: does a caught exception get silently swallowed, or does it propagate correctly?
- Does the diff actually do what the commit message / PR description claims?

## Security (OWASP-aligned)
- Untrusted input reaching a DB query, shell command, file path, or HTML output without sanitization/parameterization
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
