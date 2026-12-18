# Spacing & Layout System

Inconsistent spacing is the single fastest way to make an otherwise decent design feel unfinished. A rigorous spacing scale, applied without exception, is cheap to do and highly visible when done — and when skipped.

## Contents

- [The scale](#the-scale)
- [Density by product type](#density-by-product-type)
- [Layout rhythm](#layout-rhythm)
- [Alignment](#alignment)
- [Whitespace as a signal](#whitespace-as-a-signal)
- [Measured rhythm](#measured-rhythm)

## The scale

Use a base-4 (or base-8) scale and never place an arbitrary pixel value outside it: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128`. Tailwind's default spacing scale already encodes this — use it directly (`p-4`, `gap-6`, `space-y-8`) rather than inventing custom values. Every margin, padding, and gap in the build should map to one of these steps.

## Density by product type

The scale is shared; the values chosen from it are not:

| Product type | Typical section padding | Card padding | Element gap |
|---|---|---|---|
| Dense dashboard/enterprise | 24–32px | 16–20px | 8–12px |
| Standard SaaS/consumer app | 32–48px | 20–24px | 12–16px |
| Marketing/landing page | 80–128px between sections | 24–32px | 16–24px |
| Luxury/editorial | 96–160px between sections | 32–48px | 24–32px |

A dense analytics dashboard using marketing-page whitespace wastes screen real estate the user needs for data. A luxury landing page using dashboard-tight spacing reads as cramped and cheap. Match density to the product's stated register from `prompt-expansion.md`, not a single global default.

## Layout rhythm

- Establish one vertical rhythm unit per page type (e.g., major sections separated by 96px on a landing page, cards separated by 16px in a dashboard grid) and repeat it — don't let each section invent its own spacing.
- Related items get tighter spacing than unrelated items — spacing itself should communicate grouping (proximity principle) before any divider or border is added.
- Never rely on a visible border/divider where spacing alone can express the grouping; add dividers only when content density requires the extra scan aid.

## Alignment

- Establish a small number of alignment columns/edges and keep every element on one of them — text, icons, and interactive controls sharing a row must share a baseline or center-line, not be eyeballed into place.
- Optical alignment sometimes overrides mathematical alignment (e.g., a triangular play icon needs a few px right-shift to look centered) — check rendered output, not just computed values.
- Icon + text pairs: vertically center against the text's cap-height/x-height, not its full line-height box.

## Whitespace as a signal

More whitespace reads as higher confidence and higher price point; tighter whitespace reads as utilitarian and information-dense. This is a deliberate lever, not leftover space to fill:

- If the product is premium/low-frequency-use (luxury booking, high-end real estate, a landing page trying to convert), whitespace should feel generous even where content could technically be packed tighter.
- If the product is a daily-use professional tool (analytics, admin panel, trading), whitespace should be efficient — excess whitespace here reads as the product not respecting the user's time and screen space.
- Never fill excess whitespace with unnecessary decorative elements just because the layout "feels empty" — that is usually a sign the content hierarchy needs another real element (a stat, a supporting line, an image), not decoration.

## Measured rhythm

Numbers that separate a designed page from a stacked one:

- **Heading proximity:** space above a heading ≥ 1.5× the space below it; heading → lead ≈ 16–20px; heading block → content ≈ 48–56px.
- **Section rhythm on Persuade pages:** 96–176px between sections on desktop (≈56–88px on phones), deliberately mixed (e.g. 96 / 144 / 176) according to content weight — identical gaps everywhere read as generated. A dense section is followed by a quiet one.
- **Proximity:** 8–12px inside a group, 32–48px between groups; common-region containers get ≥16px padding.
- **Container:** one wrapper, `width: min(100% - 2 * gutter, 1240–1440px)`; gutters ≈80 / 48 / 24px (desktop / tablet / phone). At 1920 cap the content (≈1360–1520px) instead of stretching.
- **Grid discipline:** every block starts on a column line; a card row's first and last items sit on the outer lines and share one height; no lone item on the last row.
- **First viewport contract (1280×800):** headline, supporting line, primary action, and the focal visual are all visible; no empty "dead band" taller than ~160px between hero content and the fold.
- **Density by words:** around 80 visible words per desktop viewport on Persuade surfaces; a page that needs far more is a Read surface and gets Read-mode typography.
- **Off-scale nudges:** at most a few optical exceptions per page, each commented with its reason.
- **Concentric radius:** inner radius = outer radius − padding (see `surface-craft.md`).
- **Viewport units:** `svh` for heroes, `dvh` for app shells, never `100vh`; `min-height`, never fixed `height`, on text containers.

## Self-check

- [ ] Space above every heading exceeds space below; section gaps are mixed by content weight, not identical.
- [ ] The first viewport at 1280×800 shows headline, supporting line, action, and focal visual.
- [ ] Every spacing value used maps to the fixed scale — no arbitrary one-off pixels.
- [ ] Section/card/element spacing density matches the product type's register, not a generic default.
- [ ] Elements sharing a row/column are on a shared alignment edge, verified against rendered output.
- [ ] Whitespace amount is a deliberate choice tied to product confidence/frequency of use, not filler.
