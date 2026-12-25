# 12 — Global Loading State & Empty/Error State Audit

**Scope:** Verification of the global route progress architecture (Bonus Phase 15.1), route-level `loading.tsx` skeletons, and Phase 25 empty/error recovery boundaries.

## 1. Global Navigation Progress Indicator

- **Component:** `src/components/loading/navigation-progress.tsx` (`GlobalNavigationProgress`), mounted in `src/app/layout.tsx` inside `<React.Suspense fallback={null}>`.
- **Specifications Verified:**
  - `2.5px` top-of-viewport Burgundy Prime (`#6B0F29`) progress bar (`bg-primary`) using GPU-accelerated `transform: scaleX(...)` — zero CLS and zero blocking overlay.
  - Triggers immediately on internal anchor clicks (`capture: true`), browser back/forward (`popstate`), and programmatic `startNavigationProgress()`.
  - Clears immediately on App Router `pathname`/`searchParams` settle or 15s failsafe timeout.
  - Automated coverage: `tests/global-loading-system.test.tsx` (PASS).

## 2. Public Route Skeleton Inventory

All high-traffic dynamic public routes expose dedicated layout-matched `loading.tsx` skeletons preserving the global header:
- `/search/loading.tsx` & `/properties/loading.tsx`
- `/property/[slug]/loading.tsx` (`PropertyDetailsSkeleton`)
- `/projects/loading.tsx` & `/projects/[slug]/loading.tsx`
- `/developers/loading.tsx` & `/developers/[slug]/loading.tsx`
- `/categories/loading.tsx` & `/categories/[categorySlug]/loading.tsx`
- `/resources/loading.tsx`
- `/post-property/loading.tsx`
- Shared editorial skeleton (`ContentSkeleton` in `src/components/website/editorial-primitives.tsx`) aligned to `max-w-[1280px]` during Phase 25.

## 3. Empty & Error Recovery States Verified

| Surface | Empty / Error State | Recovery Action Verified |
| --- | --- | --- |
| **Help Center Search** | `ContentEmptyState` ("No help articles matched your query") | `Show All Help Articles` reset button restores all 12 articles (`screenshots/interaction-states/help-search-empty.png`) |
| **FAQ Search** | `ContentEmptyState` with category reset | Resets search + topic filter cleanly |
| **Blog & Guides Filters** | `ContentEmptyState` | Resets topic filter + search query |
| **New Projects (`/projects`)** | Honest empty state when zero verified developments are published | Direct links to `Explore Active Properties`, `Explore Cities`, `For Builders & Developers` (`screenshots/desktop/projects.png`) |
| **Global 404 (`/non-existent-route`)** | Branded `.property25-theme` recovery card + 6 marketplace destinations + `SiteFooter` | `Return to Homepage` (`/`) & `Browse Properties` (`/search`) (`screenshots/desktop/not-found-404.png`) |
| **Global Error (`src/app/error.tsx`)** | Branded `.property25-theme` `ErrorState` with error digest reference | `Reload View` (`reset()`), `Return to Homepage`, `Visit Help Center` (zero stack traces exposed) |
