# 05 — Mobile & Tablet Gallery Specification (`320px–1024px` + Landscape)

**Phase:** Super Master Prompt 17/50
**Visual Proof:**
- [mobile-gallery.png](./screenshots/final/mobile-gallery.png)
- [mobile-lightbox-portrait.png](./screenshots/final/mobile-lightbox-portrait.png)
- [mobile-lightbox-grid.png](./screenshots/final/mobile-lightbox-grid.png)
- [mobile-lightbox-landscape.png](./screenshots/final/mobile-lightbox-landscape.png)

---

## 1. Mobile-First Gallery Architecture (`< lg`)

- **No Miniature Desktop Mosaic:** Mobile renders a full-width `aspect-[16/10]` hero photograph (`touch-pan-y`) so vertical scrolling remains natural while horizontal swipes (`deltaX > 40px && |deltaX| > |deltaY|`) advance photographs smoothly without autoplay.
- **Touch Controls:** Crisp top-right `1 / N` counter pill (`tabular-nums`), `44×44px` translucent Prev/Next buttons, and bottom-right white `View All (N)` button.
- **Redundant Chrome Omitted:** Desktop `"N Property Photos"` label is hidden on `< sm` (`hidden sm:flex`) since the photo counter pill communicates total count directly on the image.

---

## 2. Dedicated Full-Viewport Mobile Photo Viewer (`Portrait 390×844` & `Landscape 844×390`)

- **True `100dvh × 100vw` Deep Slate Canvas (`#131B24`)** with `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` padding and `z-[var(--z-lightbox,60)]`.
- **Single-Line Non-Overlapping Mobile Header (`61px` height across every width from `320px` to `1920px`):**
  - Left: `× Close` (`40px` height) + single-line `2 / 3` counter (`whitespace-nowrap shrink-0`).
  - Right: Compact icon buttons for `All Photos` Grid toggle, Zoom `−` / `+` (+ `Reset` when zoomed), Synchronized `Save` (Heart), and `Share`.
  - Verified programmatically: `counterSingleLine: true`, `noOverlapCloseCounter: true`, `overflowX: false`, `landscapeOverflow: false`.
- **Gestures & Scroll Lock:** Double-tap to toggle 2x zoom, two-finger pinch-to-zoom (`1x`–`2.5x`), single-finger drag pan while zoomed, single-finger horizontal swipe at `1x`, Radix Dialog background scroll lock, and automatic scroll + focus restoration on close.
