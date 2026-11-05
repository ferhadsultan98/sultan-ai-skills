# Reference: Web Client & Browser Security

## Contents

- Cross-site scripting (XSS: Reflected, Stored, DOM)
- Dangerous DOM sinks & framework escaping bypasses
- Cross-site request forgery (CSRF) & SameSite cookies
- Content security policy (CSP)
- Browser token storage & cookie flags
- Cross-origin communication & postMessage
- DOM clobbering patterns
- Client-side authorization illusions

---

## Cross-Site Scripting (XSS)

XSS occurs when malicious JavaScript code is injected into a web application and executed in the security context of a victim's browser session.

### 1. Classification & Sinks:
- **Stored XSS**: Untrusted data is persisted (database, comment, profile) and later rendered to other users without context-aware escaping.
- **Reflected XSS**: Untrusted input from URL parameters or request headers is immediately reflected in the server's HTML response.
- **DOM-based XSS**: Client-side JavaScript reads data from a source (URL hash, query string, `document.referrer`) and writes it to an unsafe DOM sink.

### 2. Dangerous DOM Sinks:
- `element.innerHTML = untrusted`
- `element.outerHTML = untrusted`
- `document.write(untrusted)`
- `location.href = untrusted` (allows `javascript:alert(1)`)
- `eval(untrusted)`, `setTimeout(untrusted, 100)`, `new Function(untrusted)`
- `$(selector).html(untrusted)`

### 3. Framework Escaping Bypasses:
Modern frontend frameworks (React, Vue, Angular) escape variable interpolations automatically. An XSS vulnerability is created when developers deliberately bypass these protections:
- React: `<div dangerouslySetInnerHTML={{ __html: untrusted }} />`
- Vue: `<div v-html="untrusted" />`
- Angular: `[innerHTML]="untrusted"` without `DomSanitizer` or using `bypassSecurityTrustHtml` on untrusted input.
- Django / Jinja templates: `{{ untrusted | safe }}` or `{% autoescape off %}`.

### 4. Remediation:
- Context-aware HTML escaping.
- For rich text / HTML rendering, pass untrusted input through a tested sanitizer (e.g., `DOMPurify.sanitize(untrusted)`).
- Validate URL protocols strictly (ensure `http:`, `https:`, or relative paths, explicitly rejecting `javascript:` and `data:` schemes).

---

## Cross-Site Request Forgery (CSRF) & SameSite Cookies

CSRF forces an authenticated user's browser to execute unwanted actions on a web application in which they are currently authenticated.

### Review Checklist:
1. **Cookie Authentication**: Does the application rely on session cookies for authenticating state-changing requests (`POST`, `PUT`, `DELETE`, `PATCH`)?
2. **CSRF Tokens**: Are anti-CSRF tokens generated per-session or per-request, transmitted via a custom header (`X-CSRF-Token`) or hidden form field, and validated server-side?
3. **SameSite Cookie Attribute**:
   - `SameSite=Strict`: Cookies are never sent in cross-site requests. Best for sensitive endpoints.
   - `SameSite=Lax`: Cookies are sent on top-level GET navigations, but excluded from cross-site POST requests. Protects standard state-changing forms, but NOT state-changing GET endpoints.
   - `SameSite=None`: Requires `Secure` flag. Fully exposed to cross-site requests; mandatory anti-CSRF token required.
4. **State-Changing GET Requests**: Any endpoint that changes state, transfers funds, or deletes records via `GET` is inherently vulnerable to CSRF, even with `SameSite=Lax`.

---

## Content Security Policy (CSP)

A Content Security Policy provides defense-in-depth against XSS and data exfiltration.

### Review Checklist:
1. **Presence**: Is a `Content-Security-Policy` header delivered with responses?
2. **Unsafe Directives**:
   - `unsafe-inline`: Allows execution of inline scripts and event handlers (weakens XSS protection).
   - `unsafe-eval`: Allows execution of strings as code (enables `eval`, `setTimeout(string)`).
   - Wildcards (`script-src *`): Allows scripts to be loaded from any external domain.
3. **Strict Modern CSP Standard**:
   - Nonce-based: `script-src 'nonce-RANDOM' 'strict-dynamic'`
   - Hash-based: `script-src 'sha256-...'`
   - `object-src 'none'`: Disables dangerous Flash / legacy plugin execution.
   - `base-uri 'self'` or `'none'`: Prevents base tag injection / hijacking.

---

## Browser Token Storage & Cookie Flags

1. **Local Storage Risks**:
   - Storing long-lived access tokens, refresh tokens, or session identifiers in `localStorage` or `sessionStorage` exposes them to immediate exfiltration by any script executed via XSS.
2. **Secure Token Pattern**:
   - Store long-lived session / refresh tokens in `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cookies.
   - Short-lived access tokens may be held in memory (JavaScript runtime variable), clearing on tab close.

---

## Cross-Origin Communication & postMessage

1. **Event Origin Verification**:
   - Handlers listening to `window.addEventListener('message', callback)` must verify `event.origin` against an explicit trusted allowlist before processing data:
     ```javascript
     window.addEventListener('message', (event) => {
       if (event.origin !== 'https://trusted.example.com') return;
       // Process trusted message
     });
     ```
   - Failing to check `event.origin` allows any external site to embed the page in an iframe and send malicious payloads.
2. **Target Origin in `postMessage`**:
   - Sending messages via `targetWindow.postMessage(data, '*')` broadcasts sensitive data to whichever origin currently occupies the target window. Always specify the exact target origin.

---

## DOM Clobbering Patterns

1. **Global Variable Overwriting**:
   - Web browsers automatically create global references on `window` for HTML elements with `id` or `name` attributes (e.g. `<form id="config">` creates `window.config`).
   - If client-side JavaScript reads an uninitialized or expected configuration object from `window` (e.g. `const endpoint = window.apiConfig?.url || '/default'`), an attacker able to inject safe HTML markup can clobber `window.apiConfig` and redirect API traffic or script imports.
2. **Remediation**:
   - Explicitly declare variables (`const`, `let`) rather than relying on global window properties.
   - Use `Object.freeze()` on sensitive configuration objects before rendering untrusted markup.
   - Sanitize markup using DOMPurify with `SANITIZE_DOM: true`.

---

## Client-Side Authorization Illusions

- **Hiding UI Elements**: Disabling a "Delete User" button, hiding an admin panel navigation item, or redirecting via client-side route guards is a UX convenience, **not a security control**.
- **Rule**: If an authenticated non-admin user can issue the underlying API request (`DELETE /api/users/42`) and have it succeed, it is a Critical Broken Access Control vulnerability on the backend (`references/auth-authz.md`).
