# Dashboard, SaaS & Admin Patterns

A dashboard's job is to let a returning user answer "what needs my attention" and "how is X doing" quickly, then act. Optimize for scan speed and information density appropriate to usage frequency — not for first-impression visual drama.

## Contents

- [Shell structure](#shell-structure)
- [Overview/home screen](#overviewhome-screen)
- [Data density](#data-density)
- [Stat/metric cards](#statmetric-cards)
- [Filters and search](#filters-and-search)
- [Settings and admin screens](#settings-and-admin-screens)
- [B2B vs. consumer-facing dashboard](#b2b-vs-consumer-facing-dashboard)
- [Charts and operating details](#charts-and-operating-details)

## Shell structure

- Persistent sidebar (collapsible) for primary navigation, top bar for search/account/notifications/context-switching (e.g., workspace switcher). This is the dominant, well-tested 2026 SaaS pattern for a reason — don't reinvent navigation structure without cause.
- Keep the sidebar's information architecture shallow: primary sections at the top level, sub-navigation only when a section genuinely has multiple views. Deeply nested navigation forces the user to hunt.
- Breadcrumbs when navigation depth exceeds two levels; skip them for shallow apps where they'd just repeat the sidebar.

## Overview/home screen

- Lead with the 3–5 numbers/statuses that matter most, not everything the system tracks. A dashboard that shows everything shows nothing with priority.
- Order content by what the user needs to act on first (alerts, pending items, anomalies) before passive historical charts.
- Avoid a wall of identical stat cards with no visual hierarchy between them — the most important metric should be larger, first, or otherwise distinguished, not just first in DOM order by convention.

## Data density

Match density to usage frequency and expertise, per `spacing-layout.md`:

- **Daily power-user tool** (analytics, trading, ops dashboards): tight spacing, small-to-medium type, tables over cards where data is tabular, minimal decorative chrome, keyboard shortcuts where feasible.
- **Occasional-use admin/settings screens**: more breathing room is fine since scan speed matters less than clarity for an infrequent visitor.
- Never apply landing-page-level whitespace to a data-dense daily tool — it wastes the screen space the user actually needs.

## Stat/metric cards

- Show the number large and unambiguous, with its unit/context immediately adjacent (not requiring a hover/tooltip to understand what's being measured).
- A trend indicator (delta vs. previous period) needs both direction and magnitude, and must not rely on color alone (pair an up/down icon with the color).
- Avoid decorative gradient text or gradient fills on the number itself purely for style — the number is the content; let typography weight/size carry the hierarchy instead of a gradient effect.

## Filters and search

- Persistent, visible filter/search affordance for any list/table a user returns to repeatedly — don't bury filtering behind an extra click on a frequently-filtered view.
- Show active filters as removable chips so the user can see and undo their current view state at a glance.
- Preserve filter/sort state across navigation within a session where the user would reasonably expect it (returning to a list shouldn't silently reset their filters).

## Settings and admin screens

- Group settings by real mental model (Account, Billing, Team, Security, Integrations), not by implementation detail.
- Destructive settings actions (delete workspace, remove member, revoke access) get explicit confirmation with the exact consequence stated — see `component-patterns.md`.
- Save state clearly: either autosave with a visible "saved" confirmation, or an explicit save action with a disabled/loading state and success confirmation — never leave the user unsure whether a change persisted.

## B2B vs. consumer-facing dashboard

Two dashboards under one label diverge sharply:

- **Internal/B2B SaaS dashboard** (used by professionals, at work, often trained): tolerate density, jargon appropriate to the domain, fewer explanatory affordances, keyboard-first patterns.
- **Consumer-facing account dashboard** (e.g., a travel/booking "my account" area, a subscription management page): needs more explanatory copy, more generous spacing, friendlier tone, less jargon, and should not resemble an internal admin tool at all — this is the failure mode that makes a luxury or consumer product suddenly feel like enterprise software.

Confirm which of these two registers the request actually implies before building — "dashboard" alone does not disambiguate, and defaulting to the dense B2B template for a consumer-facing request is one of the most common category mismatches.

## Charts and operating details

- Choose charts with the thresholds in `data-viz.md`: fewer than 4 points becomes a stat card, bars sorted and zero-based, direct labels instead of legends, no dual axes, a table equivalent for every chart.
- Operate-mode controls are 32–40px tall with 44px touch hit areas; tables with 50+ rows virtualize; keep previous data visible while refetching; filters and sort state live in the URL.
- No entrance choreography on dashboards: data appears in place, number changes tick briefly with tabular figures, and the only persistent motion is live status that actually changes.

## Self-check

- [ ] Charts follow `data-viz.md` and each has a non-visual equivalent.
- [ ] The 3–5 most important numbers/statuses are visually prioritized over the rest.
- [ ] Data density (spacing, type size, table vs. card) matches actual usage frequency, not a default.
- [ ] Stat cards show clear units and trend direction+magnitude without relying on color alone.
- [ ] Filter/search state behaves the way a returning daily user would expect.
- [ ] B2B-dense vs. consumer-facing register was deliberately chosen, not defaulted.
