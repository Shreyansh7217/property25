# 08 — Component Source Registry & Dependency Audit

**Phase:** Super Master Prompt 17/50
**Architectural Decision:** Evaluated specialized gallery libraries (`yet-another-react-lightbox`, `photoswipe`, `embla-carousel`, `swiper`) against Property25's React 19 + Next.js 15.5.29 + Radix UI stack. Selected a **zero-additional-dependency, Radix Dialog & React 19 native Property25 media engine** to avoid React 19 peer conflicts, duplicate dialog/focus-trap layers, and bundle bloat (`0 kB` added to shared client JS).

---

## 1. Audited Candidate Libraries & Reference Sources

| Candidate / Reference | Exact Source URL | License | Evaluation Outcome |
|---|---|---|---|
| **Radix UI Dialog** (Installed) | `https://www.radix-ui.com/` · `https://ui.shadcn.com/docs/components/dialog` | MIT | **Adopted (Already Installed `@radix-ui/react-dialog` `1.1.6`)** — powers focus trapping, Escape handling, portal mounting, scroll locking, and focus restoration in `PropertyPhotoLightbox` and `PropertyFloorPlanViewer`. |
| **shadcn/ui Tabs, Button, Badge, Skeleton** (Installed) | `https://ui.shadcn.com/docs/components/tabs`, `button`, `badge`, `skeleton` | MIT | **Adopted (Existing Production Primitives)** — powers media tabs, floor plan selector tabs, buttons, and `.p25-skeleton` media loading shimmer. |
| **Origin UI & 21st.dev Patterns** | `https://originui.com/` · `https://21st.dev/` | MIT | **Visual & Interaction Reference** — informed compact segmented toolbar controls, non-overlapping counter pills, and subtle focus rings. |
| **Yet Another React Lightbox (YARL)** | `https://yet-another-react-lightbox.com/` | MIT | **Evaluated, Not Installed** — strong React architecture, but Property25's custom Radix Dialog + `GalleryZoomStage` provides tighter Property25 token control, Complete Photo Grid mode, and synchronized Save/Share with zero external package overhead. |
| **PhotoSwipe** | `https://photoswipe.com/` | MIT | **Evaluated, Not Installed** — excellent native touch physics, but vanilla DOM imperative core adds wrapper complexity under React 19 + Next.js App Router. |
| **Embla Carousel / Swiper** | `https://www.embla-carousel.com/` · `https://swiperjs.com/` | MIT | **Evaluated, Not Installed** — inline mobile swiping & auto-centering filmstrip require < 50 lines of native pointer/touch + `scrollIntoView` code without overlapping carousel bundles. |

---

## 2. Production Media Components Created & Refined

| Component / Module | File Path | Purpose |
|---|---|---|
| `shouldUseUnoptimizedImage`, `classifyVideoSource`, `isSafeExternalMediaUrl`, `shouldPreloadAdjacentMedia`, `clampPanOffset` | `src/lib/media/media-utils.ts` | Pure image optimization, CSP-safe media URL validation, Data-Saver preload checks, and pan clamping. |
| `GalleryImageLoadingState`, `GalleryImageErrorState`, `FloorPlanSkeleton`, `VideoPosterLoadingState` | `src/components/property/media/gallery-states.tsx` | Shimmer media loading states & actionable broken-image error recovery (`Retry Image`, `Next Photo`, `Close`). |
| `GalleryZoomStage` | `src/components/property/media/gallery-zoom-stage.tsx` | Shared zoom/pan/swipe/pinch stage (`1x`–`2.5x`, `object-contain`, double-click/tap, clamped pan). |
| `PropertyPhotoLightbox` | `src/components/property/media/property-photo-lightbox.tsx` | Full-viewport Deep Slate photo viewer + Complete Photo Grid + auto-centering filmstrip + native fullscreen toggle. |
| `PropertyFloorPlanViewer` | `src/components/property/media/property-floor-plan-viewer.tsx` | Full-viewport light drafting Floor Plan viewer with zoom/pan/configuration tabs/PDF handling. |
| `PropertyVideoPlayer`, `PropertyVirtualTour` | `src/components/property/media/property-video-and-tour.tsx` | Poster-first video player with error recovery + safe external video/tour launch cards. |
| `PropertyInteractionProvider` | `src/components/property/detail/property-interaction-context.tsx` | Single source of truth synchronizing Wishlist Save & Canonical Share between Hero and Lightbox. |
| `PropertyMediaShowcase` | `src/components/property/detail/property-media-showcase.tsx` | Adaptive desktop mosaic (`1`/`2`/`3`/`4+`/privacy gate/empty) & mobile swipeable gallery orchestrator. |
