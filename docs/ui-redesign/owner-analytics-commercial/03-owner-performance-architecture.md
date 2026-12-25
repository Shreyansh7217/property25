# 03 — Owner Performance Architecture

**Phase:** Super Master Prompt 39 of 50  
**Routes:** `/dashboard/owner/analytics` (portfolio & scoped single-property report) and `/dashboard/owner/properties/[id]/analytics` (direct per-listing report).

---

## 1. Server-to-Client Data Flow

1. **Server Entry (`src/app/dashboard/owner/analytics/page.tsx`):**
   - Checks feature flag `isFeatureEnabledServer("owner_dashboard")` (`notFound()` if disabled).
   - Authenticates actor via `getCurrentActor()`; unauthenticated visitors redirect cleanly to `/login?redirectTo=/dashboard/owner/analytics`.
   - Fetches authoritative 30-day portfolio overview (`getOwnerAnalyticsOverview(actor, { rangeDays: 30 })`) and owner-scoped property inventory (`listManagedProperties(actor, { pageSize: 50 })`) in parallel with `Promise.all`.
   - Renders `<OwnerPerformanceWorkspace initialOverview={overview} properties={managed.items} />` inside `OwnerDashboardShell` (via `src/app/dashboard/owner/layout.tsx`).
2. **Client Refetching (`src/components/owner/owner-performance-workspace.tsx`):**
   - Switching timeframe (`7` / `30` / `90` days) or property selector (`ALL` vs specific `propertyId`) invokes existing REST endpoints with `cache: "no-store"`:
     - `ALL`: `GET /api/owner/analytics?rangeDays=7|30|90`
     - Single property: `GET /api/owner/properties/[id]/analytics?rangeDays=7|30|90`
   - Preserves last confirmed numbers on network failure and renders an explicit `role="alert"` recovery banner with a `Retry` button (never pretending a failed fetch is an empty portfolio).
3. **Loading Skeletons:**
   - `src/app/dashboard/owner/analytics/loading.tsx` and `src/app/dashboard/owner/properties/[id]/analytics/loading.tsx` render `<OwnerRouteSkeleton variant="analytics" />`, matching the exact page structure and respecting `prefers-reduced-motion`.

---

## 2. Information Hierarchy (Top-to-Bottom)

1. Calm architectural page header (`<h1>Listing performance</h1>`) + Property Scope Selector + Timeframe Preset Group (`Last 7 Days` / `Last 30 Days` / `Last 90 Days`) + `Export CSV` button.
2. Recoverable error alert or non-published portfolio notice (rendered conditionally only when applicable).
3. Selected property context banner (when scoped to a single property) with thumbnail, status, asking price, and direct links to Edit & Enquiries.
4. 4 KPI summary cards with `OwnerMetricInfoButton` calculation popovers (`Views (Nd)`, `Unique Visitors`, `Buyer Enquiries`, `Saved Properties`).
5. Primary interactive `OwnerAnalyticsChart` (Burgundy Prime `#6B0F29` bars + Slate Blue `#2F4A64` unique visitor trendline + `Chart`/`Table` toggle) paired alongside horizontal `Buyer Interest Activity` bars.
6. `Property Performance Comparison` (shown when `properties.length >= 2`), sortable by Views, Enquiries, or Saved; desktop table at `>= 1280px` (`xl:block`) and zero-clipping comparison cards at `< 1280px` (`xl:hidden`).
7. Two-column actionable summary: `Performance Observations` (strictly derived from recorded counts) and `Listings Requiring Attention` (expired listings, approaching 7-day expiries, moderation feedback, missing cover photos).
