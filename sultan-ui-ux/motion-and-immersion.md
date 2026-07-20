# Motion & Immersive Scroll (read when the design calls for scroll storytelling, smooth transitions, or 3D/WebGL)

Award-tier sites in this category are not "more animation" — they are motion with a director: every transition carries meaning or paces a story, nothing moves just to prove it can. The whole discipline is "beauty at 60fps" — a stutter breaks the illusion faster than plain HTML would have.

## The standard stack (name this explicitly in the spec, don't invent a custom scroll engine)

- **Lenis** (`darkroomengineering/lenis`, ~3kB gzipped) — smooth/inertial scroll. It keeps WebGL and the DOM in sync frame-for-frame, which is why it's the base layer under nearly every award-winning immersive site.
- **GSAP + ScrollTrigger** — drives what happens AT each scroll position (pin a section, scrub a timeline, reveal on enter). Lenis handles the *feel* of scrolling, ScrollTrigger handles the *choreography*. Sync them: feed Lenis's `raf` into GSAP's ticker so both stay on the same frame clock.
- **Three.js / WebGL layer** (only if the design calls for 3D) — used for atmosphere and framing, not spectacle. The bar in 2026 is restraint: a 3D element that supports the story (subtle floating object, depth-of-field background) reads as premium; a 3D element that exists to show off reads as dated.

## Image/media transitions

- Animated masks that progressively reveal an image/illustration/text as it scrolls into view read as premium; a flat fade-in does not.
- Shape morphing between states (image A becomes image B, not a hard cut) is a current signature move — implement via GSAP timeline or a WebGL shader crossfade, not a CSS `transition` cross-fade (too flat for this register).
- Video/canvas/WebGL inside a scroll-pinned section is common — but every such section MUST have a static-image fallback for reduced-motion and low-power devices (see below).

## Non-negotiable technical constraints (skipping these turns "immersive" into "broken")

- **Respect `prefers-reduced-motion`.** Full stop — disable scroll-hijacking, parallax, and auto-playing motion for users who request it. This is both an accessibility requirement and standard practice on every real award-winning implementation.
- **Scroll-jank is a Core Web Vital problem.** Janky scroll directly hurts INP (Interaction to Next Paint). Test the actual frame rate, don't assume smoothness from reading the code.
- **Mobile gets a lighter version, not the same scene.** Lower shape/particle counts, disable expensive post-processing, consider swapping WebGL for a static hero image entirely below a viewport-width threshold — immersive desktop sites that port 1:1 to mobile usually fail there.
- **Always ship a no-WebGL fallback** (see `type-and-icons.md` sibling principle in the main SKILL — same rule applies to motion: a design that only works when everything loads perfectly is unfinished).

## When NOT to reach for this stack

If the primary goal (stated in Design Mode step 1) is a fast, high-conversion marketing/checkout page, immersive scroll is often the wrong tool — 2026 data also shows a countertrend toward faster, lighter pages with restrained micro-interactions over auto-play video and heavy animation for pure conversion contexts. Reserve the full Lenis+GSAP+WebGL treatment for brand/portfolio/flagship-story screens where the experience itself is part of the product; don't apply it by default just because it's available.
