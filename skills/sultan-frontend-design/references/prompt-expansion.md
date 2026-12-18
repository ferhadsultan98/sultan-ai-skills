# Prompt Expansion Engine

The user will typically give you one sentence. This is the internal process that turns it into a buildable brief. Do this silently, in your own reasoning — do not present a formal "brief document" to the user unless they explicitly ask for the design spec, not the build.

## Contents

- [The pipeline](#the-pipeline)
- [Step detail](#step-detail)
- [Worked example](#worked-example)
- [When the request is already detailed](#when-the-request-is-already-detailed)

## The pipeline

```
short request
  -> product type & category conventions
  -> audience & context of use
  -> direction gate (explicit / inherited / ask once / safely infer)
  -> emotional register + primary direction + optional modifier
  -> information hierarchy (what matters most, second, least)
  -> page architecture (which screens/sections exist and in what order)
  -> design tokens (Phase 5 in SKILL.md — spacing/type/color/radius/shadow)
  -> component inventory (which patterns from component-patterns.md apply)
  -> interaction & state inventory (loading/empty/error/success for each dynamic area)
  -> implementation
  -> visual self-review
  -> targeted improvement pass
```

Most arrows are internal decisions. The exception is the direction gate in `style-selection.md`: for a greenfield visual build where multiple directions would produce materially different outcomes, ask one compact selector question and recommend an option before coding. Do not ask when the user already chose a direction, an existing product system decides it, or a small low-risk addition can safely inherit context. If a non-style ambiguity materially changes product scope, ask only when a wrong assumption would waste substantial work; otherwise choose the likely reading and disclose it.

## Step detail

**Product type.** Classify against known categories: marketing/landing page, SaaS dashboard, admin/internal tool, marketplace, booking/travel, e-commerce, content/media, portfolio, mobile-first consumer app, developer tool, fintech, healthcare. The category sets baseline conventions (a dashboard needs a persistent nav + data density; a landing page needs a scroll narrative with one conversion goal) — read `landing-page-patterns.md` or `dashboard-patterns.md` accordingly once classified.

**Audience & context.** Who opens this, on what device, in what mental state, how often? A daily internal power-user tool tolerates density and fewer explanatory affordances than a first-time consumer signup flow. This determines information density and how much hand-holding (empty states, tooltips, onboarding copy) is warranted.

**Visual direction.** Read `style-selection.md`, then name one primary direction and at most one modifier in a product-grounded phrase, e.g. "Swiss/editorial with accessible-calm restraint for a public research archive" or "data-dense with motion used only for causal state changes in a trading workspace." Avoid vague adjectives like "modern" or "clean" alone; they constrain nothing. The direction must change at least hierarchy, type, spacing, imagery, interaction, or implementation, and immediately rule out one tempting default.

**Information hierarchy.** Before any layout: what is the single most important thing on this screen? What's the primary action? What's supporting/secondary? What can be deferred to a detail view or hidden by default? Rank everything the user asked for (explicitly or implicitly) into primary / secondary / tertiary before deciding sizes or positions.

**Page architecture.** List the actual screens or sections and their order. For a landing page: which sections, in what sequence, each with one job. For an app: which views exist, what the nav structure is, what's the default/landing view inside the app. Do this as a short list before writing markup.

**Design tokens.** Hand off to `design-system.md`. This is where the brief becomes concrete: max width, spacing scale, type scale, one primary accent + reason, neutral ramp, radius system, shadow system, icon set.

**Component inventory.** From the architecture, list which component patterns are actually needed (cards, table, form, modal, nav, empty state, etc.) and pull the relevant ones from `component-patterns.md`. Don't build components the brief doesn't need.

**Interaction & state inventory.** For every area with dynamic data: what does it look like loading, empty, with one item, with realistic full data, on error, and (if applicable) mid-submit? This list feeds directly into implementation — build these states, don't bolt them on after.

## Worked example

Request: **"Create a luxury travel booking dashboard."**

- Product type: booking/travel product with a dashboard component (likely a post-login "my trips + discovery" surface, not a public marketing site) — read both `dashboard-patterns.md` for the shell and `landing-page-patterns.md` if a discovery/browse surface is also implied.
- Audience: affluent travelers booking high-value trips, likely on desktop for planning and mobile for on-trip reference; infrequent but high-stakes use (not a daily power-user tool).
- Visual direction: "quiet luxury — like a private aviation or five-star hospitality brand's client portal." Rules out: bright saturated accent colors, playful rounded illustration, dense data-grid aesthetics, gamified badges.
- Hierarchy: primary = current/upcoming trip status and next action; secondary = curated recommendations/discovery; tertiary = account/settings/support.
- Architecture: trip overview (hero-like but restrained), upcoming itinerary card, curated destination/property recommendations, past trips, minimal persistent nav.
- Tokens: generous whitespace, a serif or high-contrast display face for headings paired with a restrained sans body, low-saturation deep neutral palette (charcoal/cream/stone) with a single muted accent (deep gold, forest, or ink blue) reserved for price/CTA emphasis, soft large-radius imagery with sharp-cornered UI chrome for contrast, minimal shadow, real destination photography treatment (not stock-icon illustration).
- Components: itinerary card, recommendation card with large image, minimal top nav, quiet secondary buttons, no dense tables.
- States: empty ("no upcoming trips" with a tasteful prompt to explore), loading (skeleton matching card shapes, not a spinner over blank white), error (booking sync failed — calm, actionable copy, no alarming red).

Compare this to **"Create a modern B2B analytics SaaS dashboard"**: same "dashboard" word in the request, completely different answer at every step — dense information, persistent sidebar nav, data tables and charts as primary content, a single functional accent (usually blue or indigo) used sparingly for interactive elements only, tight spacing scale, tabular figures, near-zero decorative imagery. The two must not converge on the same template.

## When the request is already detailed

If the user provides real specifics (exact copy, brand colors, existing screenshots, an existing codebase), this pipeline still runs, but every step becomes "extract from what's given" instead of "infer from category conventions." Never override explicit user-supplied direction with a generic default.
