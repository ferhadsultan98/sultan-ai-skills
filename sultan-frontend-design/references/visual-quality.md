# Visual Verification Loop

Do not declare a build finished immediately after writing code. If browser/screenshot tooling is available in the current environment, use it — a UI's quality is only truly knowable by looking at the rendered result, not by reading the JSX/markup that produced it.

## Contents

- [The loop](#the-loop)
- [What to actually check on screen](#what-to-actually-check-on-screen)
- [Breakpoints to check](#breakpoints-to-check)
- [When tooling is unavailable](#when-tooling-is-unavailable)

## The loop

1. Run the application (dev server or equivalent for the project's stack).
2. Open the interface in a real browser/preview surface.
3. Look at the rendered result — not the code — at each relevant breakpoint.
4. Take a screenshot where the tooling supports it, for your own comparison across iterations.
5. Critically evaluate against the checks below and `evaluation-checklist.md`.
6. Identify at least one real weakness (there is almost always one on a first pass).
7. Fix it in code.
8. Re-render and re-check that specific weakness, plus a quick scan for anything the fix disturbed.

Do at least one full pass of this loop whenever visual tooling is available. Skipping straight from "wrote the code" to "done" is the most common way a technically-correct build ships with an avoidable visual defect (misalignment, an overflow, a broken responsive collapse) that would have been obvious on sight.

## What to actually check on screen

- **First impression, 3-second test**: does this look like a specific, professionally designed product, or could it be any AI output? Compare against the visual direction decided in `prompt-expansion.md` — does the rendered result actually match the stated direction?
- **Direction fidelity**: is the selected mode visible in hierarchy, typography, composition, interaction, and responsive behavior, or only in a superficial effect? For Apple/iOS, inspect platform/adaptive behavior; for Awwwards/editorial, inspect originality plus navigation; for motion, inspect interrupted and reduced states; for 3D, inspect loading and fallback paths.
- **Hierarchy**: is the single most important element on each screen immediately, unambiguously the most visually dominant one? Squint-test — blur your attention and see what draws the eye first.
- **Noise**: is anything competing for attention that shouldn't be — too many colors, too many weights, too many bordered/shadowed elements at once?
- **Spacing consistency**: do card paddings, section gaps, and element spacing look uniform, or does something look eyeballed/off-grid? Zoom in on a few components and compare paddings directly.
- **Alignment**: do elements sharing a row/column actually line up, including icon-to-text baseline alignment? This is frequently wrong in code even when the intent was correct.
- **Typography strength**: does the hierarchy read clearly at a glance? Is any heading-to-body size gap too subtle to register as a real level change?
- **Component consistency**: do all buttons of the same variant look identical everywhere they appear? Same for cards, inputs, badges.
- **Does it feel finished**: are there any placeholder-looking gaps, broken image icons, misaligned last-row items in a grid, or obviously-unstyled default browser elements left over?
- **Mobile usability**: is anything cut off, overlapping, or requiring horizontal page scroll? Are touch targets obviously tappable at actual mobile size, not just technically ≥44px in code?

## Breakpoints to check

At minimum for web: a realistic desktop width (~1280–1440px), a real mobile width (~375–414px), and — for anything with a meaningful in-between layout change — a tablet width (~768px). Check both the typical content state and, where feasible, an edge case (a long name, empty data, error, or large number). For native iOS/iPadOS, use representative simulator/device sizes and accessibility text settings rather than claiming browser widths prove native behavior.

## When tooling is unavailable

If no browser/screenshot tool is available in the current environment, do not claim a visual check happened. State plainly in the final summary that the build was not visually verified and that the user should check the rendered result themselves — this is required by the output contract in `SKILL.md`. A confident claim of visual polish without having looked at the render is a bigger failure than an honest disclosure of the gap.
