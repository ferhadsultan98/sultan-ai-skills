# Reference: Security Logging, Alerting & Detection (OWASP A09)

## Contents

- Scope & boundary with sultan-observability
- Sensitive data leakage in logs
- Mandatory security audit events
- Log integrity & correlation
- Detection gaps & anti-patterns

---

## Scope & Boundary with sultan-observability

- **`sultan-security` Ownership**: Identifies missing security event logging, verifies that credentials and PII are redacted, and evaluates whether security incidents are detectable from application logs.
- **`sultan-observability` Ownership**: Designs the logging platform, OpenTelemetry pipelines, metric storage, dashboard architecture, and long-term retention infrastructure.

---

## Sensitive Data Leakage in Logs

Logging sensitive information compromises confidentiality and exposes credentials to log aggregators, developers, and third-party monitoring vendors.

### Data Patterns Prohibited in Logs:
1. **Authentication Credentials**:
   - Plaintext passwords, password reset tokens, MFA secret seeds.
   - `Authorization: Bearer <token>` headers, session cookie values.
2. **Cryptographic Material**:
   - Private keys, symmetric encryption keys, webhook signing secrets.
3. **Cardholder Data (PCI DSS)**:
   - Full Credit Card Primary Account Numbers (PANs), CVVs, magnetic stripe data.
4. **Personally Identifiable Information (PII / GDPR)**:
   - National identity numbers (SSN), passport numbers, unmasked bank account numbers.

### Remediation:
- Configure structured logging serializers with automatic redaction filters for sensitive keys (`password`, `token`, `secret`, `authorization`, `credit_card`).
- Redact values at serialization time, not during downstream log indexing.

---

## Mandatory Security Audit Events

A security audit log must reliably record high-value security events to enable incident response and non-repudiation:

### Events Requiring Security Logging:
1. **Authentication Events**:
   - Successful logins, failed login attempts (with actor and client IP, but omitting the password).
   - Password resets, account lockouts, MFA enrollments and failures.
2. **Authorization Failures**:
   - 403 Forbidden / Access Denied events (recording requesting actor, attempted target object ID, and denied action).
3. **Privileged Operations**:
   - Role elevation, administrator user creation, permission grant/revoke.
   - Organization or tenant setting changes.
4. **Data Mutations of Consequence**:
   - Deletion of major customer records, export of customer databases, financial refunds or balance adjustments.

---

## Log Integrity & Correlation

1. **Correlation IDs**:
   - Every request crossing the API gateway must be assigned a unique `X-Request-ID` or OpenTelemetry trace ID propagated through all internal service calls to allow end-to-end incident investigation.
2. **Structured Formatting**:
   - Logs must be formatted as structured JSON containing timestamp (UTC), request ID, actor ID, tenant ID, event name, client IP, and outcome status.
3. **Tamper Resistance**:
   - Application processes must not have permissions to modify or truncate historical log files. Logs should be streamed asynchronously to an append-only centralized log store.

---

## Detection Gaps & Anti-Patterns

- **Silent Failures**: Catching authorization exceptions and returning `200 OK` with an empty array without logging the access denial.
- **Log Noise vs Signal**: Emitting gigabytes of debug queries while failing to alert on 50 consecutive failed logins from a single IP address.
