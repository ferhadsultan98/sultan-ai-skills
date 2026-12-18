# Modern Tech Stack & Library Engine

Use existing dependencies first. Treat recipes as optional examples. Check framework support and lockfile compatibility before any install.

---

## 1. Package Manager Auto-Detection

Always detect the project's active package manager before running installation commands:
1. `pnpm-lock.yaml` → `pnpm add ...`
2. `yarn.lock` → `yarn add ...`
3. `bun.lockb` / `bun.lock` → `bun add ...`
4. `package-lock.json` or fallback → `npm install ...`

---

## 2. Curated Production-Grade Libraries (2026 SOTA)

### A. Icons & Visual Primitives
- **Primary Choice**: `lucide-react` (Standard for modern clean SaaS, Bento grids, and dashboards).
- **Secondary Choice**: `@tabler/icons-react` (Wide variety for specialized administrative apps).
- **Command**:
  ```bash
  npm install lucide-react
  ```

### B. Motion, Smooth Scroll & Physics
- **Framer Motion**: Standard for component enter/exit, layout transitions, spring physics.
- **Lenis (`lenis`)**: The modern gold standard for smooth scrolling and scrollytelling (replaces clumsy heavy libraries).
- **GSAP (`gsap`)**: For complex timeline scrubbing, SVG morphing, and high-performance canvas triggers.
- **Command**:
  ```bash
  npm install framer-motion lenis
  # For complex timeline-heavy sites:
  npm install gsap
  ```

### C. 3D, WebGL & Canvas Shaders
- **Three.js Core**: `three` and `@types/three`
- **React Three Fiber (R3F)**: `@react-three/fiber`
- **R3F Helper Suite**: `@react-three/drei`
- **Particle / Celebration Effects**: `canvas-confetti` and `@types/canvas-confetti`
- **Command**:
  ```bash
  npm install three @react-three/fiber @react-three/drei
  npm install -D @types/three
  ```

### D. UI Styling & Component Utilities
- **Class Merging**: `clsx` and `tailwind-merge` (Prevents Tailwind class conflicts in reusable components).
- **Variant Authority**: `class-variance-authority` (cva) for type-safe component variants (size, color, intent).
- **Primitive Components**: `@radix-ui/react-slot`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`.
- **Command**:
  ```bash
  npm install clsx tailwind-merge class-variance-authority
  ```

---

## 3. Standard Setup Recipes

### A. The Universal Utility Function (`cn`)
Always verify or create `lib/utils.ts`:
```typescript
import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### B. Lenis Smooth Scroll Provider (React / Next.js)
```tsx
"use client";
import { useEffect } from "react";
import Lenis from "lenis";

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Respect user's reduced motion preference
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
    });

    let frame: number;
    function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    }
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
```

### C. Framer Motion Stagger Animation Container
```tsx
export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

export const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      damping: 24,
      stiffness: 300,
    },
  },
};
```
