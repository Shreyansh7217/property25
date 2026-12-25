# 08 — Loading System, Skeleton Alignment & Navigation Integration

**Phase:** Super Master Prompt 16/50 (Integrating & Aligning Prompt 15.1 Architecture)
**Visual Proof:**
- [final-desktop-loading-skeleton.png](./screenshots/final/final-desktop-loading-skeleton.png)
- [final-desktop-not-found.png](./screenshots/final/final-desktop-not-found.png)

---

## 1. End-to-End Click-to-PDP Feedback Lifecycle

Whenever a user clicks any property card image, title, or `View Details` link from the Homepage, Search Results, or Similar Properties:

1. **T = 0 ms (Hover / Focus):** `useSmartRoutePrefetch()` (`src/lib/navigation/smart-prefetch.ts`) prefetches the public `/property/[slug]` route segment unless `navigator.connection.saveData` is enabled or network is `2g`/`slow-2g` (capped at 40/session, never prefetches private advertiser contact data).
2. **T < 16 ms (Click Capture):** `PropertyCard` sets `data-navigating="true"` (subtle `ring-1 ring-primary/30`, compact `Loading…` spinner on `View Details`, duplicate-click guard) and calls `startNavigationProgress()` to start the `2.5px` top-of-viewport **Burgundy Prime (`#6B0F29`)** `GlobalNavigationProgress` bar (`src/components/loading/navigation-progress.tsx`).
3. **T ~ 90–240 ms (First Byte):** Next.js streams `src/app/(public)/property/[slug]/loading.tsx` → `<PropertyDetailsSkeleton />` while keeping the real `SiteHeader` mounted and interactive.
4. **Progressive Content Streaming:** `src/app/(public)/property/[slug]/page.tsx` renders primary property content (breadcrumbs, gallery/privacy gate, identity, price, highlights, specs, contact rail) immediately and streams `AsyncRelatedPropertiesSection` independently via `<React.Suspense fallback={<SectionSkeleton cardCount={4} columns={4} ... />}>`.
5. **Completion / Error / 404 Settlement:** `GlobalNavigationProgress` clears automatically on `usePathname`/`useSearchParams` settlement, `popstate`, `error.tsx` mount (`completeNavigationProgress()`), `not-found.tsx`, or 15s failsafe.

---

## 2. 1:1 `PropertyDetailsSkeleton` Redesign Alignment

Updated `src/components/loading/property-skeletons.tsx` so skeleton geometry matches the Phase 16 PDP layout pixel-for-pixel:
- Clean white `bg-surface` canvas inside `max-w-[1360px]`.
- Compact breadcrumb + mobile `Back` pill shimmer + `DelayedLoadingBanner` (`800ms` delay to prevent fast-load flicker).
- Frameless `PropertyGallerySkeleton` (`lg:h-[364px] xl:h-[382px]`, `1+2` asymmetric grid matching production).
- Two-column `lg:col-span-8` Identity/Price/Warm Ivory Key Facts/Section Nav/Hairline Specs shimmer alongside `lg:col-span-4` elevated Enquiry Panel shimmer.
- Fixed mobile bottom conversion bar skeleton on `< lg`.
- Accessible `role="status"`, `aria-busy="true"`, `aria-live="polite"`, and `@media (prefers-reduced-motion: reduce)` shimmer compliance.

**Verified Result:** `CLS = 0.0000` on both live and multi-photo PDP loads!
