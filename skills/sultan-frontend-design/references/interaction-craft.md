# Interaction Craft: States, Feedback & Forms

`component-patterns.md` lists which components need which states. This file specifies how each state behaves, with the thresholds that separate a professional interface from one that merely works.

## Contents

- [The eight interactive states](#the-eight-interactive-states)
- [Focus and hit areas](#focus-and-hit-areas)
- [Controls and sizing](#controls-and-sizing)
- [Waiting: loading thresholds](#waiting-loading-thresholds)
- [Feedback: toasts, inline, optimistic](#feedback-toasts-inline-optimistic)
- [Forms](#forms)
- [Destructive actions](#destructive-actions)
- [Overlays and layering](#overlays-and-layering)
- [Navigation behavior](#navigation-behavior)
- [Cognitive load limits](#cognitive-load-limits)

## The eight interactive states

Every interactive component defines: default, hover, focus-visible, active/pressed, disabled, loading, error, and success. When several apply at once, the visible priority is disabled > loading > error > active > focus > hover > default.

- **Hover** only inside `@media (hover: hover) and (pointer: fine)`; never the only path to information or actions on touch devices.
- **Active** responds within 100ms (80–150ms visual feedback) — a press scale or fill change.
- **Disabled** is never opacity alone: combine reduced contrast (≈0.4–0.55 opacity or a muted token), `cursor: not-allowed`, and the native `disabled` / `aria-disabled` attribute; explain why when the reason is not obvious. Read-only looks different from disabled.
- **Loading** keeps the control's width (stack the label and spinner in one grid cell so width never changes), sets `aria-busy`, and prevents double submission.
- **Success** appears only after a real confirmed response — never optimistic copy for an unsent request.
- Border width never changes between states (it shifts layout); express state with color, inset shadow, or outline instead.

## Focus and hit areas

- Focus ring: 2px solid outline with 2px offset (inputs: inset, offset ≈ −2 to −3px), ≥3:1 against adjacent colors, never animated in, never removed without replacement. Reserve a transparent outline at rest so the ring does not shift layout.
- Focus must never be obscured by sticky headers, cookie bars, or toasts (WCAG 2.4.11) — add `scroll-padding-top` equal to sticky chrome height.
- Hit area ≥44×44 CSS px on touch (48dp Android); the visual can be smaller if a `::before` with negative inset (≈ −8 to −12px) expands the target. WCAG 2.2 floor is 24×24 with spacing; treat 44 as the real target. Keep ≥8px between adjacent targets.
- `touch-action: manipulation` on controls removes double-tap delay; `-webkit-tap-highlight-color: transparent` only when a custom pressed state exists.

## Controls and sizing

- Marketing surfaces: control height 44–52px, 15–16px label, ~20px horizontal padding, at most two button sizes per page.
- Operate surfaces: 32–40px controls with 44px hit areas on touch; 13–14px labels.
- Exactly one filled primary button per view; secondary actions outlined or ghost; destructive uses the danger token only for irreversible actions.
- Button labels never wrap at any supported width; CTA labels are verb + object.
- Never hide the same action twice on one screen (e.g. a sticky-nav CTA duplicating the hero CTA while both are visible).

## Waiting: loading thresholds

| Expected wait | Treatment |
|---|---|
| < 300ms | nothing — showing a spinner causes flicker |
| 300ms – 2s | inline spinner or pressed-state; once shown, keep it ≥300ms |
| 2 – 10s | skeleton shaped like the real content (rows at full line-height so nothing jumps) |
| 10 – 30s | determinate progress with a cancel action; "taking longer than usual" note at ~15s |
| > 60s | treat as failure: explain and offer retry or background processing |

- Keep previous data visible while refetching (stale-while-revalidate) instead of blanking the screen.
- Never show plausible fake values during load (a "$0.00" that could be read as real).
- Retries back off (≈2s, 4s, 8s) and then offer a support path with an error ID.

## Feedback: toasts, inline, optimistic

- Prefer feedback where the action happened: a copied button reads "Copied" for ~2.5s; a saved field shows a quiet inline check. Do not toast effects the user can already see.
- Toasts are for background results and failures the page cannot show: one corner, dwell 4–6s, pause on hover and focus, `aria-live="polite"` (errors `role="alert"` only when urgent). Error toasts do not auto-dismiss and carry one retry action.
- Optimistic updates: apply instantly, stay silent on success, roll back visibly on failure with a persistent "Try again".
- Search debounce ~250ms; command palettes open instantly and never animate rows while filtering.

## Forms

- Labels above fields, always visible; no placeholder-as-label and no floating labels.
- Inputs at least 16px text on mobile (prevents iOS zoom) and ~48px tall on touch; use the right `type`, `inputmode`, `autocomplete`, and `enterkeyhint`.
- Validate on blur after the field has been touched, then live on each input while it is invalid; never validate an untouched field or on first keystroke.
- The error replaces the helper text in a reserved slot (`min-height: 1lh`), is linked with `aria-describedby`, and the field gets `aria-invalid`. On submit: focus the first invalid field and announce a one-line summary in a `role="status"` region.
- Errors answer what happened, why, and what to do; keep the user's input; accept forgiving formats (spaces in card numbers, any phone formatting).
- Never block paste (passwords, codes); support password managers and one-time-code autofill (WCAG 3.3.8 accessible authentication).
- Keep submit enabled except while in flight; prevent duplicates with an in-flight state (and an idempotency key server-side). Use `form.requestSubmit()` rather than `submit()` so validation runs.
- Do not ask for the same information twice in one flow (WCAG 3.3.7); warn before discarding unsaved changes.
- Keep forms short: ≤6 fields per step for public forms; split longer flows into steps with visible progress and safe back navigation.

## Destructive actions

- Reversible actions: act immediately and offer Undo for 5–10s.
- Irreversible actions: a confirmation that states exactly what, how many, and that it cannot be undone; for high-impact deletes require typing the resource name.
- Bulk actions state the scope and report partial failures item by item.

## Overlays and layering

- Dialogs: native `dialog` + `showModal()`; the rest of the page `inert`; Escape closes; focus returns to the opener. A modal is not the default container — prefer inline panels or pages.
- Menus and popovers: the Popover API or a portal so they escape `overflow: hidden` ancestors; flip within ~16px of a viewport edge; never clipped by a card.
- Z-index scale only: base 0 · raised 10 · sticky 100 · dropdown 200 · overlay 300 · modal 400 · toast 500 · tooltip 600.
- Carousels and auto-advancing content pause on hover and focus, expose a visible pause after 5s, and never auto-advance under reduced motion.

## Navigation behavior

- Back restores scroll position, filters, and tab state; every meaningful view has a shareable URL.
- Mobile bottom navigation: 3–5 labeled destinations, never icons alone.
- Breadcrumbs for hierarchies three or more levels deep.
- Mark the active route with more than color (weight, indicator, or icon fill).

## Cognitive load limits

- 3–5 primary options per decision; ≤5 top-level navigation items on mobile; ≤4 items the user must hold in memory across steps.
- Pricing: 3 tiers (4 at most) with exactly one recommended, emphasized by substance (what is included), not only by color.
- Group with proximity first (8–12px inside a group, 32–48px between groups), containers second.
- A Von Restorff highlight always pairs color with a non-color signal (label, weight, position).
