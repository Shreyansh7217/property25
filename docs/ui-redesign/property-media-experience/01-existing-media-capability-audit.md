# 01 — Existing Property Media Capability Audit

**Phase:** Super Master Prompt 17/50 — Property Image Gallery, Fullscreen Viewer, Floor Plans & Video/Tour Experience
**Audit Date:** December 15, 2026

---

## 1. Media Data Contract & Storage Capabilities Audited

Inspected `src/types/property-detail.ts`, `src/lib/property/detail-helpers.ts`, `src/modules/properties/detail-service.ts`, `src/modules/property-access/service.ts`, and `next.config.ts`.

| Media Capability | Actual Data Field (`PropertyDetailDto`) | Supported Format & Storage | Access & Privacy Behavior | Current Live DB Inventory Status |
|---|---|---|---|---|
| **Primary & Multiple Property Photos** | `categorizedMedia.photos[]` (`mediaType: IMAGE \| SITE_PLAN`) | `url`, `altText`, `caption`, `mediaCategory`, `isPrimary`, `sortOrder`, `width`, `height` | Protected via `restrictPropertyDetail()`: returns `requiresPhoneVerification: true` + empty arrays to unauthorized guests; rewrites authorized URLs to `/api/property-media/[id]`. | 5 active DB listings each store 1 photo (privacy-gated to guests); Demo preview routes carry 2–3 categorized photos; unit tests validate 1–50 photos. |
| **Photo Categories** | `categorizedMedia.photoCategories[]` | Derived strictly from real `photo.mediaCategory` values | Omitted automatically when `<= 1` category exists (zero guessed room names). | Active on categorized multi-photo records. |
| **Floor Plans** | `categorizedMedia.floorPlans[]` (`mediaType: FLOOR_PLAN`) | Image URLs & `.pdf` links with `floorPlanTitle`, `floorPlanAreaSqft` | Protected under same `restrictPropertyDetail()` rule; hidden completely when `length === 0`. | 0 on current 5 live DB rows; fully implemented & verified via `PropertyFloorPlanViewer` + `ui03`/`phase17` suites. |
| **Property Videos** | `categorizedMedia.videos[]` (`mediaType: VIDEO`) | Direct video files (`.mp4`/`.webm`/CDN/API) or validated `https://` YouTube/Vimeo links | Protected under `restrictPropertyDetail()`; CSP `media-src` permits `'self'`, `blob:`, Cloudinary, S3, CloudFront; strict CSP `frame-src` prohibits arbitrary iframes. | 0 on current 5 live DB rows; implemented & verified via `PropertyVideoPlayer` + `phase17` tests. |
| **Virtual Tours / 360°** | `categorizedMedia.virtualTours[]` (`mediaType: VIRTUAL_TOUR`) | Authorized `https://` walkthrough URLs (e.g. Matterport) | Protocol-validated (`https:` or relative `/`); omitted when empty. | 0 on current 5 live DB rows; implemented & verified via `PropertyVirtualTour` + `phase17` tests. |
| **Project Brochures** | `categorizedMedia.brochures[]` (`mediaType: BROCHURE`) | Authorized PDF/document download links rendered in `PropertyPriceAreaBreakdown` | Preserved intact; omitted when empty. | 0 on current 5 live DB rows; preserved in production code. |
| **Next.js Image Optimization** | `next.config.ts` (`images.formats: ["image/avif", "image/webp"]`) | `localPatterns` (`/images/**`, `/branding/**`, `/api/media/file/**`, `/api/property-assets/**`) & `remotePatterns` (`images.unsplash.com`, `res.cloudinary.com`, `*.amazonaws.com`, `*.cloudfront.net`) | `shouldUseUnoptimizedImage()` enables AVIF/WebP `srcset` for public/CDN assets while keeping session-authenticated `/api/property-media/*` routes `unoptimized` so browser auth cookies pass safely. | Verified `3/3` (`100%`) gallery images served via `/_next/image` on public assets. |

---

## 2. Baseline Gallery & Lightbox Weaknesses Identified Before Phase 17

Verified via `./screenshots/baseline/`:
- [original-desktop-lightbox.png](./screenshots/baseline/original-desktop-lightbox.png) & [original-mobile-lightbox.png](./screenshots/baseline/original-mobile-lightbox.png):
  1. **Broken Mobile Lightbox Top Bar:** `1 / 3` and `Living Room` wrapped onto 2 lines and the caption collided directly over the `×` Close icon; right navigation arrow clipped outside the mobile photo frame.
  2. **Cramped Boxed Desktop Lightbox:** Used a centered `max-w-5xl` modal box over translucent page background instead of a full-viewport Deep Slate photography stage; lacked Complete Photo Grid mode, drag/pinch pan while zoomed, multi-step zoom, synchronized Save/Share, adjacent preloading, and broken-image retry recovery.
  3. **Basic Static Floor Plan Dialog:** Had zero zoom, zero pan, and zero prev/next configuration navigation.
  4. **Forced `unoptimized` Everywhere:** Bypassed Next.js AVIF/WebP `srcset` even for local `/images/**` and approved CDN assets.
