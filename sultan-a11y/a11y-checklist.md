# WCAG 2.2 AA Checklist

## Keyboard
- Every interactive element reachable via Tab, operable via Enter/Space (or arrows for composite widgets like tabs/radio groups).
- Focus never trapped without an escape (modal must return focus on close, Esc must work).
- Visible focus indicator with ≥3:1 contrast between focused/unfocused states.

## Screen reader / semantics
- Native HTML element used instead of a div+ARIA reimplementation wherever possible (`<button>` not `<div role="button">`).
- Custom widgets (dropdown, modal, tabs) expose correct ARIA role/state (`aria-expanded`, `aria-selected`, `aria-modal`).
- Images: meaningful images have `alt` text; decorative images have empty `alt=""`.
- Form fields have real `<label>` elements, not placeholder-only text.

## Dynamic content
- Content that updates without moving focus (form success/error, toast, live count) uses `role="status"` (polite) or `role="alert"` (assertive) so it's announced.

## Contrast
- Normal text ≥4.5:1, large text (≥24px or ≥19px bold) ≥3:1, non-text UI (icons, borders) ≥3:1 — compute the real ratio, don't guess.

## Structure
- Heading levels used in order (no skipping h2→h4) to preserve document outline for screen reader navigation.
- Page has one `<h1>`, landmarks (`<nav>`, `<main>`) used for region navigation.
