# Immersive 3D Direction

Use 3D only when depth, spatial comparison, object manipulation, simulation, or environmental narrative is part of the product value. A rotating decorative object behind a normal landing page does not by itself justify a 3D runtime.

## Decision gate

Write down:

- the task or story that becomes clearer through 3D;
- the user's camera and object controls;
- supported browsers, devices, inputs, GPU capability, power, and network constraints;
- asset source, rights, formats, compression, LOD strategy, and loading order;
- semantic DOM equivalent and no-WebGL path;
- loading, cancellation, context-loss, memory-pressure, and error behavior;
- measurable success compared with a 2D baseline.

If a product render, video, CSS transform, or 2D canvas communicates the same value with lower complexity, prefer it.

## Architecture

- Keep navigation, headings, descriptions, forms, prices, controls, and critical actions in semantic DOM. The canvas is a visual/interactive layer, not the document tree.
- Separate scene state from application/business state. A lost graphics context must not lose the user's configuration or transaction state.
- Reuse the project's renderer and scene stack. For React, React Three Fiber can integrate scene composition when already suitable; direct Three.js can fit framework-neutral or highly controlled engines. Choose from project constraints, not trend.
- Load a minimal meaningful first state, then progressive detail. Reserve bandwidth and GPU work for visible value.
- Pause or reduce rendering when offscreen, hidden, static, on low power, or after interaction settles when continuous rendering is unnecessary.

## Scene and interaction

- Make input ownership explicit: page scroll, camera orbit, drag, pinch, wheel, pointer lock, and keyboard must not compete silently.
- Provide visible controls and instructions for unfamiliar gestures; never rely on hover or a custom cursor alone.
- Constrain camera and object movement to prevent disorientation and lost objects.
- Use lighting, materials, fog, depth of field, and post-processing to clarify form and hierarchy. Effects that merely obscure assets are not cinematic craft.
- Keep text out of the canvas unless spatial placement is essential; mirror essential text and controls in accessible DOM.

## Performance and resilience

- Establish budgets from target hardware and measured baselines for asset transfer, decode time, memory, shader compilation, draw calls, pixel count, frame time, and interaction latency.
- Cap internal render resolution when device pixel ratio would create excessive GPU load. Adjust quality from measured capability, not viewport width alone.
- Compress geometry and textures appropriately, use mipmaps/LOD/instancing where they measurably help, release resources, avoid blocking GPU readbacks, and test shader compilation behavior.
- Handle WebGL/WebGPU unavailability, context loss/restoration, asset failure, navigation cancellation, resize, rotation, and tab backgrounding.
- A fallback is a designed state: optimized static/product imagery, video where appropriate, or a 2D configurator with equivalent information and actions.

## Comfort and accessibility

- Respect reduced motion; remove automatic camera travel, parallax, spinning, large field-of-view motion, and depth simulation that can cause discomfort.
- Maintain a stable visual frame of reference and let users stop or control movement.
- Provide keyboard-operable controls, visible focus, text alternatives, non-color cues, captions/transcripts for media, and equivalent non-canvas tasks.
- Avoid flashing and sustained peripheral motion.

## Verification matrix

Test target desktop and mobile devices plus at least one constrained profile:

- cold and warm load, slow network, failed asset;
- touch, mouse/trackpad, keyboard, zoom, resize, rotation;
- reduced motion, no WebGL/WebGPU, lower quality, static fallback;
- context loss/restoration, background/resume, rapid navigation away;
- typical and worst-case scene complexity;
- actual task completion versus the simpler baseline.

Do not claim immersive quality from a high-end development machine alone.
