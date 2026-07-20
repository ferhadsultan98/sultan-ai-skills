# Layer: Client Surface — Web/Browser

## XSS
- Trace: where untrusted data enters (URL param, user input, API response rendered without escaping) → which DOM sink receives it (`innerHTML`, `dangerouslySetInnerHTML`, `v-html`, direct DOM write) → which parsing context (HTML body, attribute, script, URL).
- Flag any place automatic framework escaping is deliberately bypassed (`dangerouslySetInnerHTML`, `{% safe %}`, `v-html`) with untrusted input reaching it.

## CSRF
- State-changing requests (not GET) — is there a CSRF token, or reliance on `SameSite=Strict/Lax` cookies plus origin validation?
- A cookie-authenticated endpoint with no CSRF protection and no `SameSite` restriction is exploitable by any page the user visits while logged in.

## Token storage
- Long-lived refresh tokens: should be in `HttpOnly` + `Secure` cookies, never `localStorage`/`sessionStorage` (readable by any injected script if XSS exists elsewhere).
- Short-lived access tokens: acceptable in memory (JS variable, not persisted storage) — flag if a long-lived token is found in `localStorage`.

## CSP
- Is there a Content-Security-Policy at all? A strict CSP (no `unsafe-inline`, no wildcard script-src) limits XSS impact even if an injection point exists elsewhere — its absence is not itself a finding but raises severity of any XSS finding on the same app.

## Client-side "security" that isn't
- Any auth/authorization decision made only in client-side JS (hiding a button, a route guard with no server-side enforcement) — flag as broken access control (layer-code.md A01), since the real check must exist server-side regardless of what the client does.
