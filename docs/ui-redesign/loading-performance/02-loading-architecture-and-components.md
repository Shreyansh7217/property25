# Property25 — Global Loading System, Server Optimizations & Component Architecture

**Phase:** Global Loading System, Instant Navigation Feedback & Performance Optimization
**Design System Compliance:** Approved Property25 Palette (`#6B0F29` Burgundy Prime, `#2F4A64` Slate Blue, `#D5D9DD` Soft Gray, `#F8F4EA` Ivory Creme, `#1E2936` Deep Slate)

---

## 1. Two-Layer Instant Feedback Architecture

To eliminate perceived dead clicks across both fast broadband and throttled mobile networks (even under Next.js `force-dynamic` layouts), Property25 now uses a coordinated **two-layer loading architecture**:

1. **Layer 1 — Immediate Client Feedback (< 16ms on click):**
   - `GlobalNavigationProgress` starts a smooth `2.5px` Burgundy Prime (`#6B0F29`) progress bar at the very top of the viewport immediately on internal anchor click capture or programmatic `startNavigationProgress()`.
   - Clicked `PropertyCard` instances enter a calm pending state (`data-navigating="true"`, subtle `ring-1 ring-primary/30 opacity-90`, compact `Loading…` spinner on `View Details`, duplicate-click guard).
   - Homepage `HeroSearch` (`Searching…`) and Search `Apply search` buttons display restrained inline pending spinners and prevent accidental duplicate submissions.
2. **Layer 2 — Streamed Route Skeletons + Progressive Suspense (< 100ms TTFB):**
   - Route-level `loading.tsx` boundaries stream `PropertyDetailsSkeleton` (for `/property/[slug]`) and `SearchResultsLoadingState` (for `/properties` and `/search`) while keeping the real global `SiteHeader` mounted and interactive.
   - `PropertyDetailPage` renders primary property content immediately and streams the below-the-fold `Similar Properties` carousel independently through `<React.Suspense fallback={<SectionSkeleton ... />}>`.
   - If any route load exceeds `850ms`, `DelayedLoadingBanner` surfaces a calm, non-blocking status notice ("Loading property details…").

---

## 2. Production Loading Component Library (`src/components/loading/`)

All reusable loading primitives and skeletons live in `src/components/loading/` and are exported via `src/components/loading/index.ts`. Legacy imports in `src/components/ui/skeleton-patterns.tsx` re-export these canonical implementations (`-203` duplicate lines removed).

| Component | Source File | Purpose & Design Specification |
|---|---|---|
| `GlobalNavigationProgress` | `src/components/loading/navigation-progress.tsx` | Fixed `2.5px` top-of-viewport Burgundy Prime (`#6B0F29`) bar using GPU `scaleX(...)`, zero CLS, no fake percentages, no glow, no full-screen overlay. Listens to internal `<a>` clicks + `startNavigationProgress()` / `completeNavigationProgress()`, clears on `usePathname`/`useSearchParams`, `popstate`, error boundaries, or 15s failsafe. Mounted globally in `src/app/layout.tsx`. |
| `PropertyDetailsSkeleton` | `src/components/loading/property-skeletons.tsx` | High-fidelity PDP layout skeleton matching actual page geometry: breadcrumb row + `DelayedLoadingBanner`, hero title/price/badges/actions card, 5-photo `PropertyGallerySkeleton` mosaic, 4-metric highlights bar, overview/specs/amenities left column, and sticky Contact & Enquiry right sidebar. |
| `PropertyCardSkeleton` | `src/components/loading/property-skeletons.tsx` | Supports `list` (horizontal search card), `grid`, `featured`, and `compact` variants matching production `rounded-xl` dimensions to guarantee `0` CLS. |
| `PropertyListSkeleton` / `PropertyGridSkeleton` | `src/components/loading/property-skeletons.tsx` | Configurable collections for Search Results, Homepage Featured Listings, New Projects, and Similar Properties. |
| `PropertyGallerySkeleton` | `src/components/loading/property-skeletons.tsx` | 12-column responsive architectural photo mosaic skeleton matching `PropertyGallery`. |
| `SearchResultsLoadingState` | `src/components/loading/property-skeletons.tsx` | Matches the warm Ivory Creme (`bg-warm/25`) search results page: `h-10` top search bar, `272px` desktop filter sidebar, results toolbar, and horizontal `PropertyCardSkeleton` list. |
| `SectionSkeleton` | `src/components/loading/property-skeletons.tsx` | Used as the streaming `<Suspense>` fallback for homepage sections and PDP Similar Properties. |
| `SavedPropertiesSkeleton` | `src/components/loading/property-skeletons.tsx` | Matches saved/shortlisted property grids. |
| `LoadingButton` | `src/components/loading/loading-primitives.tsx` | Wraps production `Button` with `loading`, `loadingText`, `aria-busy`, `disabled` duplicate-click lock, and restrained `Loader2` icon. |
| `InlineLoader` | `src/components/loading/loading-primitives.tsx` | Lightweight accessible inline indicator (`role="status"`, `aria-live="polite"`) for local filtering, saving, and pagination transitions. |
| `ImageLoadingPlaceholder` | `src/components/loading/loading-primitives.tsx` | Neutral shimmer container preserving aspect ratio while photography decodes. |
| `DelayedLoadingBanner` | `src/components/loading/loading-primitives.tsx` | Stays hidden for the first `850ms` (zero flicker on fast transitions), then gently notifies users on slow networks. |
| `LoadingErrorState` | `src/components/loading/loading-primitives.tsx` | Brand-aligned recovery card with `Try Again` (`reset`), `Browse Properties` (`/properties`), and `Go to Homepage` (`/`). Calls `completeNavigationProgress()` cleanly in error boundaries. |

