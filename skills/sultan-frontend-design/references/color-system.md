# Color System

Color is the fastest tell of a generic AI build (the blue-to-purple gradient) and, done deliberately, the fastest way to make a product feel like it belongs to a specific category. Choose color from product function and industry convention, not from what "looks nice" in isolation.

## Contents

- [Structure: primitives, neutrals, semantics](#structure-primitives-neutrals-semantics)
- [Choosing the accent](#choosing-the-accent)
- [Industry starting points](#industry-starting-points)
- [Neutral ramp](#neutral-ramp)
- [Background hierarchy](#background-hierarchy)
- [Semantic colors](#semantic-colors)
- [Gradients](#gradients)
- [Contrast is non-negotiable](#contrast-is-non-negotiable)
- [Working in OKLCH](#working-in-oklch)
- [Color strategy and dosage](#color-strategy-and-dosage)
- [Dark mode is re-derived](#dark-mode-is-re-derived)

## Structure: primitives, neutrals, semantics

Build three layers, not one flat palette:

1. **Primitives** — the raw brand/accent color(s) and a full neutral ramp (9–10 steps light to dark).
2. **Semantic tokens** — `background`, `surface`, `surface-elevated`, `border`, `text-primary`, `text-secondary`, `text-muted`, `accent`, `accent-foreground`, `success`, `warning`, `danger`, `info`. Components reference semantic tokens, never raw primitives directly — this is what makes dark mode and theming possible without a rewrite.
3. **Component-level overrides** — rare; only when one specific component has a real deviation reason.

## Choosing the accent

Pick exactly one primary accent color and state the one-sentence reason it fits the product — "reason" is mandatory, not decorative:

- What does this color need to *do* functionally (signal trust, signal energy, signal caution, recede so data is the focus)?
- What does the category already train users to expect (green=go/money in finance, red=alert everywhere, blue=trust/enterprise)? Deviating from category convention is fine when deliberate, risky when accidental.
- Is it distinct enough from semantic success/danger colors to never be confused with a status color?

Use the accent sparingly — on primary actions, key data highlights, active/selected states — not as a background wash across the whole UI. An accent used everywhere stops meaning anything.

## Industry starting points

Defaults to reason from, not rules to apply blindly:

| Product category | Typical accent direction | Why |
|---|---|---|
| Fintech / B2B SaaS | Blue (trust, competence, the default enterprise expectation) | Users need confidence the product is stable and serious |
| Consumer fintech / neobank | Deep blue, or a single confident brand color with green reserved strictly for gains | Avoid color confusion with gain/loss semantics |
| Healthcare | Soft, desaturated blues/teals; avoid harsh red for alerts — use amber for urgency without alarm | Calm, safe, non-alarming tone |
| Luxury / hospitality / real estate | Deep neutrals (charcoal, ink, cream, stone) with one muted, low-saturation accent (gold, forest, burgundy) | Restraint signals expense; saturation signals mass-market |
| Developer tools | Near-monochrome UI (grays/near-black) with one sharp, high-contrast accent for interactive elements | Developers scan for signal, not decoration |
| Consumer/social/lifestyle | Warmer, higher-saturation single accent; more color permitted overall | Energy and approachability matter more than restraint |
| Marketplace/e-commerce | Neutral UI chrome; let product photography carry color | UI should not compete with product imagery |

## Neutral ramp

Build a full 9–10 step neutral ramp (not just "gray" and "white") and prefer a slightly warm or cool tint over pure `#000`/`#FFF`/`#808080` — true neutrals often look cheaper and flatter than a ramp with a very subtle temperature bias matching the accent (e.g., a faint blue-gray ramp next to a blue accent, or a warm stone ramp next to a gold accent).

## Background hierarchy

Define at least three background steps and use them consistently to express elevation without relying on shadow alone:

- `background` — the page/canvas
- `surface` — a card or panel resting on the page
- `surface-elevated` — a popover, dropdown, or modal above a surface

In dark mode, elevation typically goes lighter (not just "the same dark with a shadow") — surfaces get subtly lighter as they rise, which is how real dark-mode products (not an inverted light theme) read as considered.

## Semantic colors

Fix one `success`, `warning`/`caution`, `danger`, and `info` color and reuse them everywhere a status is communicated — never invent a new red for one error message. Ensure semantic colors are visually distinct from the accent color so a status is never mistaken for an interactive/brand element. Never use color as the only signal for a state — pair with icon or text (see `component-patterns.md` and `sultan-a11y` for the full accessibility contract).

## Gradients

A gradient is a legitimate tool, not a banned one — but it needs a reason: it encodes a real data range (a heatmap, a chart), it's part of an actual established brand identity, or it adds real depth to one deliberate hero element in a product whose register supports it (consumer/lifestyle, not enterprise/fintech/dev tools). It is never a default filler behind a headline "because AI tools do it." See `anti-patterns.md`.

## Contrast is non-negotiable

Every text/background and icon/background pairing must be checked against real computed values, not eyeballed:

- Normal body text ≥ 4.5:1 against its background (WCAG AA).
- Large text (≥24px, or ≥19px bold) ≥ 3:1.
- Non-text UI (icon-only buttons, input borders, focus indicators) ≥ 3:1 against adjacent background.
- Check both light and dark mode independently — a pairing that passes in one theme can fail in the other; this has caused real regressions before (a token that passed light mode failed dark mode with the same nominal color).

## Working in OKLCH

Define tokens in OKLCH (with a hex fallback only where tooling requires it): equal lightness steps look equal, chroma is controllable, and hue stays stable while lightness changes.

| Role | Lightness (L) | Chroma (C) |
|---|---|---|
| Light paper / background | 92–98% | 0.005–0.015 (tinted toward the accent or ink hue, never pure gray) |
| Ink on light | 16–24% | 0.01–0.03 |
| Dark paper | 12–18% | 0.005–0.02 |
| Ink on dark | 88–96% | ≤0.02 |
| Brand accent | 45–65% | 0.08–0.15 (0.15–0.22 only for small highlights; >0.25 only for deliberately electronic styles) |

- Build 5–9 tinted neutrals between paper and ink; hairlines are the ink at ~8–15% alpha rather than a separate gray.
- Pair every accent with an `accent-ink` token checked at 4.5:1; darken the accent about one step (a "600" shade) when it is used for text or links.
- Two chromatic colors must differ by ≥60° in hue or ≥0.3 in L, otherwise they read as a mistake rather than a pair.
- Reduce chroma near white and near black; avoid stacking semi-transparent colors (alpha chains) that drift across surfaces.
- Avoid the generated-UI violet band (OKLCH hue ≈270–330 at high chroma) as a default accent; use it only when the brand or subject requires it.
- Never pure #000 text on pure #fff for large surfaces; use tinted ink and paper.

## Color strategy and dosage

Choose one strategy before choosing hues — color commits at page scale:

| Strategy | Accent share of the viewport | Fits |
|---|---|---|
| Restrained | ≤5–10%; at most ~2 visible accent uses per screen (links and focus count) | Operate and Read surfaces, finance, B2B, luxury |
| Committed | one saturated color covers 30–60% of the surface | brand-led launches, campaigns |
| Full palette | 3–4 named roles, each with a job | editorial, education, children, data-rich storytelling |
| Drenched | the surface is the color; type and imagery carry contrast | posters, events, culture |

Pixel budget for Restrained: neutrals 70–90%, accent 5–10%, semantic 0–5%, effects <1%. Highlight by contrast and position before color. On colored surfaces, secondary text is a tint of that surface's hue, never gray.

## Dark mode is re-derived

- Choose light or dark from the physical use scene (bright office, evening reading, control room), not from the category.
- Re-derive tokens instead of inverting: elevation goes lighter (≈+3% L per level), accent chroma drops 0.02–0.04 and L rises 5–10 points, shadows give way to subtle inset rings, and body text may step down one weight (e.g. 400 → 350) with slightly more leading to compensate for irradiation.
- Light-on-dark small text gets about +0.01em tracking and a little more line-height.
- Check every pairing in both themes independently, ship `color-scheme` and a no-flash theme script, and set `theme-color` per scheme.

## Self-check

- [ ] Tokens are in OKLCH with tinted neutrals; a color strategy is named and its dosage respected.
- [ ] Dark mode is re-derived for its use scene, not inverted.
- [ ] Exactly one primary accent chosen with a stated functional reason, used sparingly.
- [ ] Components reference semantic tokens, not raw hex values, so theming/dark-mode is possible without a rewrite.
- [ ] Neutral ramp has enough steps for real background/surface/border hierarchy, not just two grays.
- [ ] No gradient exists without a stated reason tied to data, brand, or one deliberate hero element.
- [ ] Contrast is verified with real computed ratios in both light and dark mode, not assumed.
