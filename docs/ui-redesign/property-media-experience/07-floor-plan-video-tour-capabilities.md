# 07 — Interactive Floor Plans, Video Tours, Virtual Tours & Brochures

**Phase:** Super Master Prompt 17/50
**Production Files:**
- `src/components/property/media/property-floor-plan-viewer.tsx`
- `src/components/property/media/property-video-and-tour.tsx`
- `src/components/property/detail/property-specifications-section.tsx` (`PropertyFloorPlansSection`)
- `src/components/property/detail/property-price-area-breakdown.tsx` (Official Brochure section)

---

## 1. Interactive Floor Plan Viewer (`PropertyFloorPlanViewer`)

- **Trigger Points:** Both the Gallery `Floor Plans` media tab AND the `#floor-plans` (`PropertyFloorPlansSection`) open the unified full-viewport **`PropertyFloorPlanViewer`** (`z-[var(--z-lightbox,60)]`).
- **Architectural Legibility:** Renders on a clean light drafting background (`bg-warm/25`) using strict `object-contain` presentation — never cropped with photography cover rules!
- **Supported Capabilities:**
  - Multi-step zoom (`100%` → `175%` → `250%`), drag/touch pan (`clampPanOffset`), `Reset` button, double-click/tap zoom, keyboard `+`/`-`/`0`, `ArrowLeft`/`ArrowRight`, and `Escape` close.
  - Multi-configuration switching tabs (`3 BHK Corner · 1,650 sq.ft.`, `4 BHK Penthouse · 2,450 sq.ft.`, etc.) strictly driven by real uploaded `floorPlans[]` items.
  - Native PDF floor plan handling: displays an honest PDF card with authorized `Open Original` / `Open PDF Floor Plan` link (`isSafeExternalMediaUrl()` validated).
- **Empty Handling:** Completely omitted from both media tabs and page body when `floorPlans.length === 0` (never generates fictional layouts).

---

## 2. Property Video Experience (`PropertyVideoPlayer`)

- **Zero Autoplay & Zero Eager Downloads:** Direct videos render a poster-first facade (`Click to Load Video`) using the listing's primary photo as poster; only initializes `<video controls playsInline preload="metadata">` when the customer explicitly clicks Play.
- **Error Recovery:** Playback failures surface `video-playback-error` with an actionable **`Retry Video`** button.
- **External Video Validation (`classifyVideoSource`):** Strictly validates protocol (`https:` or relative `/`), recognizes YouTube (`youtube.com`, `youtu.be`) and Vimeo (`vimeo.com`), blocks `javascript:` / untrusted schemes, and opens external video providers via safe new-tab links respecting Property25's strict CSP `frame-src` policy (zero arbitrary HTML embeds).
- **Empty Handling:** `Videos` tab omitted completely when `videos.length === 0`.

---

## 3. Virtual Tours (`PropertyVirtualTour`) & Brochures

- **Virtual Tours:** Validates authorized `https:` / relative URLs via `isSafeExternalMediaUrl()`; presents a dignified launch card (`Launch 360° Tour`) and omits the tab completely when `virtualTours.length === 0` (zero fake 360° interiors).
- **Brochures:** Existing authorized brochure download bar in `PropertyPriceAreaBreakdown` preserved intact (`config.labels.brochureCtaLabel`); omitted when absent.

---

## 4. Unsupported Features Explicitly Omitted (Honest Disclosure)

- Live DB active listings (5 sampled records) currently have 0 uploaded floor plans, videos, virtual tours, and brochures; all 4 capabilities are fully implemented, unit-tested in `tests/phase17-media-experience.test.tsx`, and automatically activate whenever advertisers upload authorized media records.
- No arbitrary 3rd-party iframe video players or unapproved paid 3D tour SaaS integrations were introduced.
