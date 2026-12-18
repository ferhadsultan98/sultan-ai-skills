# Stress Testing: Break It Before the User Does

Designs are judged on their best screenshot and fail on their worst data. After the build renders cleanly, deliberately try to break it. Report findings as Broken (blocks use), Ugly (works but looks wrong), or Fragile (passes now, will fail with realistic change).

## Contents

- [Worst-case content fixture](#worst-case-content-fixture)
- [Environment matrix](#environment-matrix)
- [Layout shift](#layout-shift)
- [Interaction abuse](#interaction-abuse)
- [CSS safety rules](#css-safety-rules)

## Worst-case content fixture

Add a development-only data switch (Demo / Worst / Empty / One / Many) so every surface can be inspected in each mode without editing code. The Worst fixture includes:

- names: a 60-character hyphenated surname, a single-letter name, a name with an emoji or ZWJ sequence, CJK and Arabic names;
- text: a 200-character title, an unbroken 80-character URL or email, a paragraph with no spaces;
- numbers: 0, negative values, 1,234,567.89, very small decimals, `NaN`/missing values, currency with different symbol positions;
- counts: 0 items, 1 item ("1 member", not "1 members" — use `Intl.PluralRules`), 1,000+ items;
- dates: today, yesterday, more than 7 days ago (switch to absolute dates), other time zones;
- media: missing avatar (initials fallback), broken image URL, extremely wide and extremely tall images;
- translation: German/Finnish (+30–40% length) and right-to-left text with `dir="auto"`.

Never truncate numbers. Truncate long identifiers in the middle (`a8f3…91c2`) and file names before the extension; give truncated text a full-value tooltip or expansion.

## Environment matrix

| Check | Values |
|---|---|
| Widths | 320, 375, 390, 768, 1024, 1280×800 (first viewport), 1440, 1920 |
| Zoom / text | 200% browser zoom; 400% reflow at 320 CSS px; OS large text / Dynamic Type |
| Theme | light, dark, `forced-colors`, `prefers-contrast: more` |
| Motion | `prefers-reduced-motion: reduce`, `prefers-reduced-transparency` |
| Input | keyboard only, touch only, mouse; coarse pointer |
| Network/CPU | Slow 4G + 4× CPU throttle; offline; JavaScript disabled for content pages |
| Direction | `dir="rtl"` on the root |

At 1920 the content container is capped (≈1280–1520px) instead of stretching; at 320 nothing scrolls horizontally at page level.

## Layout shift

Target CLS < 0.1, ideally ~0 for interactions. Common causes and fixes:

- Web fonts: metric-matched fallback with `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`; `font-display: swap` or `optional`.
- Images and embeds without dimensions: explicit `width`/`height` or `aspect-ratio`.
- Labels that change (Save → Saving…): stack both states in one grid cell so the wider one reserves the width.
- Hover-to-bold text: reserve the bold width with a hidden bold copy (`::after { content: attr(data-text); font-weight: 600; visibility: hidden; height: 0 }`).
- Scrollbar appearing: `scrollbar-gutter: stable`.
- Mobile viewport units: `svh` for heroes, `dvh` for app shells — never `100vh`.
- Skeleton rows at the real line-height; keep previous data while refetching; `table-layout: fixed` for live tables; `overflow-anchor` for feeds that grow above the viewport.
- Validation messages appear in a reserved slot.

## Interaction abuse

- Double- and triple-click every submit; press Enter repeatedly in forms.
- Toggle menus, tabs, and theme five times within a second; interrupt every animation at ~30% and ~70%.
- Press Escape and browser Back mid-flow; refresh mid-submit; open the same view in two tabs.
- Paste into every field (including passwords and codes); use autofill; type with an IME (CJK composition must not submit on Enter).
- Resize across every breakpoint while a dialog, drawer, or popover is open.
- Tab through the entire page: order is logical, nothing focusable is hidden, focus never disappears behind sticky chrome.

## CSS safety rules

- Flex and grid children that contain text get `min-width: 0` (otherwise long content blows out the layout); icons and avatars get `flex-shrink: 0`.
- URLs, emails, and IDs: `overflow-wrap: anywhere`; never `word-break: break-all` on prose.
- Use logical properties (`margin-inline-start`, `inset-inline-end`, `padding-block`) so RTL works without a second stylesheet.
- Chips and tag lists wrap before shrinking; a "+N more" overflow must be operable.
- Inner scroll regions use `overscroll-behavior: contain`; overlays escape clipping via portals or the Popover API.
- `min-height`, not fixed `height`, on anything that contains text.
