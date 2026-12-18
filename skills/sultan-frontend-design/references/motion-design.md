# Motion-Led Direction

Motion is a behavioral system, not a finishing layer. Use it when change over time explains hierarchy, causality, spatial relationship, progress, or brand character better than static styling alone.

## Motion brief

For each motion family, define:

| Element/change | Purpose | Trigger | Start/end | Interruption/reversal | Reduced path |
|---|---|---|---|---|---|
| What moves or changes | orient / continuity / causality / confirm / attention | user or system event | meaningful states | what happens mid-flight | equivalent low-motion state |

If purpose is only "looks premium," remove or redesign it.

## Motion grammar

- Choose a small shared set of durations, easing curves, travel distances, and sequencing rules from the existing system. If no tokens exist, propose the smallest set and tune it in the rendered interface.
- Match spatial direction to the information model: deeper navigation should not enter and exit from unrelated directions.
- Direct-manipulation motion tracks the input; state-change motion can ease after release.
- Frequent controls use restrained feedback. Reserve longer sequences for infrequent narrative transitions where waiting does not block action.
- Stagger only when order communicates hierarchy. Large decorative cascades delay comprehension.
- Animate transform and opacity when they express the intended effect, but do not distort semantics merely to chase compositor-friendly properties.

Exact durations, easing curves, springs, component recipes, choreography limits, interruption rules, and motion QA live in `motion-tokens.md`. Gate every animation by frequency of use first.

## Implementation choice

Use the smallest mechanism that fits:

- CSS transitions/keyframes for simple component states;
- Web Animations API or the existing framework primitives for controllable sequences;
- View Transitions when route/state continuity fits browser support and progressive enhancement;
- the project's existing motion library for orchestration, gesture, and layout transitions;
- GSAP or a comparable timeline runtime only for genuinely complex sequencing already justified by the brief.

Do not add a new animation dependency when the existing stack or platform API meets the choreography contract.

## Accessibility and agency

- Respect `prefers-reduced-motion` from the first implementation, not as a final override.
- Remove non-essential parallax, spinning, scaling, multi-axis travel, depth simulation, and autoplay under reduced motion. Preserve meaning with instant changes, fades, highlights, or static progression.
- Give people control over auto-running or long-lived motion. Avoid autoplay audio.
- Never require animation completion before input, and never make timing the only way to perceive information.
- Keep focus attached to the logical element through transitions; do not visually move focus without updating semantics.

## Verification

- Inspect entry, exit, reverse, rapid repeat, mid-animation interruption, back navigation, async completion, and viewport change.
- Test keyboard, touch, pointer, reduced motion, background/foreground tab changes, and slow devices.
- Measure interaction responsiveness, long tasks, layout stability, and frame-time distribution where motion is substantial.
- Confirm the static or reduced version keeps the same content order, actions, and comprehension.
- Remove any animation whose observed value does not justify its cost or distraction.
