# Accessibility Checklist — WCAG 2.2 AA

## Contents

- Non-text content, structure, sensory cues, contrast, resize, and reflow
- Keyboard operation, traps, focus order, visibility, and obscuration
- Name/role/value, status messages, touch targets, and mobile screen readers
- Evidence-based priority ordering

Walk every category against the component/screen in scope. "Looks fine" is not a check — each item requires a specific verification action.

---

## 1. Non-text Content (SC 1.1.1)

- Every `<img>` has an `alt` attribute.
  - Decorative images: `alt=""` (empty string, not missing).
  - Informative images: `alt` describes the information conveyed, not "image of X."
  - Functional images (icon buttons, linked images): `alt` describes the action ("Close dialog", not "X icon").
- Icon-only buttons/links: have `aria-label` or `aria-labelledby` pointing to visible text.
- Charts/graphs: have a text alternative (title + summary of the key finding, or `<table>` summary).
- Background images conveying information: move to `<img>` with `alt`, or add visually-hidden text.

---

## 2. Info and Relationships (SC 1.3.1)

- Headings: `<h1>–<h6>` used for actual headings, not for visual size. The hierarchy exposes the same relationships as the visual structure. Multiple `<h1>` elements or a skipped level are not automatic WCAG failures; report them only when the resulting programmatic structure is misleading or unusable.
- Lists: `<ul>`/`<ol>`/`<dl>` used for actual lists — not `<div>` with bullet characters.
- Tables: `<th>` used for header cells with `scope="col"/"row"`. Complex tables: `headers` + `id` attributes.
- Form labels: every `<input>`, `<select>`, `<textarea>` has an associated `<label>` (via `for`/`id` or wrapping). `placeholder` alone is NOT a label.
- Required fields: marked with `required`/`aria-required="true"` — not only with an asterisk (visual-only).
- Error messages: programmatically associated with the field (`aria-describedby` pointing to the error element).
- Landmarks: `<nav>`, `<main>`, `<header>`, `<footer>` used for region navigation.

---

## 3. Sensory Characteristics (SC 1.3.3)

- Instructions never rely solely on shape/color/position ("click the green button", "see the section on the left").
- Color is never the only way to convey information (error state, required field, status) — also use an icon, pattern, or text label.

---

## 4. Contrast — Text (SC 1.4.3)

Minimum ratios:
- Normal text (<18pt / <14pt bold): **4.5:1**
- Large text (≥18pt / ≥14pt bold): **3:1**
- Disabled text: exempt. Logo/brand text: exempt.

Verification formula: `contrast = (L1 + 0.05) / (L2 + 0.05)` where L1 is the lighter luminance, L2 the darker.
Relative luminance: `L = 0.2126R + 0.7152G + 0.0722B` (gamma-expanded linear values 0–1).

**Check every theme independently** — a color passing in light theme must also be checked in dark theme against its different background.

---

## 5. Non-text Contrast (SC 1.4.11)

- UI component borders (inputs, checkboxes, radio buttons, focus rings): **3:1** against adjacent colors.
- Informational icons (status icons, warning icons): **3:1** against background.
- State indicators (the checkmark in a checkbox, the fill in a selected radio): **3:1**.

---

## 6. Resize Text (SC 1.4.4)

- Content is readable and functional at 200% browser zoom without horizontal scrolling or content loss.
- Prefer relative units (`em`, `rem`, `%`) where components must respond to user/root font settings. Pixel font sizes still respond to browser zoom, so do not report `px` alone as an automatic failure; verify 200% resize behavior.

---

## 7. Reflow (SC 1.4.10)

- At 320px viewport width (equivalent to 400% zoom on a 1280px screen), content reflows into a single column with no horizontal scrolling.
- Test at 320px — do not assume it works without checking.

---

## 8. Keyboard — Full Operability (SC 2.1.1)

