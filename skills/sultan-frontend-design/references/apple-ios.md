# Apple and iOS Direction

Use this guide for native iPhone/iPad interfaces or explicitly iOS-inspired web work. First identify which one the user means; the implementation and platform promises differ.

## Native iOS contract

- Prefer SwiftUI or the existing native stack and standard controls unless a custom component creates clear product value.
- Organize around content and familiar platform navigation: tab bars for peer destinations, navigation stacks for hierarchy, sheets for focused modal work, and search where people expect it.
- Use system semantic colors, materials, typography styles, safe areas, and adaptive layout APIs. Let the platform manage appearance changes instead of hardcoding a screenshot of one device.
- Treat iPhone and iPad as related but intentional layouts. iPad may need columns, sidebars, resizable windows, pointer/keyboard support, and multitasking behavior rather than a stretched phone view.
- Support Dynamic Type, VoiceOver labels/order, Increased Contrast, Differentiate Without Color, Reduce Motion, dark appearance, localization, RTL, and large content sizes.
- Aim for a 44x44pt hit region for interactive controls and preserve adequate separation. A smaller visible symbol can sit inside the full hit region.
- Custom controls need default, pressed, focused/hovered where relevant, disabled, loading, selected, and error states that feel coherent with the platform.

## Current material language

Apple's current system emphasizes hierarchy, harmony with hardware/software geometry, consistency, and a distinct control layer above content. Use native material and toolbar behavior where available. Do not reproduce the appearance by stacking translucent cards, blur, glow, and thick highlights on every surface.

- Content is visually primary; controls form a coherent functional layer.
- Translucency communicates depth or control grouping, not decoration.
- Concentric geometry and consistent corner relationships matter more than maximizing roundness.
- Motion responds to direct manipulation but becomes more subdued for indirect inputs and Reduce Motion.
- Use the current SDK's system components before custom simulations; platform behavior changes over time.

## iOS-inspired web contract

Borrow principles, not false platform claims:

- content-first hierarchy, quiet chrome, precise spacing, restrained depth, direct manipulation, clear navigation, and high-quality typography;
- CSS/system materials that remain readable without backdrop filtering;
- project-approved icons instead of assuming Apple-only assets are licensed or appropriate;
- web-native semantics, URLs, keyboard behavior, focus, browser navigation, and WCAG requirements;
- responsive layouts for browsers rather than pretending every viewport is an iPhone frame.

Never label a website "native iOS" merely because it uses blur, pills, or an iPhone mockup.

## Layout and content

- Put the primary content and next action within the first clear hierarchy, without ornamental preambles.
- Keep labels concise and familiar. Prefer verbs that describe the result of an action.
- Align controls with the content they modify and use progressive disclosure for secondary complexity.
- Respect safe areas, keyboard appearance, rotation, split view, long localized labels, and empty/error/loading states.
- Use SF-like typography only when legally and technically appropriate to the platform; otherwise choose a metrically stable system or project font that preserves the hierarchy.

## Motion

Use system transitions where possible. Custom motion must be brief, precise, reversible, and consistent with the direction of navigation or manipulation. Do not make people wait for frequently repeated animation. Under Reduce Motion, replace spatial travel, scale, parallax, blur travel, and depth simulation with an immediate state change or restrained fade/highlight that preserves meaning.

## Verification

- Preview representative small and large iPhones plus iPad/resizable layouts.
- Test Dynamic Type through large accessibility sizes, dark mode, Increased Contrast, RTL, keyboard, VoiceOver order, Reduce Motion, and interruption during async work.
- Confirm every tap target's hit region, not merely the visible icon size.
- Verify native platform behavior on a simulator/device when available; a browser mockup cannot prove iOS fidelity.
