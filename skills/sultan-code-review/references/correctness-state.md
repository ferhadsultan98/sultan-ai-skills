# Correctness & State Transitions Reference

This reference provides technical rules and verification patterns for detecting real logic, state, and type correctness defects in code diffs.

## Defect Proof Requirement
Suspicious logic is not a defect until a concrete execution path or state sequence proves an invariant violation.
Always determine:
1. **Precondition / Trigger**: Exact input values or state configuration.
2. **Execution Path**: The branch or sequence traversed.
3. **Violated Invariant**: The contract or assumption broken.
4. **Observable Failure**: Crash, corrupted state, silent incorrect calculation, or data loss.

---

## 1. Null, Undefined, and Optional Semantics
- **Unchecked Property Access / Dereferencing**:
  - Assuming an object, array element, or function return is non-null when schema, network, or upstream logic allows `null` or `undefined`.
  - In JavaScript/TypeScript: `foo.bar.baz` where `bar` can be nullish; optional chaining `foo?.bar.baz` that still causes `TypeError` on `baz`.
  - In Python: assuming `dict.get('key')` returns non-None before method invocation or subscripting; `None` attribute access (`AttributeError: 'NoneType' object has no attribute '...'`).
  - In Go: unchecked nil pointer dereference, nil map write (`panic: assignment to entry in nil map`).
  - In Java/Kotlin/C#: NullPointerException / NullReferenceException across unvalidated boundary boundaries.
- **Falsy Coercion vs Explicit Nullish Check**:
  - Using `||` instead of `??` when `0`, `""`, or `false` are valid business values (e.g., `timeout = config.timeout || 30` forces 0 to 30; `amount = count || 1` forces 0 to 1).
  - Python: `if not value:` treating empty string, `0`, or empty list as None when they represent distinct valid inputs.
- **Incorrect Fallback / Default**:
  - Fallback value violates downstream type or semantic expectation (e.g., fallback returns `{}` when caller expects `[]` or `null`).
  - Fallback executes side effect eagerly instead of lazily when not needed.

---

## 2. State Transitions & Invariant Violations
- **Invalid State Machine Transitions**:
  - Mutating entity to a target status without verifying current status (e.g., transitioning order from `CANCELLED` directly to `SHIPPED` because `status = req.status` is unconstrained).
  - Terminal states must be irreversible unless an explicit reopening flow with validation is defined.
- **Missing State Updates**:
  - Updating child entities or sub-resources without updating parent timestamp, revision counter, or aggregate status.
  - Partial status transitions where a flag (e.g., `is_active`) is flipped but dependent indices or references are not cleared.
- **Stale State Assumptions**:
  - Holding a cached copy of state in memory across an asynchronous boundary, network I/O, or user interaction, assuming state remains unchanged.
  - Mutating state after an operation failed, leaving memory out of sync with persistent storage.

---

## 3. Boundary Values & Collection Operations
- **Off-by-One & Slice Boundaries**:
  - Loop conditions `<` vs `<=`; 0-indexed vs 1-indexed pagination offsets (`offset = page * limit` skips page 1 when page is 1-indexed).
  - String/array slicing where end index is exclusive, dropping the final element or truncating tokens.
- **Empty & Singleton Collections**:
  - Calling `min()`, `max()`, `reduce()` without initial accumulator on potentially empty collections (`TypeError: Reduce of empty array with no initial value` or `ValueError: min() arg is an empty sequence`).
  - Accessing `items[0]` or `items[-1]` without verifying length > 0.
  - Partitioning/chunking algorithms that produce infinite loops on chunk size <= 0 or empty input.
- **Duplicate & Ordering Assumptions**:
  - Assuming set or dictionary iteration order is deterministic across engines, versions, or serialization boundaries.
  - Assuming input collection contains unique items without deduplication or unique key validation.
  - Unstable sorting algorithms breaking secondary ordering guarantees.

---

