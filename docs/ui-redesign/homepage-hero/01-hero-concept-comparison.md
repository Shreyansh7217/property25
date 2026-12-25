# Property25 — Phase 07 Hero Concept Comparison & Selection

**Phase:** 07 / 50 — Signature Production Homepage Hero, Architectural Visuals & Property Search  
**Comparison Harness:** [`concepts/index.html`](./concepts/index.html)

---

## 1. Four Genuinely Distinct Compositions Evaluated at 1440px

| Concept | Architectural Composition | Screenshot | Strengths | Limitations | Decision |
|---|---|---|---|---|---|
| **Concept A — Search-First Commercial Marketplace** | Directional left-darkened banner (`360px`) with white left-aligned typography and straddling search omnibox | [`hero-concept-a-1440.png`](./screenshots/hero-concept-a-1440.png) | High search dominance, compact vertical height. | Still relies on darkening photographic architecture to make white text legible; visually closer to generic portals. | Not selected |
| **Concept B — Premium Architectural Panorama** | Full-bleed Indian skyline terrace (`luxury-living-interior.jpg`) with lower-band gradient and docked horizontal search bar | [`hero-concept-b-1440.png`](./screenshots/hero-concept-b-1440.png) | High visual immersion and daylight focal skyline. | Lower Property25 brand distinctiveness without the logo; less room for structured refinement controls above the fold. | Not selected |
| **Concept C — Editorial Marketplace Split** | Warm Ivory Creme (`#F8F4EA`) 2-column editorial split with dual photo collage (`marketplace-hero.jpg` + `luxury-living-interior.jpg`) and full-width search below | [`hero-concept-c-1440.png`](./screenshots/hero-concept-c-1440.png) | Warm, distinctive typography-first presentation with un-darkened photography. | Pushes search lower and requires 2 competing LCP hero images. | Not selected |
| **Concept D — Property25 Signature Composition** | Warm Ivory Creme editorial stage + single uninterrupted daylight Indian courtyard architectural frame + straddling elevated White Search Omnibox + neutral Explore discovery shortcuts transitioning cleanly into Featured Properties | [`hero-concept-d-1440.png`](./screenshots/hero-concept-d-1440.png) → Production [`final-desktop-first-viewport-1440.png`](./screenshots/final-desktop-first-viewport-1440.png) | **Unmistakably Property25 even without the logo**; `13.41:1` Deep Slate contrast on Ivory Creme; **100% un-darkened sunlit Indian architecture**; single LCP image (`44.7 KB` AVIF); Search CTA + Featured Properties start visible inside `1440×900`. | Required production refinement (eliminating the negative-margin overlap on the coverage pill and removing the redundant inset box). | **Selected & Implemented** |
