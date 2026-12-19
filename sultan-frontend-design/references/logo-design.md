# Logo & Brand Mark Design

Use this when the deliverable includes a logo, wordmark, monogram, app icon, or favicon for the product being designed. A mark is drawn blind when written as SVG — render it to an image and look at it at every target size before judging it. Never promise trademark clearance; recommend a professional search.

## Contents

- [Modes](#modes)
- [Brief and research](#brief-and-research)
- [Choosing the mark type](#choosing-the-mark-type)
- [Concepting](#concepting)
- [Construction rules](#construction-rules)
- [Optical corrections](#optical-corrections)
- [Typography in marks](#typography-in-marks)
- [Color](#color)
- [SVG production rules](#svg-production-rules)
- [Test protocol](#test-protocol)
- [Deliverables](#deliverables)
- [Critique scorecard](#critique-scorecard)

## Modes

Design (new mark) · Critique (score an existing one) · Redesign (evolve, keep equity) · System (lockups, clear space, usage rules) · Assets (export kit only).

## Brief and research

- Collect at most five inputs: name, audience, 3–5 personality adjectives (the most valuable input), competitors, constraints (where it must work, existing equity). If the user delegates, state assumptions and proceed.
- List the category's clichés and declare them off-limits unless deliberately subverted (fintech: blue, upward arrows, shields, globes; dev/cloud: hexagons, brackets; health: crosses, hearts, leaves; AI: sparkles, neural dots, purple gradients). Containment shapes (a mark inside a circle/square) are generic by default.
- Build a word map: core words → nouns, metaphors, and opposites; circle the intersections; write 6–10 concept sentences.
- Familiarity test: if a concept feels familiar and is not yours, it is someone else's — search for it before developing it.

## Choosing the mark type

| Type | Use when | Risk |
|---|---|---|
| Wordmark | short (≤ ~8 letters), distinctive, pronounceable name | generic if set in an untouched stock font |
| Lettermark / monogram | long or multi-word name | weak recall without equity |
| Letterform (single letter) | app-icon-first products | collides with many similar marks |
| Pictorial | a concrete, ownable symbol fits the name/story | literal and dated quickly |
| Abstract | broad or evolving offering | meaningless without a construction idea |
| Negative space | a strong dual reading exists | gimmick if forced |
| Emblem / badge | heritage, institutions, crafts | poor small-size performance |
| Mascot | consumer, community, play | expensive to keep consistent |
| Combination | symbol + wordmark lockup (most products end here) | two weak parts ≠ one strong mark |

Explore at least two mark types in the first round.

## Concepting

1. Write 8–12 one-sentence concepts.
2. Score each 1–5 on idea clarity, distinctiveness, simplicity, relevance, and small-size strength.
3. Develop the three strongest that are most different from each other.
4. Build in black only; describe each construction in words before drawing it.
5. Present the three as one greyscale sheet, each with a one-line idea and a recommendation, then stop for a choice before color, lockups, and exports.

## Construction rules

- Master canvas `viewBox="0 0 256 256"` for symbols; lockups 256 units high.
- Pick a construction unit (8 or 16 on the 256 grid) and reuse a short list of radii and angles; angles from 0/15/30/45/60/90°. A near-miss angle (0.3–3° off) reads as an error.
- Perfect primitives: circular curves built from arcs or Bézier quarter-circles with handles at 0.5523 × r.
- Grids are for finishing and documenting, not for generating ideas; golden-ratio overlays must never overpower the form.
- Symbol proportion close to square (0.8–1.25:1); horizontal lockups usually wider than 2.5:1. Design symbol and horizontal lockup as a pair.
- Lockup: symbol height spans cap height to 1.5–2.5× cap height; the gap is derived from an element of the mark (e.g. one stroke width ×2), not an arbitrary number.
- Small-size survival: smallest counter/gap ≥ 1/32 of mark width; details smaller than 1/48 get merged or removed; monoline strokes ≥ 8% of width to read at 24px.
- App icon: mark at 60–70% of the tile, tile radius ≈22%; maskable/adaptive icons keep the mark inside the central 80% safe zone.

## Optical corrections

- Overshoot: round forms extend 1–3% of height past the baseline and cap line; pointed apexes 3–6%.
- Equal visual size: circles slightly larger than squares, triangles larger still.
- Optical center sits slightly above geometric center (shift the mark up ≈2% in its container).
- Horizontals 5–10% thinner than verticals; thin strokes into acute junctions to avoid dark ink traps.
- Replace plain rounded rectangles with continuous (squircle) corners when the tile is a hero shape: start the curve ≈1.3× the corner size before the corner, handles ≈0.55–0.65 of corner size.
- Reversed (light on dark) versions get strokes thinned 2–5% to counter irradiation.
- Letter test: if a letterform can be misread (K as h, rn as m), revise it.

## Typography in marks

- Set the name in 20–40 typefaces across lowercase, uppercase, and title case; shortlist 3–5; look for letter-pair opportunities (ligatures, shared strokes, counters).
- Customization levels: kern only → modify a few letters → full redraw → letters built on a construction system.
- Space optically (equal area between letters), never by metrics alone; never track lowercase wide; never scale type non-uniformly; at most two families in the identity.
- Check font licences for logo use and glyph coverage for every script the brand needs. Final files contain outlines, not live `text`.

## Color

- Design in black, present in greyscale, choose color last. Most palette problems are value problems: variants must separate in greyscale.
- 1–2 colors is ideal; more than 4 needs a conceptual reason. Secondary accents occupy ~5–10% of a layout.
- Specify each brand color as HEX, RGB, OKLCH, CMYK (whole percentages), and a Pantone reference to proof physically; define a dark-mode tint.
- Lockup text ≥3:1 against its background; brand text used for reading ≥4.5:1.
- Blue is camouflage in tech — choose it only for a reason.

## SVG production rules

- Integer coordinates (or 1–2 decimals); `role="img"` with a `title`; groups `id="symbol"` and `id="wordmark"`.
- `fill-rule="evenodd"` for counters/holes; merge touching shapes of the same color to avoid hairline seams; strokes expanded to fills.
- Masters contain no filters, masks, `clipPath`, embedded rasters, or `foreignObject`; gradients only with `gradientUnits="userSpaceOnUse"` and always with a flat-color master.
- Fills inline (not in a `style` block); a mono UI variant uses `currentColor`.
- Name each master by brand, layout and color, such as brand-logo-horizontal-color or brand-symbol-mono.

## Test protocol

Run and record every test; do not claim a test that was not run:

- Scale: 16px, 24–32px, and large format; document the minimum size in px and mm.
- One-color black; white reversed (check it does not look heavier); on brand color, on photography, on patterns (add a container device if needed).
- Greyscale value separation; squint/blur test; mirror test; rotate 90°/180° to catch unintended readings.
- Shelf test next to 3–4 competitors' marks; circular avatar crop; favicon in a real browser tab in light and dark UI.
- Embroidery/print if relevant: no hairlines, gaps ≥ ~1mm.
- Show the mark in 4–6 realistic, industry-specific contexts (app icon on a home screen, sign, packaging, invoice header) — never judge it on a white artboard alone.
- Explain the mark in one sentence; if it cannot be, the idea is not clear.

## Deliverables

- Variants: color, black, white, brand-mono; symbol only; horizontal and stacked lockups.
- Web: a multi-size ICO favicon (16/32/48), SVG favicon (with a simplified small-size drawing if needed), apple-touch-icon 180, icons 192 and 512, maskable 512, web manifest, and the HTML head snippet.
- PNG exports at 512/1024/2048; app-store icon 1024.
- One-page guidelines: clear space defined by a mark element (never a fixed distance), minimum sizes, approved background pairs, color specs, and don'ts (stretch, recolor, rotate, effects, rearranged lockups, retyped wordmark).
- Handover notes: rationale, test results, open items (trademark search, print proofing), font licences.
- Optional motion sting (1–3s) whose final frame equals the static master, built from the mark's construction.

## Critique scorecard

Score 1–5 on Idea, Simplicity, Distinctiveness, Memorability, Relevance, Craft, Versatility, Longevity, Color, and Typography. One fatal flaw (illegible at 16px, unintended reading, near-copy of an existing mark) outweighs a high total. Report the top three changes with exact values, using symptom → cause → fix (e.g. "circle reads small → missing overshoot → enlarge 2%").
