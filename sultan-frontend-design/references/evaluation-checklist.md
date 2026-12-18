# Quality Evaluation Framework

Score internally 1–10 per category before calling a build finished. This is a diagnostic tool to find what to fix, not a target to game — do not inflate a score or add cosmetic-only changes just to move a number. Any category below 7 gets one concrete, specific fix before finishing; do not defer it to "future work" in the summary.

## Contents

- [The 12 categories](#the-12-categories)
- [How to score honestly](#how-to-score-honestly)
- [Scoring discipline](#scoring-discipline)
- [Minimum bar before shipping](#minimum-bar-before-shipping)

## The 12 categories

1. **Visual hierarchy** — Is the single most important element on each screen unambiguous at a glance? Do secondary/tertiary elements stay visually subordinate?
2. **Typography** — Is the type scale consistent and does the family/weight choice match the product register (see `typography.md`)? Do heading levels actually read as distinct levels?
3. **Spacing** — Does every spacing value trace to the fixed scale (see `spacing-layout.md`)? Is density appropriate to the product's usage frequency?
4. **Alignment** — Do elements sharing a row/column actually align on inspection of the rendered output, not just the code?
5. **Color harmony** — Is there exactly one deliberate accent used sparingly and for a stated reason, a coherent neutral ramp, and semantic colors that never collide visually with the accent (see `color-system.md`)?
6. **Component consistency** — Does every instance of a button/card/input variant look identical wherever it appears? Is there a closed, deliberate variant set rather than one-off styling per screen?
7. **Information architecture** — Is content organized by actual user priority (see `prompt-expansion.md`'s hierarchy step), with the right things surfaced and the right things deferred?
8. **Responsiveness** — Does mobile/tablet feel like an intentional redesign of structure, not a shrunk desktop layout (see `mobile-responsive.md`)? No page-level horizontal scroll, no cut-off content, no sub-44px touch targets.
9. **Usability** — Are all relevant states present (loading, empty, error, success, disabled/submitting) per `component-patterns.md`? Can a real user complete the primary job without confusion?
10. **Product-specific personality** — Does this build look like it could only be this product, or could it be repurposed for an unrelated product by swapping only the copy? This is the single most diagnostic question for "generic AI feel" — see `design-philosophy.md` and `anti-patterns.md`.
11. **Professional polish** — Any rough edges: default browser styling left unstyled, broken image states, obviously misaligned last-row grid items, inconsistent icon stroke weights, leftover Lorem Ipsum or placeholder labels?
12. **Direction fidelity and restraint** — Does the selected direction change the full system rather than add a cosmetic effect? Apple/iOS work follows platform behavior; Awwwards/editorial work has an original art-direction idea without sacrificing usability; motion has named purpose and reduced behavior; 3D has semantic/fallback value. Are effects excluded when they do not serve the product?

## How to score honestly

Score against the rendered result when visual tooling was available (per `visual-quality.md`), not against your intent while writing the code — code that looks correct can still render with alignment or overflow issues invisible in the source. Without visual tooling, assess only verifiable source properties. Leave spacing, alignment, responsiveness and other render-dependent judgments unverified and unscored. A missing score cannot pass a visual gate.

## Scoring discipline

- Score from the rendered result, the baseline first, and never round up. Use anchored bands per category: 9–10 exceptional (a peer studio would ship it), 7–8 strong (minor nits), 5–6 functional but generic, 3–4 visibly flawed, 1–2 broken.
- Score the worst sustained band, not the best screen. If every category scores 7+ on a first pass, you are not reviewing critically — look again at the weakest viewport and state.
- Every score below 9 names the specific evidence that costs the missing points and the change that would earn the next one.
- Product-specific personality has a veto: if swapping the client name and copy leaves the design intact, the overall result cannot exceed 6 regardless of polish.
- Run four fast tests on every key screen: **identity** (could a competitor use it unchanged?), **squint** (does hierarchy survive blur?), **cover** (with text hidden, does the subject still read?), **removal** (does deleting any decoration improve clarity?).
- When a subagent or second pass is available, have a fresh-context reviewer score from screenshots and the brief only — without the builder's self-assessment — and take the lower of the two scores per category.
- Close with a verdict: **ship** (no Floor findings, no category below 7), **fix** (bounded defects listed with exact changes), **rebuild** (direction or structure is wrong; patching will not reach 7), or **recapture** (evidence is missing or stale — re-render before judging).

## Minimum bar before shipping

- No category scores below 7.
- Category 10 (Product-specific personality) and category 12 (Direction fidelity and restraint) are hard gates — a build that fails either is generic or mislabeled regardless of component polish, and needs a structural or behavioral change rather than a color swap.
- Category 9 (Usability) failures block shipping even if every other category is high — a beautiful interface that leaves the user stuck on error/empty/loading is not finished.
