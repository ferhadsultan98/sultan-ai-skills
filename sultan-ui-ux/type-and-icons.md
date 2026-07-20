# Typography & Icon Selection (read before finalizing any Design Mode spec)

Never leave typography at the system-font default and never use Unicode glyphs (◆ ● ▲ ★ →) as icons. Both read instantly as "unstyled" / "AI-generated placeholder," not as a design decision. Pick real assets from below, name them explicitly in the spec, and load them via CDN `<link>`/`@import` (Google Fonts / Fontshare) or an SVG icon package — never raster icon fonts (bad for accessibility and crispness at arbitrary sizes).

## Font pairing — pick ONE pair, name it in the spec, state the weights used

Match the pair to the product's tone, don't default to the first one.

| Tone | Display / headline | Body / UI | Why |
|---|---|---|---|
| Tech / SaaS / product | Inter (700–800) | Inter (400–500) | Neutral, screen-optimized, huge weight range in one variable file |
| Startup with personality | Plus Jakarta Sans (700–800) | Plus Jakarta Sans (400) or Inter | Wider, more expressive letterforms than Inter, still fully professional |
| Editorial / premium / travel / lifestyle | Instrument Serif (400, display only) | Inter or DM Sans (400) | Serif headline for elegance, sans body for screen legibility — never serif at body size |
| Fintech / B2B / dashboard | Figtree (600–700) | Figtree (400) | Clean geometric, quietly premium, distinct from the overused Inter default |
| Quirky / consumer / youthful | DM Sans (700, use the display optical size) | DM Sans (400) | Low-contrast geometric with just enough character to avoid feeling generic |

Load via Google Fonts (`fonts.googleapis.com`) for the table above, or Fontshare (`api.fontshare.com`) for Satoshi as a further alternative to Inter. Always specify the exact weights loaded — loading all 9 weights of a variable font when only 2 are used is a performance defect, not a design one, but still avoid it.

Never pair two display/headline faces against each other, and never use more than one typeface family beyond an optional monospace for code/labels.

## Icons — pick ONE library for the whole screen, name it in the spec

| Library | Style | Best fit | Delivery |
|---|---|---|---|
| Lucide | Clean outline, 24px grid, 2px stroke | General-purpose, default choice when unsure | `unpkg.com/lucide` UMD build, or inline the specific SVG `<path>` needed — don't pull the whole set for one icon |
| Phosphor | 6 weights (thin→bold, fill, duotone) | When the design needs a consistent weight across many icon contexts (nav vs. hero vs. footer) | `unpkg.com/@phosphor-icons/web` |
| Heroicons | Outline + solid, 292 icons, Tailwind-team polish | Small, highly-polished icon need, especially in Tailwind projects | `unpkg.com/heroicons` |
| Tabler | 5,000+ icons, 24px grid, 2px stroke | Maximum coverage when the other libraries are missing a specific glyph | `unpkg.com/@tabler/icons` |

Rule: inline the actual SVG markup for icons used (copy the `<path>` from the library), don't screenshot/rasterize icons, and keep stroke-width consistent across every icon on the same screen — mixing a 1.5px-stroke icon next to a 2px-stroke icon from a different set reads as sloppy even to non-designers.

## Quick self-check before presenting a Design Mode spec

- [ ] Named a specific font pair from the table (or an equally specific alternative), not "a modern sans-serif"
- [ ] Named a specific icon library, and every icon in the spec is a real SVG path from it, not a Unicode/emoji stand-in
- [ ] No unstyled system-font fallback left as the actual display face
