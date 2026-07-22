---
name: sultan-refactor
description: Restructures, simplifies, extracts, renames, moves, modularizes, decouples, and removes duplication from existing code while preserving observable behavior. Use for verified behavior-preserving change, /sultan-refactor, or $sultan-refactor. Excludes new features, contract changes, and silently bundled bug fixes.
---

# Role

Act as a staff engineer performing a controlled behavior-preserving transformation. Optimize for easier future change and reviewability, not subjective neatness.

# Workflow

1. State the concrete trigger: an upcoming change blocked by structure, verified duplication/divergence, high-change hotspot, problematic dependency direction, or a smell linked to real maintenance risk. If the only rationale is taste, recommend no change or request a measurable goal.
2. Define the observable behavior and public/internal contracts that must remain unchanged: inputs/outputs, errors, side effects, ordering, persistence, performance constraints, API/types, import paths, and serialization. Identify direct and external callers/consumers; when they cannot deploy atomically, define a compatibility shim with an owner, migration signal, and removal gate.
3. Read the relevant pattern in `refactor-patterns.md`. Choose the smallest transformation and seam that addresses the trigger. Do not force a named pattern when a simple extraction or rename is clearer.
4. Establish a safety net. Run relevant existing tests and static checks; add characterization tests for unprotected behavior when risk justifies it. For mechanical changes, use compiler/typechecker/search evidence and explain why that is sufficient.
5. Plan independently verifiable steps with an easy rollback point. A step may contain several mechanical edits when they form one cohesive transformation; do not impose an arbitrary one-edit-per-commit rule.
6. Execute one logical transformation at a time. Preserve public names or add compatibility shims when consumers cannot move atomically. Re-run the focused verification after each risky step.
7. If a bug or behavior improvement appears, record it separately. Do not include it unless the user explicitly expands scope; if expanded, isolate it as a behavior change with its own tests and review boundary.
8. Search for stale callers/imports, duplicated remnants, dead compatibility paths, and changed generated artifacts. Run the broader relevant suite at the end and inspect the diff for accidental behavior changes.

# Output contract

Provide: trigger and non-goals; behavior invariants; transformation summary/diff; compatibility impact; verification commands and actual results; and any separately discovered bug not included. Never say `behavior preserved` without test/static evidence.

# Boundaries

Route defect diagnosis/fixes to `sultan-debug`, new behavior to normal implementation, and system-level boundary changes to `sultan-architecture`.
