# Review Anti-Patterns & False-Positive Guardrails

This reference provides strict guardrails against false positives, speculative warnings, style policing, and out-of-scope reviews.

## The Golden Rule of Code Review
> "Suspicious code is not a defect until a concrete failing path or violated invariant is demonstrated."

---

## 1. Explicit False-Positive Guardrails
The following patterns must NEVER be automatically flagged as defects without proving a concrete failing execution path:

1. **Intentional Nullable Values**:
   - Variables, arguments, or returns explicitly typed or documented as optional/nullable, properly handled by downstream checks.
2. **Documented Fallbacks**:
   - Safe fallback expressions (`val ?? defaultVal`, `dict.get('k', default)`) where the fallback is the intended business contract.
3. **Safe Idempotent Retries**:
   - Retries on idempotent read operations (GET, HEAD, OPTIONS) or operations guarded by database unique constraints / idempotency keys.
4. **Intentionally Retained Backward-Compatible Branches**:
   - Deprecated functions, legacy query parameter shims, or compatibility shims preserved for older consumers.
5. **Correct Try/Finally Cleanup**:
   - Resources closed inside `finally`, Go `defer`, Python `with`, or C# `using` blocks.
6. **Atomic Transactions**:
   - Operations enclosed in a single database transaction block or atomic SQL update (`UPDATE ... WHERE ...`).
7. **Expected Lightweight React Re-renders**:
   - Standard React component rendering without state corruption or perceptible lag. Do not demand `useMemo` or `useCallback` everywhere.
8. **Deliberate Lazy Loading**:
   - Dynamic imports, deferred initializations, or on-demand loading designed to reduce startup time.
9. **Defensive Validation**:
   - Additional boundary guards or runtime sanity checks that protect against unexpected upstream errors.
10. **Safe Parameterized Queries**:
    - Queries using driver parameter placeholders (`?`, `$1`, `:param`). Never flag a query because it calls a SQL function if parameters are safely bound.
11. **Documented Configuration Behavior**:
    - Default timeouts, cache TTLs, or pool sizes that match documented project standards.
12. **Intentional Feature Flags**:
    - Conditional branches gating incomplete or canary features behind verified flags.
13. **Intentionally Ignored Exceptions**:
    - Swallowed exceptions that contain an explicit explanatory comment (e.g. `// Best effort cleanup, ignore if file already removed`).
14. **Optimization Opportunities Without Demonstrated Regression**:
    - Code that could theoretically run faster but introduces no regression and satisfies all SLAs.

---

## 2. Forbidden Review Practices
- **Pattern-Matching Warnings**:
  - Flagging code solely because a keyword appears (e.g., `TODO`, `any`, `as`, `Date`, `delete`, `exec`, `null`) without tracing data flow.
- **Speculative Hedges**:
  - Using phrases like "This might be an issue", "Potential problem under certain conditions", "Could possibly fail". If you cannot construct the failing path, do not report it.
- **Style, DRY & Cosmetic Feedback**:
  - Do NOT comment on variable names, indentation, line breaks, code aesthetic, or abstracting 2 identical lines into a helper unless it violates an enforced linter rule or causes a bug.
- **Upstream Invariant Ignorance**:
  - If an upstream guard (e.g. `if (!user) return;`) prevents a null dereference downstream, you must SUPPRESS any downstream null warning.

---

## 3. Mandatory Cross-Skill Handoffs
When an issue is outside `sultan-code-review`'s ownership boundary, perform an explicit handoff:

| Problem Domain | Responsible Skill | When to Route |
| :--- | :--- | :--- |
| **Deep Threat Modeling / Exploits** | `sultan-security` | Multi-step attack chains, CVSS scoring, zero-day threat analysis, penetration testing. |
| **Runtime Crash Diagnosis** | `sultan-debug` | Debugging existing production stack traces, reproducers, or live failing tests. |
| **Macro Architecture & ADRs** | `sultan-architecture` | Microservice splitting, event-driven migration, database topology changes. |
| **Behavior-Preserving Refactoring** | `sultan-refactor` | Code deduplication, method extraction, decoupling spaghetti classes. |
| **Profiling & Performance Benchmarking** | `sultan-performance` | Profiling slow queries, measuring flamegraphs, N+1 query benchmark proof. |
| **Test Implementation** | `sultan-unit-test` | Writing complete test suites, mocking frameworks, test runner setup. |
| **Green-field API Design** | `sultan-api-design` | Designing new REST/GraphQL APIs from scratch with pagination and error schemas. |