Every interactive element must be:
- **Reachable** by Tab (Shift+Tab to go back).
- **Operable**: Enter for links/buttons, Space for buttons/checkboxes. Composite widgets (tabs, listboxes, date pickers) use arrow keys within the widget (roving tabindex pattern).
- **Escaped**: modal dialogs trap focus inside while open; Escape closes and returns focus to the trigger.
- Verify: unplug the mouse and navigate the whole component with keyboard only.

---

## 9. No Keyboard Trap (SC 2.1.2)

- If focus enters a component, the user can always Tab out (or use documented keys to exit).
- Custom focus traps (modals, drawers): closing must return focus to the element that opened it.

---

## 10. Focus Order (SC 2.4.3)

- Tab order matches the visual/logical reading order.
- Positive `tabindex` values (> 0) break natural focus order — never use unless absolutely necessary.
- Elements removed visually but left interactive in the DOM can remain in tab order. Remove/disable them, use `hidden`/`inert` where appropriate, or manage focus deliberately. Never place `aria-hidden="true"` on a focusable element.

---

## 11. Focus Visible and Not Obscured (SC 2.4.7 / SC 2.4.11)

- Every interactive element shows a visible focus indicator when focused.
- `outline: none` / `outline: 0` without a replacement focus style is a **failure**.
- SC 2.4.11 (AA): when a component receives keyboard focus, author-created content must not entirely hide it. Partial obscuring is covered by SC 2.4.12 (AAA), not the AA minimum.
- Focus-indicator area and 3:1 change-of-contrast requirements belong to SC 2.4.13 Focus Appearance (AAA). They are strong design targets, but do not misreport them as AA.

---

## 12. Name, Role, Value (SC 4.1.2)

Every custom interactive widget must have:
- **Name**: `aria-label`, `aria-labelledby`, or visible text content.
- **Role**: appropriate ARIA role (`role="button"`, `role="dialog"`, `role="listbox"`, etc.) — or preferably, use the native HTML element.
- **Value/State**: `aria-expanded`, `aria-checked`, `aria-selected`, `aria-disabled` kept in sync with visual state via JS.

Prefer native HTML — a `<button>` is keyboard-operable and labeled by default; `<div role="button">` requires adding `tabindex="0"` + keyboard handlers manually.

---

## 13. Status Messages (SC 4.1.3)

- Dynamic updates without focus move (toasts, form success/errors, live counters) use `role="status"` (polite) or `role="alert"` (urgent/error).
- `role="alert"` interrupts screen reader immediately — use only for errors/urgent messages. `role="status"` for informational updates.
- The live region element must be in the DOM before the message is injected — inserting a fresh element with `role="alert"` each time is unreliable in some readers.

---

## 14. Touch Targets (SC 2.5.8 — new in WCAG 2.2, AA)

- Every pointer target is at least **24×24 CSS pixels**, or its undersized bounding box has sufficient spacing so a 24px-diameter circle centered on it does not intersect another target.
- Preferred (Apple HIG / good practice): **44×44 CSS pixels** minimum.
- Criterion exceptions include equivalent target, inline target, user-agent-controlled size, essential presentation, and legally required size. Keyboard access by itself is not an exception to pointer target size.

---

## 15. Mobile Screen Readers (VoiceOver / TalkBack)

- **VoiceOver (iOS)**: swipe right/left navigates by element. Verify reading order and labels make sense in linear sequence. Use VoiceOver rotor to verify heading structure (`H` gesture).
- **TalkBack (Android)**: similar swipe navigation. Linear reading order must be logical.
- Both: custom gestures must have documented keyboard alternatives (`aria-keyshortcuts` if non-standard).
- Images with `alt=""` must be completely skipped by the reader (not announced as "image").

---

## Priority Ordering for Reporting

1. Keyboard trap — users cannot exit — **blocker**
2. Missing focus visibility — keyboard users cannot see where they are
3. Contrast failures: below 3:1 (non-text) or 4.5:1 (normal text)
4. Missing name/role on interactive elements
5. Missing status/alert roles on dynamic updates
6. Touch target size below 24px
7. Reflow failures at 320px
8. Heading structure / landmark issues
