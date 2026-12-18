# Component Patterns

Concrete rules for the components that appear in almost every build. Each pattern lists the states that must exist — a component without its full state set is unfinished, not just unpolished. State behavior, thresholds, forms, feedback, and layering are specified in `interaction-craft.md`; chart selection and encoding in `data-viz.md`.

## Contents

- [Navigation](#navigation)
- [Cards](#cards)
- [Tables](#tables)
- [Charts](#charts)
- [Forms](#forms)
- [Modals and dialogs](#modals-and-dialogs)
- [Empty states](#empty-states)
- [Loading states](#loading-states)
- [Error states](#error-states)
- [Micro-interactions](#micro-interactions)

## Navigation

- **Marketing site:** top nav, sticky or not based on page length; collapse to a hamburger/drawer below the tablet breakpoint; keep the primary CTA visible even in the collapsed state.
- **Dashboard/app:** collapsible sidebar with contextual sub-navigation is the dominant 2026 SaaS pattern (Notion/Linear/Asana-style) — persistent on desktop, becomes a bottom bar or drawer on mobile, never a shrunk sidebar squeezed into a small viewport.
- Always mark the active route with more than color alone (weight, background, icon fill change) so active state survives grayscale/contrast constraints.

## Cards

- A card's padding, radius, and shadow must come from the fixed system in `design-system.md` — no ad hoc values per card.
- Vary card content and layout by actual information type, not one repeated template for everything. A repetitive identical-card grid where every card carries the same weight is the visual signature of a template, not a designed screen.
- Give the card's primary piece of information (a name, a price, a status) clear visual dominance over metadata inside the same card.
- Interactive cards need a visible hover/focus affordance that doesn't rely on cursor changes alone (keyboard users need it too).

## Tables

- Use a real table for dense tabular data; do not fake a table with divs unless the layout genuinely needs the flexibility a table can't offer.
- Provide sort/filter affordances only where they add real value — don't add filter chrome to a 5-row table.
- On mobile, tables either scroll horizontally inside their own contained region (never causing page-level horizontal scroll) or transform into a stacked card-per-row layout when column count is high and row identity matters more than cross-row scanning.
- Numeric columns right-align with tabular figures; text columns left-align; never center-align data columns.
- Include a real empty state ("no results for this filter") distinct from the loading state.

## Charts and Data Visualization

- **Chart Selection by Job**: Use line/area charts for temporal trends, bar charts for discrete categorical comparisons, and KPI sparklines for quick health checks. Avoid pie charts with more than 4 slices; prefer a horizontal bar list.
- **Title and Context**: Every chart must feature an explicit title, measurement unit, timeframe, and a summary stat (e.g. "+14.2% vs last month") so users grasp the meaning before scanning axes.
- **Color Discipline**: Map chart series to theme semantic tokens. Use the primary accent for the main series and muted neutral tones for comparison/historical data. Never use decorative rainbow palettes or arbitrary gradients.
- **Interactivity & Accessibility**: Provide crisp tooltips with tabular numbers on hover. Provide an accessible tabular data view or screen-reader summary (`aria-label` or hidden table) alongside the visual canvas.
- **Library Integration**: Recharts, Tremor, or lightweight SVG paths for simple sparklines. Ensure responsive container scaling with `ResponsiveContainer`.

## Forms

- Every field has a visible label — never placeholder-only text as the label (placeholder disappears on input, breaking usability and accessibility).
- Group related fields with proximity/spacing before adding a visible divider.
- Inline validation on blur or submit (not on every keystroke, which feels hostile) with a specific, actionable message — "Enter a valid email" not "Invalid input."
- Primary submit action is visually dominant; destructive/cancel actions are visually subordinate.
- Multi-step forms show progress and allow going back without losing entered data.
- Disabled/submitting state on the submit button prevents double-submit and gives feedback (spinner + label change, e.g. "Saving...").

## Modals and dialogs

- Use a modal only for something that must interrupt the current flow (confirmation of a consequential action, a focused short task) — not as a default container for anything that could be an inline panel or its own page.
- Trap focus inside while open, return focus to the trigger on close, close on Escape and on backdrop click (unless the action is destructive and requires explicit confirmation).
- Destructive confirmation modals state the exact consequence in plain language (what, how many, is it reversible) — never a generic "Are you sure?".

## Empty states

- Every list, table, dashboard widget, and search result has a designed empty state — not a blank area or a lone "No data" string.
- An empty state explains *why* it's empty (no data yet vs. no results for this filter vs. an error) and gives one clear next action when applicable (e.g., "Create your first project").
- Match the empty state's tone to the product register — playful illustration fits a consumer app; a quiet, minimal empty state fits enterprise/fintech/luxury.

## Loading states

- Prefer skeleton screens shaped like the real content (matching card/row/chart shape) over a generic spinner — this reduces perceived wait and prevents layout shift when content arrives.
- A spinner is acceptable for short, indeterminate actions (button submit) but not for full-page/section loads with a known approximate shape.
- Never show stale/placeholder content that looks like real data during load (a fake "$0.00" that could be mistaken for a real value) — use an explicit skeleton shape instead.

## Error states

- Distinguish field-level validation errors, section-level load failures, and full-page/app-level failures — each needs different visual treatment and recovery action.
- Every error state gives a next step: retry action, contact/support path, or a way back — never a dead end.
- Error copy is specific about what happened when known ("Couldn't save — check your connection") rather than a generic "Something went wrong," reserving the generic message only for truly unclassified failures.
- Never use color (red) as the only signal — pair with an icon and text.

## Micro-interactions

- Hover/focus/active/disabled states are defined for every interactive element, not just the default and hover.
- Transitions are short (120–200ms for most UI feedback) and use a standard ease-out — avoid bouncy/elastic easing on functional UI chrome, which reads as playful/consumer even in serious products where that tone is wrong.
- A micro-interaction should confirm an action or draw attention to a real change — decorative motion with no functional tie (e.g., idle-looping animations, parallax with no narrative purpose) should be justified against `motion-design.md` decision gate before inclusion.
- Respect `prefers-reduced-motion` for any non-essential animation.
