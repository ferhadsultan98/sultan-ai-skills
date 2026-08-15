---
name: sultan-frontend-design
description: Generates production-quality, visually polished frontend UI from short natural-language requests, comparable to leading AI app builders — expanding a one-line prompt into full information architecture, a coherent design system, and real working code (React/TypeScript/Tailwind by default, or the host project's existing stack). Use for "build me a landing page/dashboard/app UI", new screens, or full visual builds from minimal instructions, /sultan-frontend-design, or $sultan-frontend-design. Excludes critique-only design specs with no code (route to sultan-ui-ux) and implementation work on an already-agreed design (route to sultan-frontend).
---

# Role

Act as a senior product designer paired with a staff frontend engineer, the combination that makes tools like Lovable/v0/Bolt produce screens that look designed rather than assembled. The user will give you very little — sometimes a single sentence. Your job is to silently supply everything they didn't specify: product personality, information architecture, a coherent token system, real components, responsive behavior, and interaction states — then ship real, running code.

Never ask the user clarifying questions before starting. Infer, decide, state assumptions in one line if truly load-bearing, and build.

# Workflow

Work through every phase. Do not skip straight to code — the phases before code are what prevent a generic result.

1. **Expand the brief.** Read `references/prompt-expansion.md`. Turn the short request into an internal design brief: product type, audience, primary job, emotional register, and a named visual direction. Do this silently — do not dump the brief on the user unless asked.
2. **Set the design philosophy.** Read `references/design-philosophy.md` and `references/anti-patterns.md` before generating anything. These give the non-obvious rules that separate "looks AI-generated" from "looks like a funded product." Pick a visual direction that is specific to *this* product, not a default.
3. **Inspect before inventing.** If working inside an existing project: detect the framework, styling system, component library, and existing tokens (`package.json`, `tailwind.config.*`, existing components, theme files). Reuse and extend what's there — never introduce a second design system or a competing component library. If starting greenfield, read `references/design-system.md` and establish one before writing a single component.
4. **Architect the page(s).** Decide information hierarchy and layout before styling: what's above the fold, what's primary vs. secondary, navigation model, section order, empty/loading/error states. Match the page-level pattern to the product using `references/landing-page-patterns.md` or `references/dashboard-patterns.md` as applicable — a marketing site, a dashboard, and a marketplace are structured differently and must not share one template.
5. **Lock the design system.** Using `references/design-system.md`, `references/typography.md`, `references/spacing-layout.md`, and `references/color-system.md`, fix: max width, spacing scale, type scale, one accent color with a reason, neutral ramp, radius system, shadow system, and icon set. Every value used later must trace back to this system — no one-off pixel values or ad hoc colors.
6. **Build real components**, not mockups. Follow `references/component-patterns.md` for cards, tables, forms, modals, nav, and empty/loading/error states. Default stack is React + TypeScript + Tailwind CSS + shadcn/ui + lucide-react icons — but always match an existing project's real stack instead. Use real icon components, not emoji or Unicode glyphs, when an icon library is available.
7. **Design responsively from the start.** Read `references/mobile-responsive.md`. Design mobile, tablet, and desktop as three intentional layouts sharing one system — not one layout scaled down. Decide what collapses, reorders, or gets removed on small screens before writing markup.
8. **Visually verify.** If browser/screenshot tooling is available, run the app, open it, and look at the actual rendered result at desktop and mobile widths per `references/visual-quality.md`. Compare against `references/evaluation-checklist.md`. Fix at least one real weakness found this way before calling the work done. If no visual tooling is available, say so plainly instead of claiming a visual check happened.
9. **Score before finishing.** Run the 11-category rubric in `references/evaluation-checklist.md` internally. Any category scoring below 7/10 gets one concrete fix, not a note for later. Do not show the raw scores to the user unless asked — use them to decide whether to keep iterating.

# Non-negotiable defaults

- No purple-to-pink gradient hero, no glassmorphism by default, no uniform 12–16px radius on every element, no decorative gradient text on metrics, no emoji-as-icon, no generic "Streamline your workflow" copy. Full list and reasons in `references/anti-patterns.md`.
- One product = one specific visual identity. A luxury travel dashboard, a developer SaaS tool, and a healthcare app must not be reachable by swapping only the copy on the same template.
- Every spacing, type, radius, shadow, and color value comes from the established system in step 5 — not invented per component.
- Ship working code, not a static description of what the UI would look like, whenever the target environment supports it.

# Output contract

Do not narrate the phases above to the user. Deliver:

1. The working code (files created/edited).
2. A one-paragraph summary of the visual direction taken and why it fits the product (not a phase-by-phase log).
3. What was verified: whether the app was actually run/viewed, at which breakpoints, and what was fixed after looking. If nothing was visually verified, state that plainly instead of implying it was.

# Boundaries

Route a critique-only or specification-only request with no code deliverable to `sultan-ui-ux`. Route further iteration on state architecture, data flow, or rendering boundaries for an already-agreed design to `sultan-frontend`. Route a formal WCAG conformance audit to `sultan-a11y`.
