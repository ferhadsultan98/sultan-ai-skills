# Sultan Skills: Global Architecture & Operating Contract

## Contents

- Purpose & authority
- The 22 engineering disciplines
- Core operating principles
- Primary vs supporting skill model
- Mandatory handoff protocol
- Explicit activation vs semantic routing
- Frontend trio disambiguation standard
- Canonical skill directory standard
- Evaluation framework & claim discipline

---

## 1. Purpose & Authority

This contract defines the global architectural rules, routing boundaries, coexistence constraints, and evaluation standards for the `Sultan-Skills` ecosystem. It is the binding reference across all 22 engineering disciplines to ensure that when individual skills are deepened or refactored, ecosystem-wide boundaries remain deterministic, non-overlapping, and verifiable.

---

## 2. The 22 Engineering Disciplines

The ecosystem provides 22 specialized, staff-level agent skills divided into engineering domains:

| Category | Skills |
| :--- | :--- |
| **Analysis & Review** | `sultan-code-review`, `sultan-security`, `sultan-research` |
| **Architecture & Systems** | `sultan-architecture`, `sultan-api-design`, `sultan-data-pipeline`, `sultan-db-migration` |
| **Diagnostics & Operations** | `sultan-debug`, `sultan-incident`, `sultan-observability`, `sultan-performance` |
| **Implementation & Quality** | `sultan-frontend`, `sultan-frontend-design`, `sultan-ui-ux`, `sultan-a11y`, `sultan-refactor`, `sultan-unit-test`, `sultan-git-commit`, `sultan-docs` |
| **Coordination & Utilities** | `sultan-crew` (4 subagents), `sultan-help`, `sultan-stats` |

---

## 3. Core Operating Principles

1. **Trace Before Claiming, Measure Before Optimizing, Verify Before Shipping**:
   Every claim, finding, performance recommendation, or fix must be grounded in actual code, runtime evidence, profiler data, or primary documentation. Speculative "hedges" without trace evidence are prohibited.
2. **One Skill, One Job**:
   Each skill owns a single, cohesive discipline. A skill must never silently absorb the responsibilities of an adjacent skill.
3. **Progressive Disclosure**:
   `SKILL.md` is the concise control plane (under 500 lines). Deep checklists, layer references, and mode templates live in support files and are loaded only when the task context requires them.
4. **Strict Output Contract**:
   Outputs are structured, predictable, and free of conversational preamble. If no defect or issue is identified in the reviewed scope, the skill emits its defined zero-defect confirmation rather than inventing issues.
5. **Non-Destructive Execution**:
   Skills must never execute destructive commands (`git reset --hard`, `git clean -fd`, `rm -rf`, force push, drops) or run live exploit payloads without explicit, informed user confirmation.

---

## 4. Primary vs. Supporting Skill Model

Every engineering task in the ecosystem operates under a strict single-primary authority model:

### A. Primary Skill
- **Definition**: The single authority chosen to drive the user's primary requested outcome.
- **Authority**: Owns the execution workflow, makes the final determination, and enforces its output contract.
- **Precedence**: Determined by the requested **deliverable**:
  - Code diff review -> `sultan-code-review`
  - Exploit path / threat model -> `sultan-security`
  - Active live outage mitigation -> `sultan-incident`
  - Post-incident root cause diagnosis -> `sultan-debug`
  - Visual code deliverable from scratch -> `sultan-frontend-design`
  - Framework integration / existing app state -> `sultan-frontend`
  - Wireframe / UX critique with no code -> `sultan-ui-ux`
  - Formal WCAG 2.2 AA certification -> `sultan-a11y`

### B. Supporting Skill
- **Definition**: An adjacent discipline that provides bounded domain input, a verification checklist, or a follow-up check to the primary skill.
- **Constraints**:
  - A supporting skill **never** takes over the turn or displaces the primary skill's output contract.
  - A supporting skill **never** alters files outside the primary skill's owned scope.
  - Supporting input is incorporated as bounded evidence within the primary workflow.

### C. Must_Not_Select
- **Definition**: Explicitly excluded competing skills for a given query type.
- **Purpose**: Prevents split authority, contradictory guidance, and semantic confusion during routing.
- **Rule**: If a query is routed to `primary`, no skill listed in `must_not_select` may be activated for that turn.

---

## 5. Mandatory Handoff Protocol

When an active skill encounters a requirement outside its owned scope, it must execute a **Mandatory Handoff**:

```text
[Current Skill] -> Halts out-of-scope work -> Emits explicit handoff banner -> [Target Specialist Skill]
```

### Handoff Rules:
1. **Diff Bug vs. Threat Model**: `sultan-code-review` reviews introduced bugs in a diff; if deep exploitability analysis is required, it hands off to `sultan-security`.
2. **Live Impact vs. Diagnosis**: `sultan-debug` hands off immediately to `sultan-incident` if active production customer impact is ongoing. `sultan-incident` hands off to `sultan-debug` once impact is stabilized.
3. **System Boundary vs. Local Code**: `sultan-architecture` hands off local behavior-preserving deduplication to `sultan-refactor`. `sultan-refactor` hands off cross-service boundary changes to `sultan-architecture`.
4. **Schema Lock vs. Query Speed**: `sultan-performance` hands off DDL lock and zero-downtime expand-contract rollout to `sultan-db-migration`.
5. **Design vs. Implementation vs. WCAG**:
   - `sultan-ui-ux` hands off code implementation to `sultan-frontend` or `sultan-frontend-design`.
   - `sultan-frontend-design` hands off non-visual state architecture to `sultan-frontend`.
   - Both hand off formal WCAG 2.2 verification to `sultan-a11y`.

