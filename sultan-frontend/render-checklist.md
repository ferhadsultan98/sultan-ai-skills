# Render & State Checklist

## State placement
- Is state declared as high as necessary but no higher? State placed in a shared/parent scope when only one child needs it forces unrelated siblings to re-render.
- Is server data stored in local component state instead of the repo's existing data-fetching/cache layer? (causes stale data + duplicate fetches)

## Render cost
- New object/array/function literal passed as a prop or dependency on every render (`onClick={() => f()}`, `style={{...}}`) — breaks memoization of children that receive it.
- Expensive computation (sort/filter/map over a large list) run directly in the render body without memoization, on every render regardless of whether its inputs changed.
- Long lists (roughly 100+ items) rendered without virtualization.

## Effects
- Missing or incorrect dependency array causing an effect to run more/less often than intended.
- An effect that could be derived state (computed directly during render) instead of a `useEffect` + extra state variable — the extra state variable adds a render cycle and a bug surface for no benefit.

## Component boundaries
- One component doing data-fetching + business logic + presentation all at once — split into container/presentational or data-hook + component.
- Prop-drilling more than ~2-3 levels for something that changes independently at the leaf — candidate for context or colocated state.

## Mutation
- Direct mutation of state/props instead of creating a new reference (breaks change detection in most frameworks).

## Core Web Vitals (check when building/reviewing anything on the critical render path — hero sections, initial routes, above-the-fold content)
- INP (Interaction to Next Paint) target ≤200ms — this is almost always a JavaScript architecture problem, not a network problem. Look for: long event handlers doing synchronous work, large synchronous state updates, or third-party scripts blocking the main thread on interaction.
- LCP (Largest Contentful Paint) target ≤2.5s — is the largest above-the-fold element (usually a hero image or heading) render-blocked by JS that isn't needed to paint it? Explicit width/height on images/media to avoid layout shift while loading.
- CLS (Cumulative Layout Shift) target ≤0.1 — any element that loads late (image, ad, banner, injected content) without reserved space causes shift; always reserve space (aspect-ratio box or explicit dimensions).
- Bundle: is a heavy dependency imported eagerly when it's only needed behind an interaction (modal, tab, route)? Use dynamic `import()`/code splitting instead of bundling it into the initial chunk.
- Don't guess these numbers — if a build/dev-tools/Lighthouse run is available, run it and report the real measured value rather than asserting "this should be fast."
