# Typography System

Typography carries more of the "professional vs. generic" judgment than any other single decision. A strong type scale with restrained font choices consistently outperforms decorative fonts with a weak scale.

## Contents

- [Scale](#scale)
- [Hierarchy ratio rule](#hierarchy-ratio-rule)
- [Font pairing](#font-pairing)
- [Line height and measure](#line-height-and-measure)
- [Weight usage](#weight-usage)
- [Numeric data](#numeric-data)
- [Tracking by size](#tracking-by-size)
- [Ratios and floors by medium](#ratios-and-floors-by-medium)
- [Rendering and loading](#rendering-and-loading)
- [Overused faces and alternatives](#overused-faces-and-alternatives)
- [Scripts beyond Latin](#scripts-beyond-latin)
- [Self-check](#self-check)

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

## Tracking by size

| Size / use | Letter-spacing |
|---|---|
| Body 14–18px | 0 |
| Small text 11–13px | +0.01 to +0.02em |
| ALL CAPS (only when unavoidable) | +0.06 to +0.1em, always |
| 32–47px headings | −0.01 to −0.02em |
| 48px+ display | −0.02 to −0.03em (floor −0.04em; condensed faces 0 to −0.015em) |
| 80px+ type-led compositions | leading 0.88–0.96, tracking −0.03 to −0.045em |

Never add positive tracking to display type or to lowercase text.

## Ratios and floors by medium

- Modular ratio: 1.125–1.2 dense app/dashboard · 1.25 product and marketing sites · 1.333 editorial · 1.5 slides and posters.
- Size the headline by its length: ≤20 characters may use full display size; 20–50 a step down; 50–90 the small display size; beyond ~90 characters rewrite the headline. A headline of five or more words rarely needs 80px+.
- At most 3 visible type levels above the fold, and at least two hierarchy vectors (size, weight, spacing, color, position) active on the dominant element. Weight should jump (400 → 600), not step through every weight.
- Measure per level: h1 ≈ 20ch, h2 ≈ 30ch, h3 ≈ 40ch, body 60–75ch (65ch default), mobile body 35–60ch.
- Space above a heading ≥ 1.5× the space below it, so the heading belongs to its content.
- Readability floors, no style exempt: web body 16px (14px only for dense secondary UI), labels ≥12px (prefer 13–14px); slides body ≥24px with titles 60–120px; a 1080px-wide social image body ≥36px.
- Paragraph spacing or first-line indent, never both; no justified text on the web.

## Rendering and loading

- `text-wrap: balance` on headings (up to ~4 lines) and `text-wrap: pretty` on body to prevent orphans.
- `font-synthesis: none` so the browser never fakes bold or italic; load only the weights in use (≤4 font files, preferably variable fonts).
- Metric-matched fallbacks (`size-adjust`, `ascent-override`, `descent-override`) eliminate layout shift on font swap; `font-display: swap` for text, `optional` for decorative faces.
- Monospace only for code, user-copyable IDs, or tabular data — it inflates measure ~30%, and as decoration it reads as costume.
- Theme the details: `::selection`, `text-underline-offset` (~0.15–0.2em), `hanging-punctuation` on pull quotes, real quotes and apostrophes, a real ellipsis character.

## Overused faces and alternatives

These faces are not banned — they are the statistically likely choice, so they need a reason. When the only reason is "it is safe", consider an alternative with the same job:

| Overused as display | Consider |
|---|---|
| Inter, Roboto, system-ui | Schibsted Grotesk, Archivo, Geist, Satoshi, Familjen Grotesk |
| Space Grotesk | Schibsted Grotesk, Familjen Grotesk, Bricolage Grotesque |
| Playfair Display, Fraunces | Newsreader, Libre Caslon, Source Serif 4, DM Serif Display (sparingly) |
| Poppins, Montserrat | Manrope, Outfit, Plus Jakarta Sans (with a reason) |

Validate glyph coverage, numerals, and licence before adopting any face. Inter remains an excellent body/UI face for dense products.

## Scripts beyond Latin

- CJK: body 17–18px, line-height about 0.2 higher than Latin (body 1.7–1.8, display 1.3–1.4), measure 28–36 characters, never negative tracking, no faux italic (use weight or emphasis marks), `line-break: strict`, Latin face first in the fallback stack.
- Arabic, Hebrew, Persian: `dir="rtl"`, logical CSS properties, no letter-spacing on Arabic script, +10–15% size for comparable legibility, mirror only directional icons.
- Plan 30–40% text expansion for translations such as German or Finnish.

## Self-check

- [ ] Tracking follows the size table; headings use `text-wrap: balance`; space above headings exceeds space below.
- [ ] Readability floors for the medium are met and font loading causes no layout shift.
- [ ] Adjacent heading levels differ by at least 1.25x, or are differentiated by weight/color if visually close.
- [ ] One primary family is used with a deliberate, limited weight set; a second family (if any) has a stated purpose.
- [ ] Body text is never below 16px on mobile.
- [ ] Numeric/tabular data uses tabular figures.
- [ ] The typeface choice matches the product register in `prompt-expansion.md`, not a default habit.
