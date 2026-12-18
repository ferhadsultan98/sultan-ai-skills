# Design System Generation

Establish this system once, before building screens, and never deviate from it within one build. If the project already has a system (Tailwind config, theme tokens, existing components), extend it instead of creating a second one — a competing system inside one codebase is worse than a mediocre single system.

## Contents

- [What to decide](#what-to-decide)
- [Page shell](#page-shell)
- [Grid strategy](#grid-strategy)
- [Radius system](#radius-system)
- [Shadow/elevation system](#shadowelevation-system)
- [Border system](#border-system)
- [Icon strategy](#icon-strategy)
- [Button and input variants](#button-and-input-variants)
- [Stack defaults](#stack-defaults)

## What to decide

Before writing a component, fix each of these and write them down (as Tailwind config / CSS variables / theme constants — not as a prose note):

- page max width
- grid strategy (columns, gutters, breakpoints)
- spacing scale (see `spacing-layout.md`)
- typography scale and font roles (see `typography.md`)
- background hierarchy (page vs. surface vs. elevated surface)
- primary color + neutral ramp + semantic colors (see `color-system.md`)
- radius system
- shadow system
- border system
- icon set
- button and input variants

## Page shell

Pick max width from product type, not habit:

| Product type | Typical max width | Reason |
|---|---|---|
| Marketing/landing page | 1280px content, full-bleed hero sections allowed | Wide hero impact, readable body measure inside |
| SaaS dashboard | 1440–1600px, often fluid with sidebar | Data density benefits from more horizontal room |
| Content/article/blog | 680–760px for text column | Optimal reading line length (~60–80 characters) |
| Marketplace/e-commerce grid | 1280–1440px | Balance grid density with breathing room |
| Mobile-first app | Design at 375–430px first, scale up | Prevents desktop-shrunk-to-mobile layouts |

## Grid strategy

Default to a 12-column grid with responsive gutters (16px mobile, 24px tablet, 32px desktop) unless the product calls for something else (e.g., a strict content-column layout for editorial). Dashboards commonly use a fixed sidebar (240–280px) + fluid content area rather than a symmetric grid. State the grid explicitly; don't let it emerge ad hoc per section.

## Radius system

Pick 2–3 radius values total and assign them by role, not by feel per component:

- **sharp/none (0–2px):** dense data UI, financial figures, enterprise tools where precision is the message
- **small (6–8px):** default for buttons, inputs, small cards in most modern SaaS
- **medium (12–16px):** marketing cards, feature panels, consumer apps
- **large (20px+) / pill:** hero elements, luxury/lifestyle brands, prominent CTAs

Do not mix an unrelated radius on every component "because it looks nice" — pick one scale (e.g., sm=6px, md=10px, lg=16px) and assign every component a role from it. Uniform 16px on literally everything is the most common generic-AI tell; varying radius meaningfully by element role reads as intentional.

## Shadow/elevation system

Define 2–4 elevation levels tied to z-order meaning, not decoration:

- **flat (no shadow):** default resting surface, most cards in dense/enterprise UI
- **low:** hover state, subtly raised card in consumer/lifestyle UI
- **medium:** dropdowns, popovers, sticky headers
- **high:** modals, dialogs, toasts

A shadow should answer "why is this above the page." If every card has the same soft shadow at rest, none of them are actually elevated — flatten the default and reserve shadow for real elevation changes.

## Border system

Decide once: does this product separate surfaces with borders (1px, low-contrast neutral) or with background-color steps (surface vs. elevated-surface tokens) or both selectively? Dense enterprise UI often prefers hairline borders for scanability; consumer/lifestyle UI often prefers soft background steps and shadow instead of visible borders. Don't mix both as the default separator on every surface.

## Icon strategy

Prefer the existing project's icon set. For new builds, `lucide-react` is the strong default (consistent stroke weight, huge coverage, tree-shakeable, matches shadcn/ui). Use one icon library only — do not mix Unicode/emoji glyphs with a real icon library for functional icons. Every icon-only interactive element needs an accessible label (`aria-label` or equivalent).

## Button and input variants

Fix a small, closed set — do not invent a new button style per screen:

- **Primary:** filled, the accent color, used once per view for the single most important action
- **Secondary:** outlined or low-emphasis fill, for supporting actions
- **Ghost/tertiary:** text-only or minimal, for low-emphasis actions (cancel, "learn more")
- **Destructive:** distinct color (semantic danger token), used only for irreversible/destructive actions

Inputs: one consistent height scale (matches spacing scale), one border/focus treatment, visible labels (never placeholder-only — see `component-patterns.md`), consistent error state styling reused everywhere a field can be invalid.

## Stack defaults

Default stack when starting greenfield and no project constraints apply: React + TypeScript + Tailwind CSS + shadcn/ui components + lucide-react icons. This mirrors what current leading AI app builders default to and gives access to accessible, composable primitives without reinventing form controls, dialogs, and dropdowns from scratch.

When a real project exists: detect its actual framework, styling approach (Tailwind vs. CSS Modules vs. styled-components vs. plain CSS), component library, and existing tokens before writing anything. Reuse them. Introducing a second styling system or a competing component library into an existing codebase is a correctness failure, not just a style preference — never do it to chase a "nicer" default.
