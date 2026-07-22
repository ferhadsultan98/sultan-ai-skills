# Motion and Immersive Interaction

Read this reference only when motion, scroll storytelling, canvas, or 3D materially supports the primary user job. Treat motion as an interaction system with measurable budgets, not as a prestige layer.

## Decision gate

Specify the following before choosing a library or effect:

- narrative or interaction purpose;
- input methods and navigation semantics;
- supported devices/browsers and low-power constraints;
- reduced-motion behavior and no-canvas/no-WebGL fallback;
- loading, memory, main-thread, frame-time, and bundle budgets;
- success measure such as comprehension, completion, or interaction latency.

If a static composition or restrained transition satisfies the goal, prefer it. Reuse the repository's established motion stack when it meets the contract; do not introduce Lenis, GSAP, Three.js, or another runtime solely because it is fashionable.

## Choreography contract

- Assign every transition one purpose: orient, preserve continuity, explain causality, confirm state, or direct attention.
- Define trigger, initial/final state, duration/range, interruption behavior, reverse navigation, and input ownership.
- Keep native scrolling and focus order intact unless a documented product requirement justifies a different model.
- Never make timed animation the only way to access information or complete an action.
- Keep DOM, canvas, and scroll timelines synchronized through one explicit clock when multiple renderers must coordinate.

## Media and 3D

- Use masks, morphs, pinned media, shaders, and parallax only when they communicate structure or story.
- Provide semantic DOM content alongside canvas/WebGL; a visual scene is not an accessible document tree.
- Define asset loading, cancellation, error, memory pressure, tab-backgrounding, context-loss, and resume behavior.
- Avoid autoplay audio. Gate consequential or high-bandwidth media behind clear user intent when appropriate.

## Non-negotiable fallbacks

- Respect `prefers-reduced-motion`: remove scroll hijacking, parallax, and non-essential autoplay while preserving content and task flow.
- Provide a no-WebGL/no-canvas path with equivalent information and actions.
- Design a lighter mobile/low-power variant from capability and measured budgets, not viewport width alone.
- Preserve keyboard navigation, focus visibility, zoom/reflow, readable text, and browser back/forward behavior.

## Verification loop

1. Test the representative low-end and target devices, not only a development machine.
2. Record frame-time distribution, long tasks, INP, memory, bundle/asset transfer, and layout stability where relevant.
3. Test keyboard, touch, wheel/trackpad, reduced motion, no-WebGL, slow network, asset failure, and interrupted navigation.
4. Compare task completion and comprehension with the simpler baseline. Keep the immersive version only when its value justifies its measured cost and fallback complexity.
