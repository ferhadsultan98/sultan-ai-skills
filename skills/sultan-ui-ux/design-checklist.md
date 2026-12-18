# Design Checklist (walk every category)

## Visual hierarchy
- Font-size ratio between heading levels is at least 1.25x — anything tighter reads as one level
- The primary action is the most visually dominant interactive element on screen (size/color/position)
- Secondary/tertiary actions do not visually compete with the primary action

## Contrast (WCAG AA)
- Normal body text: ≥4.5:1 against its background
- Large text (≥24px, or ≥19px bold): ≥3:1
- Non-text UI elements (icon-only buttons, input borders): ≥3:1 against adjacent background

## Spacing & density
- Body text ≥16px (mobile), comfortable line-height (~1.4-1.6x font size)
- Consistent spacing scale used (e.g. 4/8/16/24/32) — no arbitrary one-off pixel values
- Prefer tap targets ≥44×44px on touch surfaces as a usability/platform target; WCAG 2.2 AA SC 2.5.8 uses 24×24 CSS px or its spacing/exceptions.

## Consistency
- Buttons follow one system: primary/secondary/tertiary visually distinct and used consistently
- All interactive states defined and distinguishable: default, hover, active, focus, disabled, loading
- Icons share stroke weight and style across the screen

## Accessibility beyond contrast
- Every interactive element has a visible focus state for keyboard users
- Color is never the only signal (error states also need icon/text, not just red)
- Form fields have visible labels, not placeholder-only text
