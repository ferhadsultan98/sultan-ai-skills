# Design Direction Selection

Choose a direction from product evidence, not personal taste. A direction is a constraint system: it should change hierarchy, typography, spacing, imagery, interaction, and implementation decisions together.

## Direction map

| Direction | Best fit | Signature strengths | Reject when |
|---|---|---|---|
| Apple/iOS native | iPhone/iPad utilities, personal tools, health, media, platform-integrated apps | familiar navigation, content-first hierarchy, tactile precision, adaptive system behavior | the target is not an Apple platform and only superficial "Apple glass" is desired |
| Awwwards/editorial | portfolios, culture, fashion, architecture, campaigns, premium launches | strong art direction, narrative rhythm, typography, unexpected composition | repeat-task speed, dense operations, or constrained content is primary |
| Motion-led | onboarding, storytelling, creative tools, state-rich products | continuity, causality, guided attention, expressive feedback | motion adds waiting, obscures state, or lacks a reduced alternative |
| Immersive 3D | configurators, spatial products, games, exhibitions, scientific/architectural stories | depth, manipulation, presence, memorable spatial narrative | 3D is decorative, unsupported by assets, or unjustified by device/performance constraints |
| Swiss/editorial | publications, institutions, architecture, premium B2B, knowledge products | grid discipline, typographic authority, clarity, deliberate asymmetry | content is too sparse to carry the composition |
| Luxury-minimal | hospitality, property, fashion, beauty, high-consideration products | restraint, photography, material detail, quiet confidence | the product requires dense comparison or frequent expert operation |
| Expressive/maximal | music, entertainment, youth culture, events, creative brands | color, type, illustration, playful layering, memorable personality | trust, calm, or fast repeated use would be damaged by stimulation |
| Data-dense | analytics, finance, operations, developer tools, admin systems | scan speed, comparison, information hierarchy, keyboard efficiency | first-impression storytelling or emotional persuasion is the main job |
| Accessible-calm | healthcare, government, education, essential services, broad audiences | low cognitive load, inclusive defaults, reassuring clarity | never reject for accessibility; use it as a modifier when another direction fits |
| Conversion-commerce | retail, subscriptions, bookings, lead generation | product proof, decision support, trust, focused purchase path | the experience has no meaningful conversion decision |

Directions can combine only when roles are explicit. Example: "Awwwards/editorial primary, accessible-calm modifier" means art-directed composition with restrained motion and unusually clear navigation. "Apple/iOS primary, motion-led modifier" means native patterns with purposeful continuity, not a cinematic website inside an app.

## Selector question and dynamic consultation

When direction is materially open, do not present an empty menu or guess silently. Conduct the structured consultation outlined in `interactive-consultation.md`. Always recommend a default with an industry-specific rationale:

> **Dizayn Konsultasiyası:** Layihənizin məzmununu nəzərə alaraq, müasir sənaye standartlarına uyğun ən optimal həlli tövsiyə edirəm:
> 1. **Platforma:** [Web App | Awwwards Landing | Mobile-First | Desktop Dashboard] — *Tövsiyəm: [Platform] ([Səbəb])*
> 2. **Vizual Sistem:** [Bento Grid & Micro-Interactions | Awwwards Editorial | Liquid Glass (Glassmorphism 2.0) | 3D Parallax & WebGL | Minimalist Swiss | Dark High-Tech | Apple HIG] — *Tövsiyəm: [System] ([Səbəb])*
> 3. **Motion / Animasiya Səviyyəsi:** [Təmiz və Sürətli | Lenis Hamar Skroll + Framer | Tam 3D İnteraktiv Canvas] — *Tövsiyəm: [Motion Level] ([Səbəb])*

Adapt the language dynamically. The recommendation must directly reflect whether the product needs speed, trust, emotional conversion, or technical showcase.

## Selection test

Before committing, answer internally:

- What must the user accomplish, and how often?
- Is the experience native, web, or a platform-inspired web aesthetic?
- Does success depend more on trust, speed, comprehension, conversion, or memorability?
- What real content and assets can carry the direction?
- Which devices, input methods, accessibility preferences, and performance constraints matter?
- What is one signature idea that only this product should own?
- Which tempting effect would contradict the product and must be excluded?

If the direction cannot answer those questions, it is a mood word, not an art direction.

## Current-reference research

Browse current references only when the user asks for current trends, competitors, award-level benchmarking, or the latest platform language. Use `sultan-research` to inspect primary guidelines and several current examples. Extract principles such as hierarchy, rhythm, interaction grammar, and asset treatment; never clone a composition, copy, proprietary asset, or signature interaction.
