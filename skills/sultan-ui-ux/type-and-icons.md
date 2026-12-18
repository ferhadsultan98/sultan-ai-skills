# Typography & Icon Selection

Choose type and icon assets from product context, platform conventions, language coverage, performance, and the existing design system. A system font stack is a valid deliberate choice for native feel, localization, speed, and broad glyph coverage. Do not replace it merely to make a design look less generic.

Avoid Unicode symbols or emoji as substitutes for functional UI icons when their rendering, accessible name, or optical alignment is uncontrolled. Prefer labeled native controls or a consistent SVG icon set already used by the product.

## Typeface decision

Use the existing product family when available. For a new system, pick the smallest family/weight set that covers the required scripts and hierarchy:

| Product need | Reasonable starting point | Validate before adoption |
|---|---|---|
| Native/productivity UI | Platform/system stack or Inter | Platform consistency, glyph coverage, metrics across OSes |
| Friendly consumer product | Plus Jakarta Sans or DM Sans | Long-text readability, localization, weight availability |
| Editorial/brand-led display | Instrument Serif for display plus a proven UI sans | Body readability, fallback metrics, loading cost |
| Dense B2B/dashboard | Figtree, Inter, or established product sans | Numeral clarity, compact labels, tabular figures |

These are defaults, not mandatory brand answers. A single family with multiple weights is often more coherent and cheaper than a forced pair. If web fonts are used, self-host or use the project's approved delivery path, load only required subsets/weights, define fallbacks, and control layout shift with compatible metrics where possible.

## Icon decision

Prefer the repository's existing library. For greenfield work, Lucide, Phosphor, Heroicons, and Tabler are reasonable SVG systems; select one whose filled/outline variants and stroke geometry fit the product. Import only used icons when the build supports tree-shaking.

For every functional icon:

- provide an accessible name through visible text or the control label;
- mark redundant decorative SVGs hidden from assistive technology;
- keep optical size/stroke/fill treatment consistent;
- do not rasterize or screenshot vector icons;
- do not rely on icon shape alone when the action is unfamiliar or consequential.

## Self-check

- [ ] Typeface choice is deliberate and tested for required scripts, weights, and fallback behavior.
- [ ] Font loading does not create an avoidable performance or layout-shift regression.
- [ ] Icons come from one coherent system or the existing design system.
- [ ] Every functional icon has an accessible, unambiguous label.
