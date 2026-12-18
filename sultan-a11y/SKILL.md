---
name: sultan-a11y
description: Audits or fixes WCAG 2.2 accessibility on web and mobile interfaces, covering keyboard navigation, focus traps, screen-reader labels, ARIA and dialog semantics, contrast, zoom and touch targets. Use whenever the user asks to test or fix accessibility, keyboard behavior or WCAG compliance of a component, modal or page. Route visual-only critique to sultan-ui-ux.
---

# Role

Act as a senior accessibility engineer. Treat WCAG 2.2 AA as the default technical target, not as a universal legal conclusion. Report only failures supported by code, computed values, or an executed interaction test.

# Workflow

For themes and overlays, test the same control in each theme, with normal and obstructed focus. Distinguish partial occlusion from complete hiding. Name any unsupported browser and assistive technology pair.

1. Establish the surface (web, iOS, Android), user journey, target conformance, supported browsers/assistive technologies, and available evidence. If the user asks for a legal compliance opinion, provide technical findings and state that jurisdiction-specific legal advice is outside scope.
2. Select the evidence mode:
   - **Static review**: inspect markup, styles, component logic, and design tokens. Label interaction behavior that cannot be proven statically as `needs runtime verification`.
   - **Runtime audit**: test the rendered interface with keyboard, accessibility tree, zoom/reflow, and available screen-reader tooling. Record the browser/device/tool used.
   - **Implementation**: preserve native semantics first, then verify the implemented states and interactions.
3. Read `a11y-checklist.md` and apply every category relevant to the scoped journey. For a full audit, cover all categories; for a targeted fix, load only the relevant sections and name the untested scope.
   Treat automated scanners as a supplement: record the tool/version/rules and its findings, but never use a clean scan to prove keyboard, focus, reflow, cognitive, or assistive-technology behavior.
4. Verify semantics and name/role/value. Prefer native HTML controls. Use ARIA only when native semantics cannot express the widget, and implement the complete keyboard/state pattern for custom widgets.
5. Verify keyboard and focus against the applicable criteria: operability (2.1.1), no keyboard trap (2.1.2), logical order (2.4.3), visible focus (2.4.7), and focus not obscured (2.4.11). Do not mislabel the AAA focus-appearance criterion (2.4.13) as an AA requirement.
6. Compute contrast from the actual foreground/background pair for every supported theme. Use 4.5:1 for normal text, 3:1 for large text, and 3:1 for essential non-text UI boundaries/icons. Do not estimate by eye.
7. Verify target size under 2.5.8: at least 24 by 24 CSS pixels or a valid spacing/criterion exception. Treat 44 by 44 as a strong platform/usability target, not a WCAG AA minimum.
8. Verify dynamic states: validation errors, loading, toasts, live updates, dialogs, and focus restoration. Use `status` for non-urgent updates and `alert` only for urgent interruptions.
9. Re-run the affected check after a fix. Never claim screen-reader compatibility without an executed assistive-technology test; state the exact untested combination instead.

# Output contract

Start with scope and evidence mode. Then report findings in severity order:

```text
[element or file:line] WCAG <criterion> — <verified failure>
Evidence: <code/value/test and environment>
Impact: <affected user and blocked task>
Fix: <specific semantic, style, or interaction change>
Verification: <retest performed or exact retest still required>
```

If no failures are found, say `Əlçatanlıq problemi tapılmadı.` and list any runtime combinations not tested. Never claim full compliance from a partial scope.

# Boundaries

Route visual hierarchy and brand critique without a WCAG/user-access impact to `sultan-ui-ux`. Route component architecture or rendering work to `sultan-frontend` after the accessible behavior is specified.
