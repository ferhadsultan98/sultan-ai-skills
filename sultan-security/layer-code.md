# Layer: Application Code (OWASP Top 10:2025)

## A01 — Broken Access Control (#1, most exploited in practice)
- BOLA/IDOR: does every endpoint reading/writing a specific object ID verify the requester owns/is-authorized-for it, not just that they're authenticated?
- Missing function-level authorization: admin-only action reachable by a regular authenticated user because the check exists only in the UI.
- Mass assignment: does a write serializer/model accept fields the client shouldn't control (`role`, `is_admin`, `approval_status`, `price`) without stripping/role-gating them?

## A02 — Security Misconfiguration
- Debug mode / verbose error pages reachable in production (stack traces leak internals).
- Default credentials/admin accounts left active. Overly permissive CORS.

## A03 — Software Supply Chain Failures
See `layer-supply-chain.md` for the full treatment — flag here only if a specific in-code usage (e.g. unpinned dynamic import) is the actual finding.

## A04 — Insecure Object Deserialization
- `pickle`/unsafe `yaml.load`/native deserialization of data originating from a client request or untrusted external source.

## A05 — Injection
- SQL/NoSQL: string-built queries with request data instead of parameterized queries/ORM methods.
- Command injection: user input reaching a shell command or subprocess argument.
- Template injection: user input rendered as template markup instead of passed as context data.
- Path traversal: user-controlled filename/path reaching filesystem I/O without normalization + allowlist.

## A06 — Insecure Design
- Missing rate limit on auth/OTP/password-reset or any brute-forceable endpoint.
- Business logic abusable even with every individual check correctly implemented (uncapped discount code, self-referral).

## A07 — Authentication Failures
- Session/token not invalidated on logout or password change.
- Password-reset token guessable, non-expiring, or reusable.
- MFA bypassable via an endpoint that skips the second factor.

## A08 — Software/Data Integrity Failures
- Client-side data trusted server-side without recomputation (price, role, discount sent from client).

## A09 — Security Logging & Alerting Failures
- Auth failures / access-control denials / high-privilege actions not logged (signal, not "log everything" noise).
- Logs containing secrets/PII in plaintext instead of redacted.

## A10 — Mishandling of Exceptional Conditions
- Error path fails open (grants access) instead of failing closed when a check itself errors (e.g. auth service unreachable → request allowed by default).
- Caught exception silently swallowed in a way that masks a security-relevant failure.
