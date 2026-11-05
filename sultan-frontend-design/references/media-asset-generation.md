# Media & Asset Generation Engine

In modern web design, placeholder rectangles, broken image links, or cheap stock photos immediately ruin an interface. A world-class AI design skill provides **exact, production-ready AI image and video generation prompts**, alongside **procedural code assets (CSS/SVG/Canvas)** so the project looks breathtaking immediately.

---

## 1. AI Video Generation Prompts (Runway Gen-3, Sora, Kling, Luma)

When the design requires dynamic background video, hero motion, or ambient atmospheric reels, generate ready-to-paste prompts with camera parameters, lighting, and frame rates:

### Formula
`[Cinematic Subject] + [Environment/Atmosphere] + [Lighting & Color Grading] + [Camera Motion/Lens] + [Pacing/Framerate]`

### Templates by Category
- **Luxury / Architecture / Real Estate**:
  > *"Cinematic slow-motion tracking shot moving through an ultra-minimalist concrete and travertine architectural villa at golden hour, floor-to-ceiling glass reflecting calm water, volumetric warm sunlight, gentle breeze rustling olive trees, 35mm anamorphic lens, shallow depth of field, photorealistic 4k, 60fps, subtle mist."*
- **High-Tech SaaS / Cyber / AI**:
  > *"Seamless ambient loop of dark obsidian geometric data shards floating in zero gravity, glowing cyan and violet bioluminescent fiber-optic pulses illuminating crystalline facets, subtle volumetric fog, macro depth of field, cinematic lighting, octane render aesthetic, 4k 60fps."*
- **Fintech / Institutional**:
  > *"Subtle aerial drone shot gliding over a futuristic financial district at dusk, sleek glass towers glowing with warm interior lights, long-exposure light trails on curved highways below, moody blue and bronze color grade, smooth cinematic pan, 8k resolution, crisp architectural detail."*

---

## 2. AI Image Generation Prompts (Flux Pro, Midjourney v6, Imagen 3)

For hero imagery, editorial photography, and product showcases, deliver high-fidelity prompts tuned to cutting-edge generative models:

### Key Prompt Parameters
- **Style/Medium**: Editorial photography, architectural digest render, macro studio product shot, 3D claymorphic illustration.
- **Lighting**: Rim lighting, soft diffuse studio box, volumetric god rays, chiaroscuro, iridescent reflections.
- **Color Palette**: Specify exact hex or mood (e.g., *"monochrome slate with subtle emerald specular highlights"*).
- **Camera/Optics**: 85mm f/1.4 (for portraits/products), 24mm tilt-shift (for architecture), Hasselblad medium format color science.

### Example Ready Prompts
- **SaaS Feature Mockup / 3D Asset**:
  > *"A floating translucent frosted glass data cube displaying holographic telemetry graphs, glowing amber and slate accents, studio lighting with soft rim light, clean matte background, minimal modern 3D icon, rendered in Cinema 4D and Redshift, ultra-high detail, 8k --ar 16:9 --v 6.1"*
- **Editorial Lifestyle / Hero**:
  > *"High-fashion editorial portrait of a creative director in an airy brutalist loft studio, natural side-window illumination, muted Scandinavian interior, minimalist aesthetic, authentic skin texture, neutral earthy tones, shot on 35mm Kodak Portra 400 --ar 3:2"*

---

## 3. Procedural In-Code Assets (Zero Dependency, Instant Beauty)

Never rely solely on external URLs that might fail to load. Always provide stunning procedural code assets:

### A. Subtle Film Grain / Noise Overlay (SVG Filter)
Adds tactile, analog depth to dark or light themes:
```html
<svg class="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.035]">
  <filter id="noiseFilter">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
  </filter>
  <rect width="100%" height="100%" filter="url(#noiseFilter)" />
</svg>
```

### B. High-End Ambient Mesh Gradient (CSS / OKLCH)
A rich, non-cliché ambient glow using modern color spaces:
```css
.ambient-glow {
  background: 
    radial-gradient(at 0% 0%, oklch(0.25 0.08 260 / 40%) 0px, transparent 50%),
    radial-gradient(at 100% 0%, oklch(0.30 0.12 180 / 30%) 0px, transparent 50%),
    radial-gradient(at 50% 100%, oklch(0.20 0.05 300 / 35%) 0px, transparent 50%);
  filter: blur(80px);
}
```

### C. Glassmorphism 2.0 (Liquid Glass) Surface
```css
.liquid-glass {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 
    0 4px 24px -1px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.15); /* Specular top edge highlight */
}
```

---

## 4. Fallback Image Strategy

When live images are required in code before custom AI generation:
1. Use high-resolution Unsplash images with fixed IDs and semantic descriptors:
   - Architecture: `https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80`
   - Workspace / Tech: `https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80`
   - Abstract Texture: `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=80`
2. Always provide an SVG placeholder fallback on `onError` so broken image icons never appear.
