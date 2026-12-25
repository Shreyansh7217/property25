# 06 — Fullscreen Photo Viewer, Zoom/Pan Stage & Complete Photo Grid Architecture

**Phase:** Super Master Prompt 17/50
**Production Files:**
- `src/components/property/media/property-photo-lightbox.tsx`
- `src/components/property/media/gallery-zoom-stage.tsx`
- `src/components/property/media/gallery-states.tsx`
- `src/components/property/detail/property-interaction-context.tsx`

**Visual Proof:**
- [desktop-lightbox-focused.png](./screenshots/final/desktop-lightbox-focused.png)
- [desktop-lightbox-zoomed.png](./screenshots/final/desktop-lightbox-zoomed.png)
- [desktop-lightbox-grid.png](./screenshots/final/desktop-lightbox-grid.png)

---

## 1. Unified Viewer State & Layering

- **Z-Index Discipline:** Uses Property25's official `--z-lightbox: 60` (`z-[var(--z-lightbox,60)]`), ensuring the fullscreen viewer always renders cleanly above the header (`40`), mobile CTA bar (`40`), and drawers/promotional modals (`50`).
- **Two Seamless Modes Inside One Viewer:**
  1. **Focused Viewer (`viewMode === "single"`):** Full-bleed `GalleryZoomStage` (`object-contain` preserving 100% of portrait, landscape, and panoramic proportions), edge-mounted `44–48px` Prev/Next buttons (hidden on single-image galleries), bottom caption strip, and auto-centering thumbnail filmstrip (`scrollIntoView({ inline: "center" })` respecting `prefers-reduced-motion`, Burgundy Prime `#6B0F29` + white active border + `aria-current="true"`).
  2. **Complete Photo Grid (`viewMode === "grid"`):** Responsive 1→2→3-column `16:10` gallery grid with room-category filter tabs (strictly from real `mediaCategory` metadata), `N / Total` overlays, and one-click jump directly into Focused Viewer at that exact index.
- **Synchronized Save & Share (`PropertyInteractionProvider`):** Both `PropertyDetailHero` and `PropertyPhotoLightbox` share one React context for Wishlist Save (`POST`/`DELETE /api/account/saved-properties` with 401 redirect preservation) and Canonical Share (stripping `?preview=true`).
- **Optional Explicit Native Fullscreen:** Shows a `Maximize2`/`Minimize2` desktop button only when `document.fullscreenEnabled` is supported; automatically exits native fullscreen when the viewer closes.

---

## 2. Zoom, Pan & Error Recovery Mechanics (`GalleryZoomStage`)

- **Zoom Steps:** `100%` (`1x`) → `175%` (`1.75x`) → `250%` (`2.5x`) via toolbar buttons, keyboard (`+`/`=`/`-`/`0`), double-click / double-tap (`1x ↔ 2x`), or two-finger touch pinch.
- **Clamped Panning:** `clampPanOffset()` calculates `maxX = (zoom - 1) * stageW / 2` and `maxY = (zoom - 1) * stageH / 2` so zoomed photos pan smoothly via mouse drag or touch without ever escaping viewport bounds or colliding with controls.
- **Independent Broken-Image Recovery:** Failed image loads render `GalleryImageErrorState` with `Retry Image` (cache-busting retry token), `Next Photo`, and `Close` — a single broken asset never disrupts gallery browsing.
