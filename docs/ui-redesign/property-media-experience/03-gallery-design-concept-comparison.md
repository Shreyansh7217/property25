# 03 — Gallery Design Concept Comparison & Selected Architecture

**Phase:** Super Master Prompt 17/50

---

## 1. Three Evaluated Gallery Directions

| Dimension | Concept A — Marketplace Mosaic Only | Concept B — Minimalist Filmstrip Slider | Concept C — **Signature Property25 Media Experience (Selected)** |
|---|---|---|---|
| **Desktop Preview** | `1+2` / `1+4` mosaic grid, basic modal | Single large photo + bottom thumbs (hides secondary spaces) | **Adaptive `1` / `1+1` / `1+2` / `1+4` frameless mosaic (`364–382px` height) + crisp white `View all N photos` pill — zero photo duplication** |
| **Fullscreen Viewer** | Boxed centered modal | Fullscreen but lacks overview grid for 20–50 photos | **Full-viewport `100dvh × 100vw` Deep Slate `#131B24` viewer with seamless Focused Viewer ↔ Complete Photo Grid toggle + auto-centering Burgundy-ringed filmstrip** |
| **Zoom & Floor Plans** | Simple 1.5x toggle without pan | No dedicated floor plan mode | **Shared `GalleryZoomStage` (1x / 1.75x / 2.5x + double-click/tap + 2-finger pinch + clamped drag/touch pan) powering BOTH dark Photo Lightbox and light-surface `PropertyFloorPlanViewer`** |
| **Privacy & Missing Media** | Generic gray error box | Unclear guest gating | **Dignified Slate Blue + Warm Ivory Guest Privacy Gate when `requiresPhoneVerification: true`; honest Warm Ivory empty surface when genuinely 0 photos; actionable `Retry Image` + `Next Photo` error recovery per slide** |
| **Bundle & Dependency Cost** | Heavy external carousel + lightbox plugins | Medium | **0 kB new npm dependencies** — built natively on already-installed React 19, Radix Dialog, Lucide, and `next/image` AVIF/WebP |

---

## 2. Selection Decision

**Concept C — Signature Property25 Media Experience** was implemented in production across all property details routes (`src/components/property/media/` + `src/components/property/detail/property-media-showcase.tsx`).
