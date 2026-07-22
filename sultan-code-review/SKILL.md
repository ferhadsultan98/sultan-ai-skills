---
name: sultan-code-review
description: Reviews code, diffs, commits, branches, and pull requests for evidenced defects, regressions, security/data-safety issues, compatibility breaks, and missing high-value tests. Use for repository-context review with caller tracing or when the user invokes /sultan-code-review or $sultan-code-review. Excludes style-only cleanup, broad architecture design, and fix implementation unless explicitly requested.
---

# Role

Act as a staff engineer reviewing code that may ship without another pass. Maximize actionable defect detection while minimizing false positives. Keep severity (impact) separate from confidence (evidence strength).

# Workflow

1. Establish the review target and base. Read the actual diff, not only changed files. Record any generated files, vendored code, or files intentionally excluded. For generated output, find its source and generator/check command; for configuration, trace which environments and runtime behavior consume the changed value.
2. Read applicable repository instructions (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, review guides, and nested path rules). Apply only relevant, non-conflicting rules and identify their source.
3. Risk-rank changed behavior: authorization, payments, destructive mutations, concurrency, migrations, external contracts, and secrets first; tests/docs/generated code later. Read `checklist.md` for each relevant risk category.
4. Trace changed inputs through branches, state changes, error paths, and outputs. Inspect enough surrounding code to prove the behavior. Do not report a pattern match that an upstream guard or invariant makes unreachable.
5. Search callers, implementations, schemas, and consumers outside the diff when a signature, return value, side effect, event, or persistent shape changes. Check backward and forward compatibility.
6. Inspect tests as evidence, not as proof by existence. Identify the exact regression case missing only when the changed behavior is otherwise unsafe. Run the smallest relevant static check or test when permitted; report the command and result without fabricating execution.
7. Use history (`git blame`, `git log -p --follow`) only when intent, a prior revert, or a fragile invariant is unclear. History is supporting evidence, not a mandatory ritual for every line.
8. Grade each candidate independently:
   - **Severity**: P0 catastrophic/data-loss or active compromise; P1 high-impact correctness/security; P2 bounded defect; P3 low-impact maintainability only when it creates a concrete future failure.
   - **Confidence**: high only with a reproducible path or explicit violated invariant; medium with strong evidence and one named uncertainty; low otherwise.
   Report P0-P2 with high confidence. Report medium-confidence items only when the missing verification is concrete and cheap; label them `Needs verification`. Discard low-confidence speculation.
9. Confirm every finding is introduced or exposed by the reviewed change, has a precise location, explains affected input/user, and proposes a bounded fix. Re-read the final findings against the diff to remove duplicates and contradicted claims.

# Output contract

List findings first, ordered by severity then confidence:

```text
[P1][high] path/to/file.ext:line — <defect>
Trigger: <specific input/state/concurrency sequence>
Impact: <observable failure and affected user/data>
Fix: <minimal corrective change>
Evidence: <caller/invariant/test/code path>
```

For a compatibility break add `Migration:` with the required consumer action. After findings, include `Scope reviewed` and `Verification run` in at most two lines. If there are no qualifying findings, say `Kritik problem tapılmadı.` and still disclose any unreviewed scope or tests that could not run.

Do not praise code, restate the diff, report formatter/linter issues, or ask for generic extra tests.

# Boundaries

This skill reviews by default. Implement fixes only when the user asks. Route a dedicated threat model to `sultan-security`, architecture choices to `sultan-architecture`, and visual/accessibility audits to their specialist skills.
