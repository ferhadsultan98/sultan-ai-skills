# Anti-Patterns to Avoid by Default

These are the specific, recognizable tells of generic AI-generated UI as of 2026 — patterns that are individually harmless but, because every AI tool defaults to them from training-data statistics, immediately signal "generated, not designed" when present together. Avoid them by default; only use one deliberately when the specific product register genuinely calls for it, and be able to state why in one sentence.

## Contents

- [Visual tells](#visual-tells)
- [Layout tells](#layout-tells)
- [Copy tells](#copy-tells)
- [Interaction tells](#interaction-tells)
- [Checkable version](#checkable-version)
- [Why these happen](#why-these-happen)

## Visual tells

- **The purple-to-pink (or blue-to-purple) gradient hero background.** The single most recognizable AI-generated-site signature. Do not use a decorative gradient behind a hero headline by default — see the gradient rule in `color-system.md`.
- **Gradient text on headlines or metric numbers.** Purely decorative gradient-filled text with no functional meaning.
- **Uniform 12–16px border radius on literally every element** (buttons, cards, inputs, images, badges) with no variation by role. See the radius-by-role system in `design-system.md`.
- **Excessive glassmorphism** (frosted-glass translucent panels) applied as a default aesthetic rather than for one deliberate elevated surface with a real reason.
- **Soft drop shadow on every card at rest**, making nothing actually read as elevated because everything has the same shadow.
- **Defaulting to Inter/system-font with no consideration** of whether the product register calls for something with more character. Inter is a legitimate choice for dense UI — it's a tell only when chosen by default rather than by reason.
- **Arbitrary, ungrounded accent colors** chosen for no stated functional/category reason — see `color-system.md`.
- **Decorative blobs, mesh gradients, or abstract shapes filling empty space** instead of real content or a considered whitespace decision.
- **Excessive badge/pill usage** — labeling everything with a colored pill (status pills on things that don't need status, "NEW" badges everywhere) until badges stop meaning anything.

## Layout tells

- **The repeated 3-or-4-card grid as the default answer to everything**, regardless of whether the content actually has 3–4 parallel items or whether a different structure (comparison table, single detailed panel, timeline) would represent the content better.
- **Giant, vague hero text with no specific claim**, used as a default opener regardless of whether the product's confidence level or value proposition supports that scale.
- **Identical section rhythm all the way down a landing page** — every section is "centered icon, heading, one paragraph, done" with zero layout variation. See `landing-page-patterns.md`.
- **Filling perceived "empty" whitespace with decoration** instead of recognizing that whitespace was a deliberate, correct choice for the product's register.
- **Poor information density mismatched to product type** — dashboard-tight spacing on a luxury landing page, or landing-page-loose spacing on a daily-use data tool.
- **Template-looking layouts that could belong to any product** — if the layout would look equally at home for a fitness app, a fintech tool, and a recipe site with only the copy swapped, the design step didn't actually happen for this product.

## Copy tells

- **Generic, interchangeable headline phrases**: "Streamline your workflow," "Everything you need, all in one place," "The future of X," "Empower your team." If a competitor could paste the same headline onto their site unchanged, it isn't specific enough to this product.
- **Lorem Ipsum or placeholder-labeled content** (`Item 1`, `Card Title`, `Description goes here`) left in a build presented as finished. Write realistic, product-specific placeholder content instead.
- **Fabricated social proof** — invented customer logos, testimonial quotes with no real attribution, or specific-sounding stats with no basis. Omit the section instead of inventing evidence; see `landing-page-patterns.md`.

## Interaction tells

- **Bounce/elastic easing on functional UI** (buttons, cards, nav items) — reads as playful/consumer regardless of the product's actual register; reserve for products where that tone is deliberately correct.
- **Decorative idle-loop animations** with no functional tie to state or action (a shape that endlessly pulses/rotates for no reason).
- **Scroll-triggered decorative line-drawing or parallax with no narrative purpose** — motion without a stated purpose from the choreography contract in `motion-design.md`.
- **Hover effects that reduce affordance** (a button fading toward the background color on hover, making it look more disabled rather than more interactive).

## Checkable version

`slop-detector.md` turns these tells into Floor / Reflex / Finish gates with numeric thresholds, a waiver rule, the five default AI looks, generic forms with their replacements, copy tells, and the bundled static linter. Use it for every build and review.

## Why these happen

Language models generate the statistically most likely continuation from training data, and these patterns are simply the most common examples of "modern web UI" in that data — they are safe, not wrong, which is exactly why they're invisible to the model and visible to a human as "the AI one." Countering this requires an explicit, deliberate choice at each decision point (per `prompt-expansion.md` and `design-philosophy.md`) rather than accepting the first plausible pattern that comes to mind. When in doubt at any decision point, ask: "would this exact choice show up if I generated ten other unrelated products right now?" If yes, it's probably a default, not a decision — replace it with something derived from this specific product's brief.
