# Mobile & Responsive Design

Every build is designed for desktop, tablet, and mobile as three intentional layouts sharing one system — never one desktop layout mechanically shrunk. Decide what changes at each breakpoint before writing markup, not after by reacting to what breaks.

## Contents

- [Breakpoints](#breakpoints)
- [What actually changes, not just shrinks](#what-actually-changes-not-just-shrinks)
- [Navigation transformation](#navigation-transformation)
- [Content priority](#content-priority)
- [Tables on mobile](#tables-on-mobile)
- [Touch targets](#touch-targets)
- [Typography and spacing at small sizes](#typography-and-spacing-at-small-sizes)
- [Design mobile-first when the product is mobile-first](#design-mobile-first-when-the-product-is-mobile-first)

## Breakpoints

Use the framework's built-in breakpoints (Tailwind's `sm/md/lg/xl/2xl`) rather than inventing custom breakpoint values, unless the product has a stated device-support requirement that demands otherwise. Design and check at minimum: ~375px (mobile), ~768px (tablet), ~1280px+ (desktop).

## What actually changes, not just shrinks

For every section, decide explicitly:

- **Navigation transformation** — not just a smaller version of the desktop nav.
- **Content priority** — what's hidden, collapsed, or deferred to a secondary view.
- **Layout transformation** — multi-column to single-column, sidebar to bottom sheet/drawer, table to stacked cards.
- **Touch target sizing** — interactive elements grow, not shrink, on touch surfaces.
- **Typography/spacing adjustment** — not simply scaled down uniformly; some elements need disproportionate adjustment (a 56px desktop hero headline rarely just becomes a linearly-scaled 28px — it needs its own considered mobile size and line count).

## Navigation transformation

- Marketing site: top nav → hamburger/drawer, primary CTA stays visible or moves to a persistent bottom bar.
- Dashboard/app: sidebar → bottom tab bar (for a handful of top-level destinations) or a slide-out drawer (for deeper IA) — bottom tab bar wins when there are ≤5 primary destinations and they're used constantly; drawer wins for deeper, less-frequent navigation.
- Never render a full desktop sidebar squeezed into a mobile viewport — that's shrinking, not redesigning.

## Content priority

- Identify the single most important thing on each screen for a mobile user (often narrower than desktop — mobile users are frequently task-focused, not browsing) and ensure it survives above the fold.
- Secondary content can collapse behind a "show more" / accordion / secondary tab rather than disappearing entirely or forcing an enormous scroll.
- Multi-column desktop layouts (e.g., a 3-column dashboard) need an explicit decision per column: does it stack in the same order, reorder by priority, or move to a separate view/tab?

## Tables on mobile

- Two acceptable patterns: horizontal scroll contained within the table's own region (with a visible scroll affordance, never triggering page-level horizontal scroll), or a stacked card-per-row transformation where each row becomes a labeled key-value card.
- Choose card-per-row when the user needs to read one row's full detail at a time; choose horizontal scroll when cross-row comparison across columns matters more.
- Always keep the row's primary identifier (name, ID) visible/pinned regardless of which pattern is used.

## Touch targets

- Minimum comfortable touch target: 44×44px (iOS HIG / general usability convention) even where WCAG 2.2's minimum technical requirement is smaller — treat 44×44 as the real target for touch surfaces, not just the accessibility floor.
- Increase spacing between adjacent touch targets on mobile beyond the desktop hover-based spacing — mis-taps are costlier than mis-clicks (no easy hover-preview).
- Any desktop-only interaction (hover-to-reveal menus, hover tooltips as the only path to information) needs a tap/press-based mobile equivalent — hover state must never be the only way to access something on a touch device.

## Typography and spacing at small sizes

- Body text stays at or above 16px on mobile (smaller causes iOS Safari to auto-zoom on input focus, and is generally hard to read on-device).
- Reduce section vertical spacing proportionally more than you'd expect — desktop's generous rhythm (80–128px between marketing sections) typically compresses to 48–64px on mobile, not a small linear reduction.
- Large desktop display headlines need a dedicated mobile size/line-count decision, not a CSS `clamp()` applied blindly without checking how the actual headline text wraps.

## Design mobile-first when the product is mobile-first

For a genuinely mobile-first product (a consumer app primarily used on-phone), design the mobile layout first and treat desktop/tablet as the expanded case, not the reverse. This changes real decisions: navigation defaults to bottom-tab from the start, touch-sized targets are the baseline (not an afterthought), and content hierarchy is built around a single-column scroll from the beginning rather than being retrofitted from a multi-column desktop design.

## Mobile web platform details

- Viewport meta: `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`; never disable zoom.
- Safe areas: pad fixed bars with `env(safe-area-inset-*)` plus a fallback value.
- Inputs ≥16px text (prevents iOS focus zoom); correct `inputmode`, `autocomplete`, and `enterkeyhint`.
- `touch-action: manipulation` on controls; `overscroll-behavior: contain` on inner scrollers, sheets, and modals.
- `svh` for heroes, `dvh` for full-height app shells; test with the on-screen keyboard open.
- `theme-color` meta per color scheme; hover-only affordances gated by `@media (hover: hover) and (pointer: fine)`.
- Breakpoint set to verify: 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920. Fewer, content-driven breakpoints (e.g. 40rem and 60rem) plus container queries usually beat many device breakpoints.

## Self-check

- [ ] Navigation has an explicit, different structure per breakpoint tier — not a uniformly shrunk desktop nav.
- [ ] Every multi-column layout has a stated per-column mobile behavior (stack/reorder/separate view).
- [ ] Tables use a deliberate mobile pattern (scroll-contained or stacked cards), never causing page-level horizontal scroll.
- [ ] Touch targets are ≥44×44px with adequate spacing between adjacent targets.
- [ ] Body text stays ≥16px on mobile; large headlines have a dedicated mobile treatment, not blind linear scaling.