---

## 3. Restrained Shimmer & Reduced-Motion Styling

- **File:** `src/styles/globals.css` & `src/components/ui/skeleton.tsx`
- **Base surface:** Neutral Soft Gray-derived tint (`#E6E9ED`) with a calm `1.7s` linear GPU gradient sweep (`@keyframes p25-shimmer`).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` immediately disables shimmer animation and renders a calm static neutral surface.
- **Global adoption:** `src/components/ui/skeleton.tsx` applies `.p25-skeleton` so every existing consumer inherits the refined Property25 shimmer automatically.

---

## 4. Next.js App Router Boundaries & Streaming Integration

| Route / File | Boundary Implemented |
|---|---|
| `src/app/layout.tsx` | Mounts `<React.Suspense fallback={null}><GlobalNavigationProgress /></React.Suspense>` globally across public and dashboard routes. |
| `src/app/(public)/property/[slug]/loading.tsx` | Streams `<PropertyDetailsSkeleton />` while preserving `SiteHeader`. |
| `src/app/(public)/property/[slug]/error.tsx` | Clears `GlobalNavigationProgress` via `completeNavigationProgress()` on mount and renders `<LoadingErrorState />`. |
| `src/app/(public)/properties/loading.tsx` | Streams `<SearchResultsLoadingState />`. |
| `src/app/(public)/search/loading.tsx` | Streams `<SearchResultsLoadingState />`. |
| `src/app/(public)/property/[slug]/page.tsx` | Streams `<AsyncRelatedPropertiesSection />` via `<React.Suspense fallback={<SectionSkeleton ... />}>` into `PropertyDetailView` (`relatedSectionSlot` prop). |

---

## 5. Server Latency & Smart Prefetch Optimizations

1. **Single-Query Prioritized Related Properties (`src/modules/properties/detail-service.ts`):**
   - Collapsed `getRelatedPropertiesForDetail` from **3 sequential DB queries** into **1 single Prisma query** fetching up to `Math.max(limit * 4, 24)` candidate published properties in the same transaction/category, then ranking deterministically in memory:
     - **Tier 0:** Same city + within ±40% price band
     - **Tier 1:** Same city
     - **Tier 2:** National fallback (same category & transaction type)
2. **Non-Blocking `<Suspense>` Streaming for Similar Properties (`src/app/(public)/property/[slug]/page.tsx` & `src/components/property/detail/property-detail-view.tsx`):**
   - Primary PDP content (title, price, photography, specs, overview, amenities, contact panel) renders immediately without waiting for `getRelatedPropertiesForDetail`.
3. **Request Memoization & 60s Server TTL Caches:**
   - `src/app/(public)/property/[slug]/page.tsx`: Wrapped CMS & CRM loaders in `React.cache()` (`loadCachedPropertyDetailCms`, `loadCachedContactAdvertiserCms`, `loadCachedCrmSettings`).
   - `src/modules/crm/settings-service.ts`: Added 60s in-memory TTL cache for `getCrmPlatformSettings`, automatically invalidated inside `updateCrmPlatformSettings` (bypassed in `NODE_ENV === "test"`).
   - `src/modules/taxonomy/service.ts`: Added 60s in-memory TTL cache for raw `propertyTypeDefinition` schema rows in `getPropertyFieldSchema` (bypassed in `NODE_ENV === "test"` and `includeInactive`, with exported `clearPropertyFieldSchemaCache()`).
4. **Data-Saver-Aware Hover/Focus Smart Prefetching (`src/lib/navigation/smart-prefetch.ts`):**
   - `shouldAllowSmartPrefetch()` disables speculative prefetching when `navigator.connection.saveData === true` or `effectiveType` is `2g` / `slow-2g`.
   - `useSmartRoutePrefetch()` uses `AppRouterContext` directly (unit-test safe in JSDOM), deduplicates prefetches per session (cap: 40), and only prefetches public route segments—never private contact details or paid advertiser endpoints.
   - Wired onto `PropertyCard` (`onMouseEnter` / `onFocusCapture`) alongside immediate click feedback (`onClickCapture`) and async wishlist pending spinner.

---

## 6. Accessibility Summary (WCAG 2.2 AA)

- `GlobalNavigationProgress`: `role="progressbar"`, `aria-label="Page loading"`, `aria-busy="true"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `pointer-events-none`.
- Skeleton containers: `role="status"`, `aria-busy="true"`, `aria-live="polite"`, with visually hidden `sr-only` announcements and `aria-hidden="true"` on decorative placeholder blocks.
- Buttons & controls: `LoadingButton`, `PropertyCard` Save button, `HeroSearch` submit, and `Apply search` disable repeat submissions and set `aria-busy="true"` during pending actions.
- Motion sensitivity: Full `@media (prefers-reduced-motion: reduce)` compliance across shimmer and progress bar transitions.
