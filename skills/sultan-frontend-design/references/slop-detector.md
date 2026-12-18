# Slop Detector: Gates, Thresholds & Replacements

`anti-patterns.md` explains why generic AI output happens. This file makes it checkable: named patterns with numeric thresholds, a severity tier, and a concrete replacement for each. Slop is a choice made by reflex rather than for the product — a choice is suspect when it could be pasted into an unrelated product unchanged, repeats a generated-design pattern, conflicts with the local system, carries no information or state, or competes with content.

## Contents

- [Gate tiers and waivers](#gate-tiers-and-waivers)
- [Floor gates](#floor-gates)
- [Reflex gates](#reflex-gates)
- [Finish checks](#finish-checks)
- [Default AI looks](#default-ai-looks)
- [Generic forms and their replacements](#generic-forms-and-their-replacements)
- [Copy tells](#copy-tells)
- [Removal test and the three questions](#removal-test-and-the-three-questions)
- [Static linter](#static-linter)

## Gate tiers and waivers

| Tier | Meaning | Can it ship? |
|---|---|---|
| **Floor** | accessibility, honesty, or breakage failures | never; fix before delivery |
| **Reflex** | model defaults that signal "generated" | only with a written waiver |
| **Finish** | polish checks | answered, not blocking |

A Reflex waiver is a code comment next to the pattern stating the product-specific reason in at least one full sentence (24+ characters, no boilerplate such as "design choice"). More than three waivers in one build means the reflex has become a house style — revisit the direction instead. Claiming a gate passed without checking it is itself a Floor failure.

## Floor gates

- Text contrast below 4.5:1 (body, placeholder, helper) or below 3:1 (≥24px / ≥18.66px bold text, icons, focus rings, input borders), measured on the real background including alpha. Gray text on a colored surface instead of a tint of that surface's hue.
- Zoom disabled (`user-scalable=no`, `maximum-scale=1`), positive `tabindex`, clickable `div`/`span` without role and keyboard support, images without `alt`, icon-only buttons without an accessible name.
- Focus: no visible `:focus-visible` style, a focus ring that fades in, or a ring under 3:1.
- Invented proof: metrics, testimonials, customer logos, awards, "trusted by N" without a real source. Success messages shown when no request was sent.
- Placeholder content left in delivered work: lorem ipsum, "John Doe", "Acme", "Card title", `href="#"` on real navigation.
- Content hidden at rest by a reveal animation that stays invisible if JavaScript or the observer fails (scope hidden states under a `.js` class or use CSS-only progressive enhancement).
- `transition: all`; animating `width`, `height`, `top`, `left`, or `margin` for UI motion; `scale(0)` entrances.
- Autoplaying video without `muted` and `playsinline`; motion longer than 5s without a pause control.
- Page-level horizontal scroll at 320–1920px; button or primary-nav labels that wrap at any supported width.
- Hero height in `vh` on mobile (use `svh`/`dvh`); first viewport at 1280×800 that does not show the headline, supporting line, primary action, and focal visual.

## Reflex gates

| Pattern | Threshold / detection | Replace with |
|---|---|---|
| AI gradient | purple→pink, blue→purple, cyan-on-dark gradients; gradient-filled text | solid accent, real imagery, or a data-encoding gradient |
| Tailwind default swatches | indigo/violet 500–600 hexes (#6366f1, #4f46e5, #8b5cf6, #7c3aed, #a855f7) as the brand accent | an accent derived from the product world in OKLCH |
| Glass blanket | backdrop blur on more than one surface family | one elevated surface with a real layering reason |
| Glows and orbs | radial halos, blurred orbs, neon glow on dark | lighting from real imagery or none |
| Eyebrow / kicker | tracked uppercase label (≥0.06em, ≤15px) above headings, 3+ times | delete it; let the heading carry the meaning |
| Numbered sections | 01/02/03 on non-sequential content | real section titles; numbers only for true sequences |
| Meta-dot strings | "A · B · C" used 2+ times as decoration | a sentence or a real list |
| Italic accent word | one recolored or italic word inside a roman heading | hierarchy through size/weight/position |
| Side-stripe card | thick colored left border on a rounded card | a status icon + text, or a tinted well |
| Border + wide shadow | 1px border plus a broad diffuse shadow defining the same edge | border OR shadow, never both |
| Nested cards | card inside card inside panel | spacing and dividers to express grouping |
| Icon tiles | colored icon in a rounded coin atop every card | no icon, or an icon only where it aids scanning |
| Three-card row | equal icon+heading+text cards as the default answer | table, timeline, single detailed panel, or asymmetric split |
| Monospace costume | small mono labels/IDs as "technical" decoration (4+ uses ≤14px) | mono only for code, IDs users copy, or tabular data |
| Display font by habit | Inter/Roboto/Arial/system-ui/Poppins/Space Grotesk as the display face on a Persuade surface | a face chosen for the product; see `typography.md` |
| Bounce easing | overshoot/elastic curves on functional UI state | ease-out curves from `motion-tokens.md` |
| Idle loops | pulsing dots, blinking cursors, floating shapes with no state | motion only when state changes |
| Hover lift everywhere | every card translates up and gains shadow on hover | color/fill change; lift only on primary interactive surfaces |
| Fake product mock | drawn dashboard when the real product could be captured | a real capture, or an honest labeled mock |
| Monotonous spacing | every section gap identical; every gap < 120px on a landing page | mixed section rhythm (e.g. 96/144/176) tied to content weight |
| Crowded headings | space above a heading ≤ space below it | above ≥ 1.5× below |
| Card apocalypse | everything boxed | whitespace → hairline → tinted well → card, in that order |
| Generic AI SaaS cluster | eyebrow + oversized sentence headline + purple gradient + glass cards + icon tiles + bento | redo the direction; patching one item will not fix the cluster |

## Finish checks

- `text-wrap: balance` on headings, `pretty` on body; no orphan words at 375 and 1280.
- Lone item on the last row of a grid; misaligned last row.
- Tabular numerals on changing or compared figures.
- Themed `::selection`, `caret-color`, `accent-color`, scrollbar color, underline offset.
- More than one filled primary button per view; more than three font weights in use.
- Helper/error text slot reserved (`min-height: 1lh`) so validation does not shift layout.
- Hover styles gated by `@media (hover: hover) and (pointer: fine)`.
- `z-index` values from a scale, not 9999.

## Default AI looks

These families are legitimate when chosen for a stated reason, and slop when they are the reflex. Never use the same family in two consecutive unrelated builds:

1. **Warm paper:** cream ground (#f4f1ea-ish) + high-contrast serif + terracotta accent — the current Claude-style default.
2. **Dark single accent:** near-black + one neon/acid accent + glow.
3. **Hairline editorial:** hairline rules + italic serif display + tracked mono labels.
4. **SaaS card kit:** identical radius and shadow on every card, icon tiles, bento grid.
5. **Neo-brutal kit:** flat saturated ink + black boxes + hard offset shadows.

Self-check: if someone could guess the aesthetic from the product category alone, rework it.

## Generic forms and their replacements

| Generic form | Usually better |
|---|---|
| Hero → logo wall → 3 features → testimonials → pricing → FAQ → CTA | sections chosen from the visitor's job and the format menu in `direction-exploration.md` |
| Split hero (text left, stock image right) | the product working in the first viewport, or a type-led statement with one real asset |
| Stats row of 3–4 round figures | one sourced figure in context, or none |
| Icon feature grid | a product capture with callouts, or a comparison against the old way |
| Testimonial carousel | 1–2 attributed quotes set large, or omit |
| Centered closing CTA band with gradient | the action placed where the decision happens, plus a quiet footer |
| "Learn more" on every card | the card itself is the link, with a specific verb where an action exists |
| Newsletter band as the default close | only when there is a real publication |
| Desktop hamburger menu | visible primary navigation of 4–6 one-word links |
| Loader screen / custom cursor / scroll hint chevron | nothing |

## Copy tells

- Buzzwords: seamless, elevate, unleash, unlock, empower, revolutionize, next-gen, cutting-edge, robust, supercharge, game-changer, delve.
- Stock frames: "Whether you're A or B", "X, reimagined", "The future of X", "Everything you need, all in one place", "Not X. Y." fragment pairs, "The result? …" reveals, more than two "not X but Y" contrasts per page.
- Em-dash overuse (more than ~1 per 500 characters), emoji bullets, a "warm-wry-literary" house voice applied to every client, invented specifics ("Batch No. 047").
- One tell proves little; clusters are the signal.

Rules that replace them: headline ≤ ~7 words when possible, subhead ≤ ~12; CTA = verb + object ("Book a tasting", "Export report"), never "Learn more" or "Submit"; every claim passes three questions — can the reader picture it, could it be proven false, could only this business say it? If a competitor could paste the headline unchanged, rewrite it.

## Removal test and the three questions

For any gradient, icon, badge, animation, label, container, or image:

1. Name the element precisely and state its job.
2. Delete it mentally. If clarity improves, delete it.
3. If something real is lost, make the smallest correction inside the existing system. Never compensate with a new effect.

Before adding decoration ask: does it come from the subject; does removing it make the message less clear; is it the single star of this screen? Half-hearted boldness looks worse than honest restraint.

## Static linter

Run the bundled linter on the files you created or edited before the visual pass:

```bash
node <skill-dir>/scripts/design-lint.js app/page.tsx app/globals.css
node <skill-dir>/scripts/design-lint.js src/components --json --strict
```

It reports Floor / Reflex / Finish findings with file:line and a replacement hint, honors waivers written as `design-lint-allow <rule-id>: <reason>` on the same or previous line, and exits non-zero only on Floor findings (or on Reflex too with `--strict`). It checks source text, not the render: it cannot prove contrast, layout, or motion quality — the render-based checks in `visual-quality.md` still apply.
