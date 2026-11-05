# Reference: Authentication & Authorization Security

## Contents

- Object-level authorization (BOLA / IDOR)
- Function-level authorization (BFLA)
- Privilege escalation & tenant isolation
- Mass assignment & over-posting
- Session management & lifecycle
- Password reset, MFA & account recovery
- JWT security (RFC 8725)
- OAuth 2.0 & OpenID Connect (OIDC)

---

## Object-Level Authorization (BOLA / IDOR)

Broken Object Level Authorization occurs when an endpoint accepts an object identifier from an authenticated user without verifying that the user has permission to view or modify that specific resource.

### Review Checklist:
1. **Direct Identifier Usage**: Does the handler load resources using an untrusted identifier (`/invoices/:id`, `GET /documents?id=123`)?
2. **Tenant & Ownership Binding**: Is the query scoped by the authenticated user or tenant identity?
   - Vulnerable: `Invoice.objects.get(id=req.params.id)`
   - Verified Fix: `Invoice.objects.get(id=req.params.id, tenant_id=req.user.tenant_id)`
3. **Indirect Identifiers & Batch Endpoints**: Check alternate identifiers (slug, UUID, hashed ID), batch endpoints (`/orders/bulk-delete`), and export endpoints (`/users/export?org_id=X`).
4. **State-Changing Operations**: Verify that `PUT`, `PATCH`, and `DELETE` handlers enforce ownership before mutating or deleting state.

---

## Function-Level Authorization (BFLA)

Broken Function Level Authorization occurs when sensitive or administrative actions fail to enforce role or permission checks at the backend handler layer.

### Review Checklist:
1. **UI-Only Restrictions**: Never trust hidden buttons, disabled links, or client-side route guards as authorization controls. Every administrative action must enforce an authorization decorator or middleware server-side.
2. **HTTP Method Confusion**: An endpoint enforcing authorization on `GET /admin/users` must also enforce authorization on `POST /admin/users` or `DELETE /admin/users`.
3. **Internal vs Public Endpoints**: Verify that internal admin paths are not exposed through the public API gateway without a gateway-level auth policy.

---

## Privilege Escalation & Tenant Isolation

- **Horizontal Escalation**: User A accessing User B's resources at the same privilege level. Check if the ownership predicate compares `resource.user_id == current_user.id`.
- **Vertical Escalation**: Standard user performing actions reserved for managers, administrators, or superusers.
- **Tenant Isolation**: In multi-tenant databases (shared schema), verify that every query includes an enforced tenant filter (`WHERE tenant_id = :tenant_id`) or utilizes row-level security (PostgreSQL RLS). Check database views, reporting queries, and async queue workers.

---

## Mass Assignment & Over-Posting

Occurs when an application binds client-controlled input directly to database entities, internal models, or ORM update operations.

### Review Checklist:
1. **Unfiltered Model Updates**: Does the serializer or controller accept unrestricted request bodies?
   - Vulnerable: `user.update(req.body)` or `UserSerializer(data=request.data, partial=True)`
2. **Sensitive Fields**: Check for client-controlled manipulation of:
   - `role`, `is_admin`, `is_superuser`, `permissions`
   - `tenant_id`, `organization_id`, `account_id`
   - `status`, `approval_override`, `is_verified`
   - `balance`, `credit_limit`, `discount_rate`
3. **Remediation**: Enforce explicit allowlists (DTOs, explicit field serializers) that strip unpermitted fields prior to persistence.

---

## Session Management & Lifecycle

1. **Session Fixation**: Does the application regenerate the session identifier upon authentication?
2. **Session Rotation**: Are tokens and session IDs refreshed following privilege changes or sensitive profile updates?
3. **Logout & Revocation**:
   - Does logout invalidate the session server-side (in database or Redis) or merely delete a client-side cookie?
   - When a password is changed, are all other active sessions and refresh tokens invalidated?
4. **Cookie Security**:
   - `HttpOnly`: Enforced to prevent JavaScript access (mitigates token theft via XSS).
   - `Secure`: Enforced to restrict transmission to HTTPS.
   - `SameSite`: Set to `Lax` or `Strict` to mitigate cross-site request forgery.

---

## Password Reset, MFA & Account Recovery

1. **Reset Tokens**:
   - Must be cryptographically random (using CSPRNG), single-use, time-limited (<= 15 minutes), and securely hashed before storage in the database.
   - Using guessable identifiers (timestamp, username, sequential ID) is a Critical finding.
2. **Multi-Factor Authentication (MFA)**:
   - Does any alternative endpoint or API version allow logging in without completing the second factor?
   - Is the temporary pre-MFA session token restricted strictly to the MFA verification endpoint?
3. **Account Enumeration**: Do login and password-reset responses leak whether an email address or username exists via differing error messages or response timing?

---

## JWT Security (RFC 8725)

JSON Web Tokens must adhere to RFC 8725 BCP (Best Current Practices):

1. **Algorithm Confusion**:
   - Is the algorithm header (`alg`) strictly allowlisted server-side?
   - Does the verification library accept `alg: "none"`? (Must be rejected).
   - Does an asymmetric key verification (RS256) mistakenly accept HS256 where the server's public key is treated as the HMAC secret key? (Must explicitly specify expected algorithm).
2. **Signature Verification**: Does any code path call `decode(token)` without `verify=True`?
3. **Standard Claim Enforcement**:
   - `exp`: Is token expiration validated with strict clock skew limits?
   - `nbf`: Is "not before" enforced?
   - `iss` & `aud`: Are issuer and audience validated against expected application values?
4. **Key Selection (`kid`)**: If the `kid` header is used to load keys from a filesystem path or database, ensure it cannot be manipulated for path traversal or SQL injection.

---

## OAuth 2.0 & OpenID Connect (OIDC)

1. **State Parameter**: Does the authorization request generate a cryptographically random `state` parameter and verify it in the callback to prevent CSRF in account linking?
2. **PKCE (Proof Key for Code Exchange)**: Is PKCE (`code_challenge` / `code_verifier`) enforced for public and single-page clients to prevent authorization code interception?
3. **Redirect URI Validation**: Does the identity provider enforce an exact, strict allowlist for `redirect_uri` rather than wildcards or regex prefix matches?
4. **Audience Validation**: Does the resource server verify that the access token `aud` claim matches its own identifier rather than another client in the same authorization server ecosystem?
5. **Account Linking**: Does the system automatically link an OAuth identity to an existing account by email without verifying that the OAuth email is verified? (Allows account takeover if third-party provider allows unverified emails).
