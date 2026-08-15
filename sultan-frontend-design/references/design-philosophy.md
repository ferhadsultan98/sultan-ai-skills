# Design Philosophy

The gap between a generic AI interface and a professional one is rarely code quality — it's that the generic version never decided what the product actually is before styling it. LLMs default to the statistically most common pattern in training data: Inter or a system font, a blue-to-purple gradient hero, four cards in a grid, 12–16px radius on everything, soft shadows on everything. That default is not neutral — it is a specific, recognizable look, and recognizable-as-default is the opposite of professional.

## The one rule everything else follows

**Decide what the product is before deciding what it looks like.** A visual system is a consequence of product personality, not a coat of paint applied after. Fintech dashboard, luxury hotel site, developer SaaS tool, healthcare portal, and fashion marketplace should never be reachable by re-skinning the same template — if swapping the copy is the only thing that changed, the design step didn't happen.

## Personality-first, not template-first

Before any component or color is chosen, name the product's personality in concrete terms, not adjectives:

- What does this product want the user to *feel* in the first 3 seconds — reassured, impressed, efficient, calm, excited?
- What is the user's actual state of mind arriving here — evaluating a purchase, scanning for one number, killing time, in a hurry, doing focused work for hours?
- What would make this product *lose* trust — slowness, clutter, condescension, looking cheap, looking untrustworthy with money/health data?

Those answers determine density, motion, color temperature, and copy tone — not a "pick a vibe" menu. A trading dashboard used for hours a day at speed wants density, muted neutrals, and near-zero motion. A luxury villa booking site wants generous whitespace, large imagery, and slow, confident pacing. Both are "modern" — they are not the same design.

## Restraint is a skill, not a default

Generic AI output over-uses effects because each one is individually easy to add and demos well in isolation. A professional interface earns each visual device:

- A gradient is used when it encodes real meaning (a data range, a brand gradient that's part of an actual identity) — never as ambient decoration behind a hero headline.
- A shadow exists to communicate elevation/interactivity for one specific element (a floating action button, an open dropdown) — not as a default on every card.
- Every animation has a named purpose (orient, confirm, direct attention, preserve continuity) — see the choreography contract in `sultan-ui-ux`'s `motion-and-immersion.md` for the full contract when motion is warranted at all.
- Whitespace is proportional to the confidence and price point of the product — more space reads as more expensive/considered, not as "unfinished."

If you cannot state *why* a visual device is there in one sentence tied to the product, remove it.

## Specificity beats decoration

The fastest way to make an interface feel designed rather than generated is specificity in content and structure, not added ornamentation:

- Real, product-specific copy instead of generic placeholder phrases ("Streamline your workflow", "Everything you need in one place"). Write copy that could only belong to this product.
- Numbers, states, and data that look like real usage (realistic names, realistic dollar amounts, realistic dates) instead of Lorem Ipsum or `Item 1`, `Item 2`, `Item 3`.
- Layouts that respond to actual content hierarchy — the most important number/action on the page is the largest and most isolated element, not merely first in DOM order.
- Asymmetry and intentional variation where the content justifies it, instead of forcing every section into an identical N-column card grid.

## One system, applied everywhere

Pick a design system once (Phase 5 in SKILL.md) and never deviate from it inside a single build. Consistency compounds — a slightly-off spacing value on one card is invisible in isolation but breaks the sense that a human considered the whole screen. Inconsistency, not any single ugly choice, is what most reliably reads as "AI-generated."

## Read next

- `anti-patterns.md` for the concrete list of tells to avoid and why.
- `prompt-expansion.md` for how to turn a one-line request into the brief that feeds this philosophy.