## 4. Branching, Logic & Type Coercion
- **Inverted or Incomplete Branching**:
  - Flawed boolean logic (De Morgan's laws errors: `!(a && b)` implemented as `!a && !b`).
  - Redundant or unreachable `else if` conditions shadowed by broader upstream condition.
  - `switch` statement missing `break` causing unintended fall-through.
- **Type Coercion & Comparison Traps**:
  - Loose equality `==` in JavaScript/PHP causing coercion anomalies (`0 == ""` is true, `null == undefined` is true, `false == '0'` is true).
  - Integer overflow or precision truncation with 64-bit integers in JavaScript (`Number.MAX_SAFE_INTEGER` 9,007,199,254,740,991) when parsing entity IDs or micro-currency amounts as floats instead of BigInt or strings.
  - String concatenation masquerading as addition (`"5" + 10 = "510"`).

---

## 5. Timezone, Locale & Date Parsing
- **Naive vs Aware Datetimes**:
  - Storing or computing naive timestamps (`datetime.now()`, `new Date()`) in systems serving multiple timezones.
  - Mixing naive and timezone-aware datetimes in Python causing runtime `TypeError`.
  - Deprecated naive UTC helpers (`datetime.utcnow()`); use `datetime.now(timezone.utc)`.
- **Lexicographical Date Comparison**:
  - Comparing date strings formatted as `DD/MM/YYYY` or `M/D/YYYY` with `<` or `>` instead of parsing into instants or using ISO 8601 (`YYYY-MM-DD`).
- **Timezone Boundary & DST Skews**:
  - Calculating duration or adding 24 hours (`+ 86400s`) across Daylight Saving Time boundaries causing 23-hour or 25-hour anomalies.
  - Using local midnight instead of UTC midnight for daily billing or quota resets.

---

## 6. Configuration, Parsing & Feature Flags
- **Environment Variable Coercion**:
  - In Node/Python/Go, environment variables are strings. Checking `if (process.env.FEATURE_ENABLED)` evaluates to `true` even when value is `"false"` or `"0"`. Must check `=== 'true'` or parse explicitly.
- **Parsing Mismatches & Truncation**:
  - Parsing port numbers, timeouts, or buffer limits without validation (`parseInt("abc")` -> `NaN` propagating into network configurations).
  - JSON parsing without error handling when reading from disk, cache, or external webhooks.
- **Feature Flag Invariants**:
  - Code assumes feature flag evaluates synchronously when client SDK requires initialization.
  - Missing fallback behavior when feature flag provider is unreachable or returns default error.
  - Feature flag branch mutates shared data structures causing inconsistent state when toggled dynamically.

---

## 7. Generated Code & Hallucinated APIs
- **Hallucinated Library APIs**:
  - Calling methods or passing options that do not exist in the installed library version (common in AI-generated pull requests).
  - Verifying method signatures against the repository's lockfile and dependency versions.
- **Over-Mocking Masking Real Defects**:
  - Unit tests that mock internal methods of the unit under test, verifying mock expectations rather than actual logic correctness.

---

## 8. Error Paths, Exception Swallowing & Failure Semantics
- **Swallowed Errors & Empty Catch Blocks**:
  - Catching exceptions without logging, reporting, or re-throwing, concealing production crashes and leaving upstream callers unaware of operational failure.
  - Distinguish intentional, documented ignores (e.g. `// Best-effort cache purge`) from accidental error swallowing that masks data corruption.
- **Wrong Fallback Shapes & Error Mapped to Success**:
  - Catch block returns a fallback value that violates the consumer's expected contract (e.g., returning `{}` or empty string when caller expects an array or domain entity).
  - Catch block returns HTTP 200 OK with an unhandled failure state or empty body, causing downstream clients to treat failed operations as successful.
- **Secondary Exceptions Masking Primary Failure**:
  - Error handlers or `finally` blocks that throw secondary exceptions (e.g., trying to close an already-null connection), completely masking the primary root-cause exception.
- **Fail-Open vs Fail-Closed Defects**:
  - Security, authorization, or rate-limiting guards failing open on exception, granting unauthorized access when downstream checks error.
  - Core transaction flows failing closed on optional telemetry or metric reporting failures, aborting critical user transactions over non-critical side effects.

