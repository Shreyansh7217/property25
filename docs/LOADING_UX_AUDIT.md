# BhumiSetu — Loading UX & Resilience Audit

## 1. Before vs. After Architecture

### Before Stabilization
- Only **1** `loading.tsx` file existed across all **126** Next.js App Router pages (`src/app/loading.tsx`).
- Clicking links across Search, Properties, Property Detail, Post Property, Buyer/Owner/Broker Dashboards, Admin, Media Library, or CMS left the interface frozen until server rendering completed.
- Worse, having `src/app/loading.tsx` at the app root wrapped every page (including `/[slug]` and `/dev-mail`) in a root streaming Suspense boundary, causing **HTTP 200 Soft-404 responses** even for nonexistent URLs and Googlebot!
- Several client components (`GlobalNotificationBell`, `NotificationCenterWorkspace`, `LocationAutocomplete`, `PropertyPostingWizard`, `GlobalMediaPicker`) lacked `AbortController` cancellation or swallowed fetch errors without recovery UI.

### After Stabilization
1. **Reusable Layout-Matched Skeleton System** ([src/components/ui/skeleton-patterns.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/skeleton-patterns.tsx)):
   - `PropertyCardSkeleton` (grid & list variants matching exact `aspect-[16/10]` / `310px` dimensions)
   - `PropertySearchSkeleton` (top taxonomy bar + desktop filter sidebar + card grid)
   - `PropertyDetailSkeleton` (gallery + hero header + 2-column specs & advertiser card)
   - `DashboardSkeleton` (banner + 4 KPI cards + chart region + table skeleton)
   - `TableSkeleton` (header + column-matched rows)
   - `MediaLibrarySkeleton` (folder rail + thumbnail grid + detail inspector)
   - `EditorialHubSkeleton` (hero banner + category filters + article cards)
   - `FormWizardSkeleton` (8-step progress header + form surface)
   - All skeletons expose `role="status"`, `aria-live="polite"`, screen-reader labels, and respect `prefers-reduced-motion: reduce`.

2. **14 Targeted Route-Level `loading.tsx` Boundaries** (Zero Soft-404 Side Effects on Dynamic 404 Routes):
   - `src/app/(public)/search/loading.tsx`
   - `src/app/(public)/properties/loading.tsx`
   - `src/app/(public)/post-property/loading.tsx`
   - `src/app/(public)/blog/loading.tsx`
   - `src/app/(public)/guides/loading.tsx`
   - `src/app/(public)/help/loading.tsx`
   - `src/app/dashboard/loading.tsx`
   - `src/app/dashboard/buyer/loading.tsx`
   - `src/app/dashboard/owner/loading.tsx`
   - `src/app/dashboard/broker/loading.tsx`
   - `src/app/dashboard/broker/leads/loading.tsx`
   - `src/app/admin/loading.tsx`
   - `src/app/admin/media/loading.tsx`
   - `src/app/admin/cms/loading.tsx`
   - Note: Root `src/app/loading.tsx`, `src/app/(public)/loading.tsx`, and `src/app/(public)/property/[slug]/loading.tsx` are intentionally omitted so Next.js emits true HTTP `404` status codes (preventing SEO soft-404s) and true HTTP `307` redirects for unauthenticated `/dashboard` requests. `PropertyDetailSkeleton` remains exported in `skeleton-patterns.tsx` for client Suspense usage.

3. **4 New Route Error Boundaries**:
   - `src/app/global-error.tsx` (root catastrophic fallback)
   - `src/app/admin/error.tsx` (admin console error recovery)
   - `src/app/dashboard/error.tsx` (user workspace error recovery)
   - `src/app/(public)/property/[slug]/error.tsx` (listing detail error recovery)

4. **Infinite-Loading & Race-Condition Prevention**:
   - `AdvancedSearchWorkspace`: Displays `PropertyCardSkeleton` on empty-state refresh, smooth opacity transition (`aria-busy={loading}`) on filter updates, aborts stale `/api/search/properties` and `/api/search/filters` requests cleanly, and resets loading state in `finally`.
   - `PropertyPostingWizard`: Eliminated `localityId` re-fetch loop, debounced locality search (200ms), added `AbortController` to locality & taxonomy field fetches.
   - `LocationAutocomplete`: Added `AbortController` to `/api/locations/suggest` fetches.
   - `GlobalNotificationBell`: Added `AbortController`, 10s request timeout, unmount guard, skipped redundant mount fetch when SSR provides `initialUnreadCount`, and surfaced inline error alert on failure.
   - `NotificationCenterWorkspace` & `GlobalMediaPicker`: Added `AbortController`, `try/catch`, inline error banners, and working **Retry** buttons.
