# Motion Tokens, Recipes & Interruption

`motion-design.md` decides whether and why something moves. This file fixes how: the frequency gate, one canonical token set, exact recipes, choreography rules, interruption behavior, performance tiers, and the QA that proves motion holds up. Use the project's existing motion tokens when they exist; otherwise use these values verbatim — approximating curves by eye is how motion ends up feeling cheap.

## Contents

- [Frequency gate](#frequency-gate)
- [Tokens](#tokens)
- [Easing rules](#easing-rules)
- [Physicality rules](#physicality-rules)
- [Recipes](#recipes)
- [Springs and gestures](#springs-and-gestures)
- [Choreography](#choreography)
- [Interruptibility](#interruptibility)
- [Performance tiers](#performance-tiers)
- [Reduced motion](#reduced-motion)
- [Motion QA](#motion-qa)
- [Where sources disagree](#where-sources-disagree)

## Frequency gate

Decide animation by how often the person triggers it:

| Frequency | Example | Motion |
|---|---|---|
| 100+ times a day, or keyboard-initiated | command palette, list navigation, typing feedback | none — instant |
| Tens of times a day | menus, tabs, toggles | near-imperceptible (≤150ms, small distance) or none |
| Occasional | dialogs, drawers, toasts, route changes | standard transitions |
| Rare / first-time | onboarding, success of a long task, launch page hero | expressive allowed |

Test: would you still want this animation on the 50th use today? If not, shorten or remove it.

## Tokens

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* enters, exits, most UI */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);  /* larger editorial reveals */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* on-screen moves and morphs */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* sheets and drawers (iOS-like) */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);     /* Material 3 standard */

  --dur-instant: 0ms;     /* frequent and keyboard actions */
  --dur-press: 120ms;     /* press, tick, color */
  --dur-fast: 160ms;      /* hover, tooltip, small toggle */
  --dur-base: 220ms;      /* menu, popover, tab indicator, accordion */
  --dur-slow: 320ms;      /* modal, large panel */
  --dur-drawer: 450ms;    /* sheet/drawer travel */
  --dur-reveal: 600ms;    /* section reveal (Persuade surfaces only) */
}
```

Ranges behind the tokens: press feedback 100–160ms; tooltips 125–200ms; dropdowns 150–250ms; dialogs/drawers 200–500ms; section entrances 400–800ms; a hero sequence settles in ≤900ms total. Product UI stays under 300ms except sheets, drawers, and toasts. Mobile can run 20–30% shorter. Everything that arrives together lands within ~240ms of each other.

## Easing rules

- Entering and exiting UI: ease-out. On-screen movement or morphing between two positions: ease-in-out. Color/opacity-only hover: a short ease-out. Progress bars, marquees, and scroll-scrubbed timelines: linear.
- Never the browser's bare `ease` or `ease-in` for interface elements — `ease-in` makes UI feel sluggish because the slow part is where the eye is waiting.
- No bounce, elastic, or overshoot on functional UI state. Bounce is reserved for direct manipulation (drag-to-dismiss release) and deliberately playful products.
- Exits are faster than entrances: exit duration ≈ 60–75% of the enter duration (e.g. 250ms in, 180ms out). Exits are simultaneous, never a reverse stagger.
- One easing family per component.

## Physicality rules

- Never animate from `scale(0)`. Enter from `scale(0.95–0.97)` plus `opacity: 0`; dialogs from 0.96.
- Popovers, menus, and tooltips scale from their trigger: `transform-origin` at the anchor side (Radix/Base UI expose `--radix-popover-content-transform-origin` / `--transform-origin`). Centered dialogs stay centered.
- Press feedback: `:active { transform: scale(0.97) }` (range 0.95–0.98) over the press duration. Hover changes color or fill; it does not move the target away from the pointer.
- Travel distances scale with importance: 12–16px for the lead element, 6–8px for supporting elements; decoration fades in place. Fade-rise never exceeds ~24px in product UI.
- Opacity never lingers below ~0.2 during a transition; content must be readable as soon as it is needed.
- Modals and sheets animate from their trigger direction; forward navigation moves left/up, back moves right/down.

## Recipes

| Element | Recipe |
|---|---|
| Button | color/fill transition 120–160ms; `:active` scale 0.97; no lift, no shadow growth |
| Tooltip | 125–200ms, scale 0.97 → 1 from the trigger; initial delay ~400–700ms on hover, 0 on keyboard focus; once one tooltip is open, adjacent tooltips open instantly with no animation |
| Dropdown / popover | 180–220ms, scale 0.95 + opacity, origin at the trigger; close ≈ 150ms |
| Dialog | native `dialog` with `showModal()`, background `inert`; panel scale 0.96 → 1 over 250–320ms; backdrop opacity only; close ≈ 65% of open; focus goes to the first meaningful control, returns to the trigger |
| Drawer / sheet | translate 100% → 0 over 400–500ms with `--ease-drawer`; drag-to-dismiss past 40–50% of travel or velocity > ~500px/s |
| Accordion | animate `grid-template-rows: 0fr → 1fr` (or measured height) + opacity over ~200ms |
| Tabs | indicator moves with `transform`, never by animating `left`/`width` |
| Toast | slide/fade 300–400ms from one fixed corner; stacking via transform; dwell 4–6s paused on hover/focus; error toasts persist with a retry action |
| Number change | tick from the previous value over 400–800ms with tabular numerals; `aria-live` announces only the final value; never animate years, prices in checkout, or identifiers |
| Section reveal | once only, when 20–30% is visible (or `margin: -10%`); translateY 12–16px + opacity, 500–800ms, `--ease-out-expo`; or a mask reveal with `clip-path: inset(0 0 100% 0) → inset(0)` |
| Word reveal | per-word spans `aria-hidden` with the full text in an accessible label; 40–80ms per word; never split links |
| Hold-to-confirm | progress via `clip-path` over ~1.5–2s linear while pressed; snap back in ~200ms ease-out on release |
| Imperfect crossfade | mask with `filter: blur(2px)` + opacity over ~200ms; keep blur under 20px (Safari cost) |

## Springs and gestures

- Default UI spring: `{ type: "spring", duration: 0.5, bounce: 0 }`; allow `bounce: 0.1–0.3` only after a gesture with momentum. Equivalent physical config: stiffness ~100–300, damping ratio ~0.8–1.0.
- Apple-like defaults: critically damped (damping 1.0) with ~0.3–0.4s response; ~0.8 only when continuing a fling. SwiftUI's default spring is response 0.5, damping fraction 0.825.
- Springs for position, scale, and gesture; curves for opacity and color.
- Gestures: commit a drag direction only after ~10px of movement; rubber-band past bounds (constant ~0.55); project momentum to choose the resting point; always provide a non-drag alternative (buttons, keyboard).

## Choreography

- Cast each element as Lead, Support, Decoration, or Static before coding. Relate pairs as together, overlap, sequence, or carry.
- One entrance per container — never a parent entrance plus a child stagger.
- Uniform mechanical stagger on everything is forbidden. Stagger only when order communicates hierarchy: 30–50ms between rows, 60–100ms between blocks, total ≤ 500ms; stagger only the first ~5 items of a long list.
- Never stagger menus, command palettes, tabs, or frequently repeated rows.
- Hero: one settle of 0.4–0.8s (visual → headline → action), interactive immediately.
- Budget: at most three motion primitives per page (e.g. one reveal style, one scroll pattern, one signature moment). About half of strong product pages use no entrance animation at all.
- Duration for size changes scales with distance: roughly `clamp(150ms, |Δheight| / 500 px·s⁻¹, 270ms)`.
- Scroll-driven motion: wrap in `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`; the base CSS is the finished end state; declare `animation-timeline` after the `animation` shorthand.

## Interruptibility

- Use CSS transitions (which retarget from the current value) for toggles, toasts, and anything that can reverse mid-flight; keyframes restart from zero and jump.
- Use `@starting-style` (or a mounted data attribute) for entry transitions instead of keyframes.
- Never require an animation to finish before input is accepted; never rely on `animationend` for correctness.
- When a closing animation starts, set `pointer-events: none` on the outgoing element so it cannot be clicked twice.
- Prefer layout-preserving exit modes (e.g. `AnimatePresence mode="popLayout"`) over `mode="wait"`, which blocks the next state.

## Performance tiers

| Tier | Properties | Rule |
|---|---|---|
| Composite | `transform`, `opacity`, `filter` (small) | default for all motion |
| Paint | `box-shadow`, `border-radius`, color, background | short transitions only; animate a pseudo-element's opacity instead of a shadow |
| Layout | width, height, top, left, margin, padding, font-size | never for UI motion |

Frame budget is 16.7ms at 60Hz (8.3ms at 120Hz). Do not set React state per frame — write `transform` to a ref. Do not drive many children through one parent CSS variable (style-recalc storm). Add `will-change` only after a measured problem and remove it afterwards. Cap canvas DPR at 2, pause offscreen loops, and profile on a real mid-range phone.

## Reduced motion

Reduced motion means fewer and gentler, not broken and not zero:

- Remove parallax, scroll-jacking, large travel, zoom, rotation, depth, and autoplay.
- Keep opacity and color transitions that communicate state (≤150ms crossfade).
- Reveal-on-scroll content renders in its final state immediately — not a faster version of the animation.
- Do not ship a blanket `* { animation-duration: 0.01ms !important }` that also kills state feedback; if a global reset is used, provide an escape hatch for essential feedback.
- Also respect `prefers-reduced-transparency` and `prefers-contrast` on glass and blur surfaces.

## Motion QA

For every motion family, test and record:

- interrupt at ~30% and ~70% of the duration — it must retarget smoothly;
- toggle five times within one second — no stuck, doubled, or orphaned states;
- press Escape mid-animation — the element closes and focus returns to the trigger;
- reduced motion on — same content, order, and actions;
- background the tab mid-animation and return;
- slow device (4× CPU throttle) — no long tasks during the animation, no layout shift.

Fix in this order of preference: delete the animation, reduce it, fix easing, fix origin, make it interruptible, move it to the compositor, add asymmetric timing, then polish.

## Where sources disagree

The researched skills conflict on a few points; these are the resolved defaults:

- **Exit easing:** ease-out with a shorter duration (not ease-in) for UI exits; ease-in is acceptable only for an element leaving the viewport entirely in a narrative sequence.
- **Press feedback:** scale 0.97 for buttons and cards; translateY(1px) is acceptable for flat, text-like buttons in dense Operate surfaces.
- **Tooltip delay:** a hover delay to prevent accidental tooltips, zero delay on focus, and instant open for neighbors once one is open.
- **Hover lift:** not by default; allowed only on primary interactive surfaces (large product cards) where it communicates "pick me".
