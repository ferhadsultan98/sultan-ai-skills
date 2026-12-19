# Design Context, Brand Truth & Persistent Memory

A design agent that starts every task from zero converges on its own defaults. Professional work starts from the product's existing truth, writes decisions down once, and reads them back on every later task. This file defines what to read, what to extract, what to persist, and how to borrow from references without copying them.

## Contents

- [Source precedence](#source-precedence)
- [Facts before claims](#facts-before-claims)
- [Extracting an existing system](#extracting-an-existing-system)
- [Brand asset protocol](#brand-asset-protocol)
- [Borrowing from references](#borrowing-from-references)
- [The persistent files](#the-persistent-files)
- [DESIGN.md format](#designmd-format)
- [Learning the user's taste](#learning-the-users-taste)
- [Self-check](#self-check)

## Source precedence

Read context in this order and stop guessing as soon as a higher source answers the question:

1. The user's explicit instruction in this conversation.
2. A DESIGN.md / PRODUCT.md (or equivalent design-system doc) in the repository.
3. Code tokens: token libraries (style-dictionary, Chakra/MUI theme) > Tailwind config / `@theme` > CSS custom properties > component overrides. A customized Tailwind config IS the design system.
4. The live product (screenshots of the running app or site).
5. Official brand assets (press kit, `/brand`, inline header SVG, app-store screenshots).
6. Competitors and references named by the user.
7. Platform systems (Apple HIG, Material 3, Radix, shadcn) only as a fallback, never as a substitute for 1–6.

Trust code over screenshots: screenshots contain demo data, browser chrome and compression. When two sources conflict, report the conflict instead of averaging it.

Scale reading to the codebase: under ~50 UI files read them all; 50–500 read the component directory and every token file; above that, ask which surface is being built before reading further.

## Facts before claims

- Before stating anything about a named product, version, feature, price, or event, verify it from a primary source and keep the citation. Memory about products is the most common source of embarrassing rework.
- Never invent customers, logos, testimonials, metrics, awards, or "trusted by" counts. Missing proof is a slot for the user to fill, not a gap to decorate. Mark it visibly (`[client to supply: 3 named customer quotes]`) and list it in the delivery notes.
- Demo data is allowed when it is obviously illustrative and product-shaped (real-looking names, plausible non-round numbers) — never "John Doe", "Acme", "Lorem ipsum", "99.99%", or "10× faster".

## Extracting an existing system

Extract at least 30 concrete values before designing on top of an existing product:

| Group | What to record |
|---|---|
| Color | background, surface steps, text primary/secondary/muted, border, accent + accent-foreground, semantic success/warning/danger/info, focus ring |
| Type | families with weights actually loaded, size ramp, line-heights, tracking, numeral style |
| Space | base unit, the 6–10 spacing values really used, container max width, gutters |
| Shape | radius per role, border widths, shadow recipes, z-index layers |
| Motion | durations, easing curves, any spring configs |
| Components | primary/secondary/ghost/destructive button, input, card, nav, dialog — with their state styles |

Live-page heuristics when only a URL or screenshot exists:

- Primary color = background of the most prominent button inside `main` (prefer non-neutral fills).
- Surface = card background; page background = body background; text = body color; accent = link color.
- Spacing unit = smallest recurring margin/padding; default radius = button radius.
- Normalize every value to one format (hex or OKLCH) with alpha blended over the real background.
- Drop the 3–6 color clusters that come from imagery or demo data inside screenshots — those are not brand colors ("demo-data contamination").
- One page in one state cannot reveal hover, focus, error, or breakpoint values: mark them `unknown`, never invent them.

"Vocalize before building": summarize the extracted system in 4–6 lines (palette, type, density, shape, motion, signature) so the user can correct it cheaply before any screen is built.

## Brand asset protocol

Triggered by a client brand and by any real product, place, or person that appears in the work (comparisons, integrations, logo rows).

- **Assets over specs.** Priority: logo > product photography > real UI screenshots > colors > fonts. A hex code is the least valuable brand fact.
- **Ask once for everything**, then search official channels: the site header SVG, `/brand`, `/press`, press kits, app-store pages, the product's own CSS.
- **Never recall brand colors or logos from memory.** Read the hex values from the brand's real CSS or SVG; count frequencies and drop black/white/gray.
- **Verify every downloaded file** is what it claims to be (an HTML error page saved under a vector-image name is the classic failure) before using it.
- **Logos are placed, never redrawn.** Use the supplied SVG/PNG; never rebuild a real logo with CSS shapes or an approximate glyph.
- **Image quality gate:** for hero imagery compare several candidates, prefer ≥2000px on the long edge (≥3000px for print), clear licence, and consistent light/grade across the set.
- Record the result in a brand spec (sources, date, logo variants and forbidden modifications, palette with forbidden colors, type, signature details, no-go zones, 3–5 mood adjectives) and reference brand colors only through tokens afterwards.
- Specific real entities (a named place, product, or person) need real images; only generic subjects may be generated. When nothing licensed is available, leave a labeled empty slot and disclose it on the first line of the delivery notes.

## Borrowing from references

Split every reference into three layers:

| Layer | Example | Rule |
|---|---|---|
| Problem | "show 40 itineraries without overwhelming" | shareable |
| Mechanism | grid logic, data shape, reveal order, interaction model, measured rhythm | borrowable, with measured values |
| Expression | palette, typefaces, shape language, illustration, copy tone, signature metaphor | off-limits |

Recognizability test: if the result reads as "a new edition of the reference", rebuild its expression layer. For an explicit "make it like X" brief, produce a Keep / Change / Do-not-copy table and label every value with its evidence level: observed, provided, or inferred.

## The persistent files

Persist decisions when the project will be touched again (multi-page sites, products, design systems). Skip persistence for one-off throwaway pages.

- **PRODUCT.md — product truth, no visual choices:** platform, stack, users, primary job, positioning, operating context (where/when/how often it is used), capabilities, evidence on hand (real quotes, metrics, logos), brand commitments, accessibility target.
- **DESIGN.md — the visual contract:** tokens + rules + do/don't, read before every UI edit and updated only deliberately.
- **Per-page overrides** (optional): a page-level file may override the master for one surface; it never silently rewrites the master.

Never overwrite an existing DESIGN.md wholesale. Read it, propose the delta, and apply it as an edit with the reason.

## DESIGN.md format

Use YAML front matter for machine-readable tokens plus short prose sections for intent:

```markdown
---
name: Harbor Ledger
colors:
  background: "oklch(98.5% 0.004 85)"
  surface: "oklch(96.8% 0.006 85)"
  ink: "oklch(22% 0.015 260)"
  ink-muted: "oklch(48% 0.012 260)"
  border: "oklch(22% 0.015 260 / 0.12)"
  accent: "oklch(52% 0.14 245)"
  accent-ink: "oklch(99% 0 0)"
  danger: "oklch(55% 0.19 27)"
typography:
  display: { family: "Schibsted Grotesk", size: 56px, weight: 600, lineHeight: 1.05, tracking: -0.02em }
  body:    { family: "Schibsted Grotesk", size: 16px, weight: 400, lineHeight: 1.55, tracking: 0 }
  numeric: { feature: "tabular-nums" }
rounded: { sm: 4px, md: 8px, lg: 14px, full: 9999px }
spacing: { unit: 4px, scale: [4, 8, 12, 16, 24, 32, 48, 64, 96, 128] }
motion: { fast: 120ms, base: 200ms, slow: 360ms, ease-out: "cubic-bezier(0.23,1,0.32,1)" }
---

## Overview          — one-sentence thesis + the named signature idea
## Colors            — each token: descriptive name, value, functional role, dosage
## Typography        — hierarchy table, pairing reason, numeral rules
## Layout            — grid, container, density, section rhythm
## Elevation & Shape — surface ladder, radius roles, shadow recipes
## Components        — buttons, inputs, cards, nav, dialog with all states
## Motion            — purposes, tokens, reduced-motion behavior
## Do / Don't        — concrete, product-specific rules
```

Writing rules: every color carries a role ("Deep teal-navy for primary actions only"), not just a value; merge near-duplicates (#333 and #2c2c2c are one token); describe shape and depth physically ("squared-off edges", "whisper-soft shadow"); write `unknown` for anything not observed. Generation prompts and component code reference token names, never repeat raw values.

## Learning the user's taste

When the user corrects a design decision ("too much shadow", "never center the hero for us", "we call them members"), turn the correction into a durable rule:

- Generalize to the class of decision, not the single instance ("no hover lift on dense list rows", not "remove the lift on row 3").
- Write it into DESIGN.md's Do / Don't with a one-line **Why** and the date.
- If code can check it, add it to the project's lint rules or note it for the design linter.
- The user's choice outranks any rubric score or reference default. Do not re-litigate a recorded preference; ask only when a new request conflicts with it.

## Self-check

- [ ] Existing tokens/system were read before any new value was introduced; conflicts were reported, not averaged.
- [ ] Every real brand color, logo, and product fact came from a verified source, not memory.
- [ ] No fabricated proof; missing evidence is a visible, listed slot.
- [ ] References were borrowed at the mechanism layer only; expression is original.
- [ ] Decisions that must survive this task are persisted in DESIGN.md / PRODUCT.md with reasons.
