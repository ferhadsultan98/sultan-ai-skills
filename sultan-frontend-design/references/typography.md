# Typography System

Typography carries more of the "professional vs. generic" judgment than any other single decision. A strong type scale with restrained font choices consistently outperforms decorative fonts with a weak scale.

## Scale

Use a modular scale, not arbitrary sizes. A ratio between 1.125 (Major Second, dense enterprise UI) and 1.25 (Minor Third/Major Third, marketing/consumer) works for nearly everything. Seven steps cover almost every product:

| Role | Example size (16px base, 1.2 ratio) | Use |
|---|---|---|
| Caption | 12px | Metadata, timestamps, labels |
| Body small | 14px | Secondary text, dense tables |
| Body | 16px | Default reading text — never smaller on mobile |
| Body large / lead | 18–19px | Intro paragraphs, emphasized body |
| Heading 3 | 22–24px | Card titles, subsection headers |
| Heading 2 | 28–32px | Section headers |
| Heading 1 / display | 40–56px+ | Page titles, hero headlines (marketing only) |

For dense B2B/dashboard products, compress the top end (headings rarely need to exceed 28–32px) and favor tabular figures for numeric data. For marketing/landing pages, the display size can go much larger (56–96px) when the product's confidence level supports it — but a huge hero headline needs a reason (a genuinely strong, specific value proposition), not default maximalism.

## Hierarchy ratio rule

The size ratio between adjacent heading levels must be at least 1.25x — anything tighter reads as the same level and collapses the hierarchy. If two headings are close in size, differentiate with weight or color instead of leaving them ambiguous.

## Font pairing

One family with 2–4 weights is usually more coherent and performant than a forced pair. Add a second family only when it serves a real purpose (a display serif for an editorial/luxury brand's headlines paired with a clean sans for body/UI). Never pair two decorative/display fonts.

Starting points by product register (defaults, not mandates — validate against actual content and localization needs):

| Register | Typeface direction |
|---|---|
| Dense B2B/dashboard/fintech | Inter, Figtree, or system UI stack — favor tabular numerals |
| Friendly consumer product | DM Sans, Plus Jakarta Sans |
| Editorial/luxury/hospitality | A serif or high-contrast display face for headings (e.g. a humanist or transitional serif) + a restrained sans for body/UI |
| Developer tool | System UI stack or Inter, with a monospace (JetBrains Mono, Geist Mono) for code/data |
| Native mobile-first | Platform system font stack for performance and OS-native feel |

Avoid defaulting to Inter purely out of habit — it is the most common AI-generated-UI tell precisely because it is the safest statistical choice. When the product register calls for something with more character (editorial, luxury, brand-led), use it.

## Line height and measure

- Body text: 1.4–1.6x font size.
- Headings: tighter, 1.1–1.3x, especially at large display sizes.
- Line length: 45–75 characters for body copy; constrain paragraph width even inside a wide page shell.

## Weight usage

Use weight to build hierarchy before reaching for size or color: regular (400) for body, medium (500) for UI labels/emphasis, semibold (600) for headings and important numbers, bold (700) sparingly for the single most important figure on a screen. Avoid using more than 3 weights of one family in a single view.

## Numeric data

For any product showing numbers repeatedly (dashboards, fintech, pricing tables), enable tabular/lining figures (`font-variant-numeric: tabular-nums` or the font's tabular OpenType feature) so numbers align in columns and don't visually jitter as values update.

## Self-check

- [ ] Adjacent heading levels differ by at least 1.25x, or are differentiated by weight/color if visually close.
- [ ] One primary family is used with a deliberate, limited weight set; a second family (if any) has a stated purpose.
- [ ] Body text is never below 16px on mobile.
- [ ] Numeric/tabular data uses tabular figures.
- [ ] The typeface choice matches the product register in `prompt-expansion.md`, not a default habit.