---

## 6. Explicit Activation vs. Semantic Routing

The ecosystem supports two activation pathways with verified runtime semantics:

### A. Semantic Routing (Natural Language)
- Powered by the `description` field in each `SKILL.md` frontmatter.
- The host LLM platform compares the user's prompt against all skill descriptions and activates the best match.
- Must be protected against collisions using narrow, precise capability descriptions.

### B. Explicit Slash Command (`/sultan-*`)
- Verified runtime behavior:
  1. Handled by the `UserPromptSubmit` hook in `hooks/sultan-activation-tracker.js`.
  2. When `/sultan-<skill>` is detected, it writes the skill name to `~/.claude/.sultan-active` (for statusline display).
  3. It returns an `additionalContext` message: `Sultan Skills: <skill> activated for this turn.`.
  4. **Runtime Reality**: The hook is an **activation tracking and prompt notification mechanism**. It does **not** directly inject the complete markdown body of `SKILL.md` into the model prompt. Loading the actual skill instructions relies on the host platform's native agent skills engine.
  5. Therefore, documentation must never claim that explicit activation "guarantees hard-coded instruction injection". It guarantees deterministic tracking and strong prompt-level routing context.

---

## 7. Frontend Trio Disambiguation Standard

To eliminate routing collisions among frontend skills, the following strict tri-part division is enforced:

```text
+----------------------------------------------------------------------------------------------------+
|                                      FRONTEND TRIO BOUNDARIES                                      |
+--------------------------+-----------------------------------+-------------------------------------+
| Skill                    | Core Deliverable                  | When to Use                         |
+--------------------------+-----------------------------------+-------------------------------------+
| sultan-ui-ux             | Design spec, state matrix,        | - User journey & UX flow design     |
|                          | interaction rules, critique       | - Wireframing, information arch     |
|                          | (NO code deliverable)             | - Design critique from screenshot   |
+--------------------------+-----------------------------------+-------------------------------------+
| sultan-frontend-design   | Visual direction, design tokens,  | - Zero-to-one landing pages         |
|                          | full working visual frontend code | - Polished visual web apps/screens  |
|                          | (CODE deliverable from scratch)   | - Editorial, Apple, Luxury styles   |
+--------------------------+-----------------------------------+-------------------------------------+
| sultan-frontend          | Framework state, hydration fix,   | - Implementing pre-approved designs |
|                          | server/client component boundary, | - Complex React/Vue/Svelte state    |
|                          | data flow in existing application | - SSR, forms, rendering performance |
+--------------------------+-----------------------------------+-------------------------------------+
```

### Ambiguous Prompt Resolution:
- *"Build a beautiful login page from scratch"* -> `sultan-frontend-design` (visual code deliverable requested).
- *"Critique our checkout flow and specify edge-case states"* -> `sultan-ui-ux` (critique/specification, no code deliverable).
- *"Implement the approved user profile Figma in our Next.js app"* -> `sultan-frontend` (implementing approved design into existing framework state).
- *"Fix hydration mismatch and re-renders on the dashboard"* -> `sultan-frontend` (existing app rendering correctness).
- *"Audit keyboard focus and color contrast on this modal"* -> `sultan-a11y` (formal WCAG conformance).

---

## 8. Canonical Skill Directory Standard

All skills in the ecosystem adhere to the following target structural standard:

```text
sultan-<name>/
├── SKILL.md              # Frontmatter (name, description) + Role + Workflow + Output + Boundaries (<= 500 lines)
├── agents/
│   └── openai.yaml       # Interface metadata, short_description (25..64 chars), default_prompt
├── references/           # Optional: Modular progressive disclosure checklists and technical guides
├── scripts/              # Optional: Deterministic, read-only evidence collector scripts (zero dependencies)
├── evals/
│   ├── evals.json        # Schema v2: Output-quality cases and trigger test cases
│   └── files/            # Optional: Test fixtures, transcripts, or sample assets
└── assets/               # Optional: Static schemas, templates, or media
```

*Note: Existing flat support files (`*-checklist.md`, `layer-*.md`) in root skill directories remain valid until scheduled migration to avoid breaking references.*

---

## 9. Evaluation Framework & Claim Discipline

### A. Evaluation Taxonomy
The test suite distinguishes seven specific evaluation categories:
1. **Positive Functional**: Demonstrates correct detection and remediation of real defects.
2. **Negative Functional**: Demonstrates verification of clean/correct patterns without inventing false positives.
3. **Adversarial**: Tests resilience against misleading prompts, syntax lures, and disguised safe patterns.
4. **Ambiguous**: Validates boundary rationale and handoff decisions between competing skills.
5. **Routing**: Validates correct primary selection from natural language queries.
6. **Coexistence**: Validates that no two skills claim exclusive ownership of the same defined case.
7. **Regression**: Validates that previously fixed behavioral defects remain resolved.

### B. Claim Discipline Standard
- **Forbidden**: Absolute claims such as *"all skills can never conflict"* or *"guaranteed 100% bug detection"*.
- **Required**: Fact-grounded statements such as *"All currently defined coexistence and routing cases passed"* or *"Verified against current test corpus with 0 failures"*.
- Untested behavior, unreviewed runtime environments, and third-party dependencies outside the inspected scope must always be explicitly stated as uninspected.
