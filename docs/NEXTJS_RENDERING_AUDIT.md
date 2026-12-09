# Next.js Rendering Audit (Super Prompt 18)

## 1. Server vs. Client Component Boundaries
- **Server Components**:
  - `src/app/layout.tsx`, `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx`, `src/app/(public)/search/page.tsx`, `src/app/(public)/properties/page.tsx`, `src/app/(public)/property/[slug]/page.tsx`, `src/app/(public)/blog/[slug]/page.tsx`, `src/app/(public)/guides/[slug]/page.tsx`, `src/app/(public)/help/[slug]/page.tsx`, `src/app/(public)/faq/page.tsx`, `src/components/property/discovery-sections.tsx`, `src/components/property/detail/property-detail-view.tsx`.
- **Client Components (Interactive Leaves Only)**:
  - `HeroSearch`, `LocationAutocomplete`, `AdvancedSearchWorkspace`, `PropertyMediaShowcase`, `PropertyContactModal`, `GlobalNotificationBell`, `WebVitalsReporter`, and Admin studio workspaces.

## 2. Key Rendering Fixes
- Enforced strict client/server import separation (shared constants and schemas live in `src/validations/*` so `"use client"` components never transitively import `next/headers`).
- Replaced sequential `await` chains in `PropertyDetailPage` and `PropertiesSearchPage` with parallel `Promise.all` + `React.cache()` request deduplication.
