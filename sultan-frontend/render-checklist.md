# Render & State Checklist

## State placement
- Is state declared as high as necessary but no higher? State placed in a shared/parent scope when only one child needs it forces unrelated siblings to re-render.
- Is server data stored in local component state instead of the repo's existing data-fetching/cache layer? (causes stale data + duplicate fetches)

## Render cost
- New object/array/function identity matters only when a memoized consumer or effect dependency relies on referential equality. Trace the consumer before recommending `useMemo`/`useCallback`; an inline callback is not automatically a defect.
- Expensive computation (sort/filter/map over a large list) run during render is a candidate only after measuring its cost and update frequency. Memoization also has overhead.
- Virtualize lists when measured DOM/render cost and interaction requirements justify it; item count alone is not a reliable threshold.

## Effects
- Missing or incorrect dependency array causing an effect to run more/less often than intended.
- An effect that could be derived state (computed directly during render) instead of a `useEffect` + extra state variable — the extra state variable adds a render cycle and a bug surface for no benefit.

## Component boundaries
- Split data/business/presentation responsibilities when they change independently, block testing/reuse, or create an ownership problem. Cohesive small flows may remain together.
- Prop depth alone does not justify context. Use context/shared state only when ownership and independent consumers require it; composition or explicit props may remain clearer.

## Mutation
- Direct mutation of state/props instead of creating a new reference (breaks change detection in most frameworks).

## Core Web Vitals (check when building/reviewing anything on the critical render path — hero sections, initial routes, above-the-fold content)
- INP good threshold is ≤200ms in field CWV assessment. Diagnose main-thread work, rendering, event handling, and delayed feedback; network-dependent interactions can also feel slow even when the formal INP segment is not the only contributor.
- LCP (Largest Contentful Paint) target ≤2.5s — is the largest above-the-fold element (usually a hero image or heading) render-blocked by JS that isn't needed to paint it? Explicit width/height on images/media to avoid layout shift while loading.
- CLS good threshold is ≤0.1 in field CWV assessment. Reserve space for late content where size is predictable; measure actual shift sources rather than assuming every async element shifts.
- Bundle: is a heavy dependency imported eagerly when it's only needed behind an interaction (modal, tab, route)? Use dynamic `import()`/code splitting instead of bundling it into the initial chunk.
- Don't guess these numbers — if a build/dev-tools/Lighthouse run is available, run it and report the real measured value rather than asserting "this should be fast."
