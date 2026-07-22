# Refactor Patterns Reference

## Contents

- Extract, inline, and explanatory-variable transformations
- Parameter objects and named constants
- Conditional polymorphism and ownership moves
- Strangler evolution and refactoring anti-patterns

A refactor is a behavior-preserving structural change. Every pattern below comes with its risk level, minimum safety net requirement, and rollback strategy. Apply the smallest pattern that solves the problem — never use a larger-scope pattern when a smaller one is sufficient.

---

## Pattern 1: Extract Function

**Use when**: a block of code inside a function is doing one identifiable sub-task that could be named and tested independently. Ideal trigger: the same block appears in more than one place, or the function has more than one level of abstraction.

**Steps**:
1. Identify the exact lines that form the sub-task.
2. Create a new function with a name that states what it does (not how).
3. Replace the original lines with a call to the new function.
4. Run tests. If there are none, write a characterization test for the original function's output first.

**Risk level**: Low — isolated change, easy to verify.
**Rollback**: inline the extracted function back.
**Watch for**: extracting something that relies on local mutation of surrounding state — passing it as a parameter makes the dependency explicit (which is good) but requires understanding all the data flow first.

---

## Pattern 2: Inline Function

**Use when**: a function is called only once and its body is as clear as its name, or a previously-extracted function turns out to add indirection without adding clarity.

**Steps**:
1. Confirm the function has only one call site (grep first).
2. Replace the call site with the function's body.
3. Delete the function.
4. Run tests.

**Risk level**: Low.
**Rollback**: extract the function again.
**Watch for**: functions called only once today but expected to be called from multiple places soon — inline only if the indirection genuinely adds no value.

---

## Pattern 3: Extract Variable / Introduce Explaining Variable

**Use when**: a complex boolean condition or calculation is hard to read inline.

```python
# Before
if user.created_at < cutoff and not user.is_verified and user.plan == "trial":

# After
is_expired_trial = user.created_at < cutoff and not user.is_verified and user.plan == "trial"
if is_expired_trial:
```

**Risk level**: Minimal — no behavior change, just naming.
**Rollback**: inline the variable.

---

## Pattern 4: Introduce Parameter Object

**Use when**: several conceptually related parameters travel together across call sites and their independent ordering/meaning causes change risk. Parameter count alone is not the trigger.

**Steps**:
1. Create the new type with the same fields as the parameters.
2. Update the function signature to accept the new type.
3. Update all call sites (grep first to find them all).
4. Run tests across all call sites.

**Risk level**: Medium — touches all call sites, easy to miss one.
**Rollback**: expand back to individual parameters.
**Watch for**: if the parameters aren't actually related (they're just co-incidentally always passed together), the grouping adds confusion — verify they belong together conceptually before grouping.

---

## Pattern 5: Replace Magic Number/String with Named Constant

**Use when**: a literal value appears multiple times with no explanation of its meaning.

```python
# Before
if attempts > 3:
if timeout > 30:

# After
MAX_LOGIN_ATTEMPTS = 3
SESSION_TIMEOUT_SECONDS = 30
```

**Risk level**: Minimal.
**Rollback**: inline the constant.
**Watch for**: constants that are "magic" only to new readers but are domain-standard (HTTP 200, port 443) — naming these can be done but isn't always necessary.

---

## Pattern 6: Replace Conditional with Polymorphism

**Use when**: a function contains a switch/if-elif chain that branches on a type/tag field, and new types are expected to be added. Each branch does the same kind of operation but with different logic.

**Steps**:
1. Define a common interface/base class with the method all branches implement.
2. Create one subclass per branch, moving each branch's logic into its `method()` implementation.
3. Replace the conditional with a polymorphic dispatch (factory + method call).
4. Run tests — the external behavior is identical.

**Risk level**: High — touches multiple files, changes structure significantly.
**Safety net required**: full test coverage of every branch before starting, characterization tests if coverage is missing.
**Rollback**: revert to the conditional — keep the old version in a branch until the refactor is verified in production.
**Watch for**: this is only appropriate when behavior genuinely varies by type and new types will be added. If the switch has 2 branches and will never have more, polymorphism is over-engineering.

---

## Pattern 7: Move Function / Move Class

**Use when**: a function uses data/methods from another class/module more than from its own host, or a module has grown to contain unrelated concerns.

**Steps**:
1. Identify the target module (where the function belongs based on data access).
2. Copy the function to the target, run tests.
3. Change the original to a thin forwarding wrapper that calls the new location.
4. Update all callers to import/call from the new location (grep first).
5. Delete the forwarding wrapper once all callers are migrated.

**Risk level**: Medium — import paths change, IDEs may not catch all usages.
**Rollback**: move the function back, the forwarding wrapper pattern makes this easy.

---

## Pattern 8: Strangler Fig (Large Module / Monolith Decomposition)

**Use when**: a large module (or monolith) must be incrementally replaced without a big-bang rewrite. Named after the Strangler Fig tree that grows around a host.

**Steps**:
1. Add a routing/adapter layer in front of the old module.
2. Implement one feature/endpoint at a time in the new structure, behind the adapter.
3. Route traffic for that feature to the new implementation.
4. Verify in production. Only then move the next feature.
5. Once all features are migrated, remove the adapter and delete the old module.

**Risk level**: High — requires maintaining both old and new systems in parallel.
**Safety net required**: comprehensive integration tests, feature flags for routing control.
**When NOT to use**: when the codebase is small enough that a direct restructure is verifiable end-to-end. Strangler Fig has real operational overhead — apply it only to systems where a direct cut-over is genuinely too risky.
**Rollback**: route all traffic back to the old implementation via the adapter — instant.

---

## Anti-Patterns (What NOT to Do)

- **"Refactoring" while also fixing a bug**: split into two commits. A refactor commit should have a diff that, when applied to the old code, produces behavior-identical code. A bug fix changes behavior by definition.
- **Renaming everything in one pass**: rename one thing, run tests, commit. Renaming 50 things at once makes it impossible to bisect a breakage.
- **Premature abstraction**: extracting to a base class / interface before there are 3+ concrete cases. Wait for the third case before generalizing — "rule of three."
- **Refactoring without a trigger**: "this looks messy" alone is not enough. Valid triggers: code is about to be changed for a feature/fix (make-it-easy-first), the same bug was fixed in multiple places, a review flagged structural risk.
