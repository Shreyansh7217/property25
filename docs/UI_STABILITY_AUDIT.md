# UI Stability, Navigation, Search & Error Boundary Audit

## Navigation & Header Consistency

- Audited `src/components/layout/site-header.tsx` and `src/components/navigation/responsive-navigation.tsx`:
  - Confirmed desktop bar (`hidden items-center gap-2 xl:flex`) and compact bar (`flex items-center gap-2 xl:hidden`) mutually isolate the header **Post Property** button using responsive Tailwind utilities when CSS loads.
  - Repaired the mobile `<Sheet>` drawer footer CTA (`src/components/navigation/responsive-navigation.tsx`) from stale `/register?accountType=OWNER` to canonical `/post-property` for consistent navigation across viewports.

## Search Page (`/search?intent=projects`)

- Audited `src/app/(public)/search/page.tsx`, `src/components/search/hero-search.tsx`, `src/components/ui/breadcrumb.tsx`, `src/validations/search.ts`, and `src/modules/projects/service.ts`:
  - Confirmed horizontal `BreadcrumbList`, 6 accessible `HeroSearch` intent tabs (`Buy`, `Rent`, `New Projects`, `Commercial`, `PG / Co-living`, `Plots / Land`), filter controls, sort pills, and honest zero-project `EmptyState` render cleanly without errors.
  - Updated Breadcrumb display in `src/app/(public)/search/page.tsx` from raw uppercase `{intent.toUpperCase()}` (`PROJECTS`) to human-readable `INTENT_BREADCRUMB_LABELS[intent]` (`New Projects`).

## Route Error Recovery & Performance

- Added Tailwind-styled route error boundaries in `src/app/(public)/search/error.tsx` and `src/app/(public)/properties/error.tsx` preserving the surrounding `PublicLayout` header/footer and providing a retry button + homepage link.
- Added React `cache` wrappers (`getCachedPublishedSiteSettings`, `getCachedPublishedNavigation`, `getCachedPublishedCmsPage`, `getCachedCurrentActor`) eliminating duplicate per-request PostgreSQL queries in `PublicLayout`, `HomePage`, and `DashboardLayout`.

## Known Node.js Dev Streaming Warning

- During multi-socket inspection on Node `v20.20.2`, abruptly closing client sockets during Next.js 15 dev streaming logged a non-fatal WebStreams warning (`TypeError: controller[kState].transformAlgorithm is not a function`) on `/` and `/properties`; subsequent clean 20-reload dev tests and all 34 production routes ran cleanly without errors.
