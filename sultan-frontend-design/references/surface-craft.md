# Surface Craft: Depth, Materials, Imagery & Mockups

Professional surfaces are built from a small set of exact recipes applied with restraint. This file gives the numbers for depth, borders, materials, texture, photography, product mockups, and icons.

## Contents

- [The surface ladder](#the-surface-ladder)
- [Radius rules](#radius-rules)
- [Shadow recipes](#shadow-recipes)
- [Borders and gradient edges](#borders-and-gradient-edges)
- [Glass, blur and masks](#glass-blur-and-masks)
- [Texture and grain](#texture-and-grain)
- [Photography](#photography)
- [Product UI mockups and devices](#product-ui-mockups-and-devices)
- [Icons and logos in UI](#icons-and-logos-in-ui)

## The surface ladder

Separate content with the lightest tool that works, and use different rungs at different seams:

1. **Whitespace** — proximity alone.
2. **Hairline** — 1px rule at ~8–15% ink.
3. **Tinted well** — a background step (`surface`) with no border.
4. **Card** — border OR shadow, never both on the same edge.

Nested containers are a smell: if a card sits inside a card, flatten one level and use spacing or a divider.

## Radius rules

- 2–3 radius values total, assigned by role (see `design-system.md`); small cards never get extreme radii.
- **Concentric nesting:** inner radius = outer radius − padding between them. A 24px shell with 8px padding holds a 16px inner surface.
- App-icon style tiles use ≈22% of the tile width; device screens ≈15–17% of device width.
- Pills only for status, filters, and tags — not for every button and badge.

## Shadow recipes

Shadows answer "why is this above the page". Use neutral, layered shadows tinted toward the ink hue — never colored glows.

```css
:root {
  --shadow-1: 0 1px 2px oklch(20% 0.01 260 / 0.06), 0 1px 1px oklch(20% 0.01 260 / 0.04);
  --shadow-2: 0 0 0 1px oklch(20% 0.01 260 / 0.06),
              0 2px 4px -2px oklch(20% 0.01 260 / 0.06),
              0 6px 12px -6px oklch(20% 0.01 260 / 0.08),
              0 12px 24px -12px oklch(20% 0.01 260 / 0.08);
  --shadow-3: 0 0 0 1px oklch(20% 0.01 260 / 0.08),
              0 12px 24px -12px oklch(20% 0.01 260 / 0.12),
              0 30px 60px -20px oklch(20% 0.01 260 / 0.22);
}
```

- One shadow strength per elevation level; a component changes level on interaction, it does not get a bespoke shadow.
- Every shadow has a y-offset; a zero-offset colored halo is decoration.
- In dark themes drop shadows mostly disappear: express elevation with a lighter surface (+≈3% L per level) and a 1px inset highlight ring at ~6–10% white.
- Animate elevation by cross-fading a pseudo-element's opacity, not by transitioning `box-shadow`.

## Borders and gradient edges

- Default border 1px at the `border` token; 2px only for focus, selection, or a single hero element.
- A gradient edge is a 1px ring from a neutral highlight through one accent stop to a neutral fade (most stops ≤ 0.4 alpha), at 135–160°. Implement with a dual background (`padding-box` fill + `border-box` gradient) or a masked pseudo-element. Apply it to one hierarchy level only and check light and dark separately.
- No thick colored stripe on one side of a rounded card.

## Glass, blur and masks

- Glass is a material for one elevated layer that floats over changing content (nav over imagery, a sheet over a map) — never a blanket on every card. Typical recipe: `backdrop-filter: blur(16–20px) saturate(160–180%)` on a 60–80% opaque surface plus a 1px top highlight; never light glass on light glass; text on glass still meets 4.5:1 against the worst-case background behind it.
- Provide a solid fallback for `prefers-reduced-transparency` and for browsers without `backdrop-filter`.
- Progressive blur (content fading under a sticky header): stack 6–8 backdrop-blur layers (0.5 → 64px, doubling) each masked to its own band, instead of one hard blur edge.
- Edge fades for scroll areas: `mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)` instead of 1px dividers or gradient overlays; include the `-webkit-` prefix.

## Texture and grain

- One texture family per page, generated in code (SVG `feTurbulence` grain, subtle paper fiber) or from a real scan.
- Opacity budget: ≤0.08 page-wide, ≤0.15 on one feature plate, ≤0.05 under body text. Never animated.
- Apply on a fixed, `pointer-events: none` pseudo-element so it does not repaint on scroll.

## Photography

- Real or licensed images for real entities; generated images only for generic subjects (see `design-context.md`).
- A lead photo is a commitment: it fills ≥60% of its section and is cropped on at least two sides. Set `object-position` on the subject, never the default center.
- One aspect ratio per row (4:5, 4:3, 3:2, or 1:1); size rhythm across a set roughly 4:2:1 in area with 12–16px gutters; grade the whole set to one light and temperature.
- Provide a separate mobile crop (3:4 or 4:5) for wide hero images; full-bleed images need ≥2400px source width.
- Text on photos: a scrim only under the text (≈35–65% ink fading to 0 over 120–160px) to reach 4.5:1 — never a flat dark wash over the whole image.
- Hero/LCP image: `fetchpriority="high"`, explicit `width`/`height` or `aspect-ratio`, never `loading="lazy"`; everything below the fold lazy-loads.
- Video: muted, `playsinline`, a poster frame, under ~2MB per 10 seconds, and a pause control for loops over 5s.

## Product UI mockups and devices

When showing the product, capture the real product first. When a mock is unavoidable, make it believable and label it honestly:

- A whole screen, not a widget: navigation with several items, toolbar, main pane, and a detail pane.
- 5–8 rows of realistic, product-specific data; rows 32–44px; text 12–14px in three tones; exactly one selected row; one focal accent appearing a handful of times.
- Micro-detail under 20px (a keyboard hint, a status, an ID) is what makes mocks feel real.
- Floating window: 1px ring at 12–15% ink plus a soft shadow (y 30–40, blur 60–80, 20–35% alpha); it fills 85–100% of its container.
- Phones: ratio ≈ 1:2.1, corner radius 15–17% of width, bezel ≤2.5%, at least ~300px wide when showcased. Never four identical phones in a row — use a hero phone at 1.2–1.4× with supporting screens, a flow, or a close-up.
- Data inside mocks never uses invented brand names (Acme, Nexus) or suspiciously round numbers.

## Icons and logos in UI

- One icon library, one stroke weight (1.5px or 2px at 24px) and one style per hierarchy level; sizes from a scale (16/20/24/32).
- Icons need ≥3:1 contrast; icon-only controls need accessible names; never emoji or Unicode glyphs as functional icons.
- Partner/customer logo rows: monochrome by default, one consistent box (e.g. 32–48px tall, optically balanced by area, not by height), never mixing filled, outline, and wordmark styles in one row — and only real, permitted logos.
