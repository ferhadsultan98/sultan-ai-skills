# Direction Exploration & Anti-Convergence

Models converge: asked for ten unrelated products, they return ten versions of the same page. This file gives the controls that force real divergence — numeric dials, direction cards, a scaled exploration gate, and a fingerprint check against the last builds — without turning small tasks into ceremonies.

## Contents

- [Design dials](#design-dials)
- [Surface mode](#surface-mode)
- [When to explore multiple directions](#when-to-explore-multiple-directions)
- [Direction card](#direction-card)
- [Generating candidates](#generating-candidates)
- [Signature moment](#signature-moment)
- [Section format menu](#section-format-menu)
- [Fingerprint and anti-repetition](#fingerprint-and-anti-repetition)
- [Variant vocabulary](#variant-vocabulary)
- [Picks block](#picks-block)

## Design dials

Set three dials (1–10) from the brief and state them in the Picks block. They translate adjectives into concrete layout, spacing, and motion consequences.

| Dial | 1–3 | 4–7 | 8–10 |
|---|---|---|---|
| **Variance** (composition) | symmetric 12-col grid, centered blocks allowed | offset columns, asymmetric splits (7/5, 2fr 1fr), mixed image ratios | editorial asymmetry, broken grid once per page, large type-led compositions |
| **Motion** | hover/press/focus feedback only | state transitions + one reveal pattern | choreographed sequences, scroll-scrubbed stage, one "big moment" |
| **Density** | spacious: 4/8/24/32/48/64/96/128 | standard: 4/8/12/16/24/32/48/64 | dense: 2/4/8/12/16/24/32; app shell; dividers instead of cards; no blur-heavy styles |

Rules:

- Variance ≥ 5 → no centered hero by default; every variance level collapses to a single deliberate column below 768px.
- Density ≥ 7 or internal-tool vocabulary ("admin", "ops", "console") → app-shell layout, 32–40px controls with 44px hit areas, tabular numerals, no page-load choreography.
- Dial conflicts with the selected direction (e.g. "luxury-minimal" + density 9) are reported and resolved, never silently averaged.

## Surface mode

Decide the mode per surface, not per product — a product's landing page, app, docs, and portfolio each get their own:

| Mode | Surfaces | Optimizes for | Consequence |
|---|---|---|---|
| **Persuade** | landing, pricing, launch | memorability, conversion | bolder type and color dosage, real imagery, one signature move |
| **Operate** | apps, dashboards, admin | scan speed, earned familiarity | restrained color, one family often enough, 150–250ms motion, no entrance choreography |
| **Read** | docs, articles, help | comprehension | 60–75ch measure, ~16–18px body, quiet chrome |
| **Experience** | portfolio, gallery, showcase | the artifact | chrome recedes; the work leads |

Choose light or dark from the physical use scene (bright office, night reading, control room, outdoor phone), never from the category ("dev tools are dark").

## When to explore multiple directions

Scale exploration to the stakes:

- **Small addition / existing system:** no exploration — inherit the system.
- **New screen inside a product with a system:** one direction, stated in the Picks block.
- **New brand surface or redesign, user delegated taste:** build one recommended direction, and describe two credible alternatives in one line each so the user can redirect.
- **High-stakes zero-to-one (brand, launch, pitch) or the user asks for options:** build 2–3 directions that differ in skeleton and temperament, not just color. Present them and stop for a choice before polishing.

"Skins only" — one skeleton recolored three ways — is not exploration and does not count.

## Direction card

Every direction (built or proposed) is written as a card. If the hero and skeleton cannot be imagined from the card, rewrite the card before writing code.

1. **Thesis** — one sentence: what this product feels like and why.
2. **Source logic** — where it came from (user brief, product material, a measured reference mechanism, the audience's own world).
3. **Borrowed mechanism** — one mechanism with measured values; what is explicitly not borrowed.
4. **Hero asset** — the real image, product capture, data, or type composition that carries the first viewport. Not every direction may be pure typography.
5. **Skeleton** — the page or screen structure in one sentence.
6. **Boldness budget** — the single boldest move and where it lives; everything else stays quiet.
7. **Form from content** — what in the content itself justifies the form.

A card that reads like a mood ("clean, modern, premium") has not decided anything.

## Generating candidates

Derive candidates from three different logics so they cannot collapse into one look:

- **The audience's world:** list 5–7 concrete artifacts, rituals, or materials from the users' own culture (a pharmacist's label printer, a surveyor's field book, a festival wristband) spanning at least three material families; exclude the category default and its predictable opposite.
- **A measured reference mechanism:** a real same-medium reference, borrowed at the mechanism layer only (see `design-context.md`).
- **A designer's way of thinking:** how a specific design temperament would solve the problem — its reasoning, never its surface look.

Judge candidates on two axes: would the audience recognize themselves in it, and is the product still instantly clear? Always also name "the usual" category answer — as a contrast, never as the recommendation.

## Signature moment

Every page or app surface gets exactly one memorable element, written down as `Signature: ...`:

- a content treatment, interaction motif, spatial rhythm, typographic rule, or data-as-image idea that belongs to this product;
- it survives with the accent color removed and the copy swapped for a competitor's would break it;
- in Persuade mode it may be a held or scrubbed "big moment" placed at the story's turn, never stacked on the hero;
- in Operate mode it is small: a distinctive empty state, a data visualization, a keyboard flow, or one material detail.

Polish the signature to ~120% and keep everything else calm and correct. Two signatures compete; zero means the design step did not happen.

## Section format menu

Long pages rotate formats; adjacent sections never share one. Choose 3–6 formats for a landing page:

product UI with callouts · interactive demo · data-as-image · before/after · cross-section or map · timeline · single large statement · long-form story · image-text split (alternate sides sparingly) · spec list · price comparison · closing action.

Also alternate density: a dense section is followed by a quiet one. A complete landing page usually needs 300+ lines of markup; ~100 lines is a skeleton, not a page.

## Fingerprint and anti-repetition

Before finalizing, compare the build against the last three builds in this project or session on six axes:

1. heading placement (left, centered, split, overlapping media)
2. body composition (columns, rails, stacked, bento, editorial)
3. divider language (space, hairlines, tinted wells, cards)
4. button voice (shape, fill, label style)
5. image treatment (full-bleed, framed, cropped, cut-out, none)
6. reveal pattern (none, fade-rise, mask, scrub)

If more than three axes match a recent build, change at least two of them for reasons grounded in this product. Also check the default AI families in `slop-detector.md`: a family is allowed when chosen for a reason, but not as the reflex of every build.

## Variant vocabulary

When producing alternatives, name exactly what varies so the comparison is meaningful:

- **Range:** REFINE (same direction, tighter execution) · EXPLORE (same brief, different direction) · REIMAGINE (challenge the brief's structure).
- **Aspect:** LAYOUT · COLOR · TYPE · IMAGERY · CONTENT · MOTION.
- Change one aspect per variant when refining; change skeleton plus temperament when exploring.
- Show variants one at a time at full size behind a simple switcher (or as separate files), never as thumbnails crammed side by side; thumbnails hide the defects that matter.

## Picks block

Before building, write a compact Picks block — it is the user's cheapest moment to redirect:

```text
Mode: Persuade (landing) · Light, daytime office use
Dials: variance 7 · motion 4 · density 3
Direction: Swiss/editorial + accessible-calm modifier
Signature: itinerary drawn as a to-scale route strip under the hero
Type: Schibsted Grotesk 600/400, 1.25 ratio · Color: restrained, teal accent ≤5%
Assumed (unverified): audience = repeat business travelers; no customer logos supplied
```

Only list assumptions that change the result. Facts are never assumed.
