# 16 — Loading, Empty & Error States Architecture

## 1. Loading & Instant Navigation (`Bonus Prompt 15.1` Preserved)
- **Route-Level Skeleton (`src/app/admin/loading.tsx`):** Preserves the persistent `264px` desktop sidebar and `64px` header silhouette while rendering `AdminExecutiveSkeleton` (`data-testid="admin-executive-skeleton"`, verified in `screenshots/14-loading-skeleton-1440.png`) with matching Executive Header, 6-KPI grid, 8-col Chart placeholder, and 4-col Distribution bar placeholders.
- **Panel-Level Skeleton (`AdminLoadingPanel`):** Allows future Prompts 42–47 tables/drawers to load independently without blocking the shell.
- **Manual Refresh UX:** Clicking `Refresh` in the Executive Header invokes `router.refresh()` with an inline spinner and duplicate-click guard (`if (refreshing) return;`) — zero fake progress bars, zero artificial polling of sensitive endpoints, and zero fake WebSocket indicators.
- **Zero Premature Preloading:** `prefetch={false}` on admin sidebar links prevents prefetching sensitive unauthorized records or unavailable future modules.

## 2. Clear Distinction Between Valid Zero, Empty Dataset, Failure & Restriction
- **Valid Empty Dataset (`screenshots/15-empty-state-1440.png`):**
  - Attention Center collapses into a reassuring single-line emerald *"All operational queues clear"* confirmation.
  - KPI cards display honest `0` counts (e.g., `0` Active Listings, `0` Pending Review).
  - Growth Chart renders `AdminEmptyPanel` (*"No marketplace activity recorded in Last 30 days"*) rather than fabricating curves.
  - Moderation Queue, Verification Queue, Transactions, Cities, and Activity panels each render calm, purposeful `AdminEmptyPanel` callouts with next-step links (`Browse All Properties`, etc.).
- **Degraded Database / API Failure (`screenshots/16-error-degraded-state-1440.png`):**
  - Displays an accessible `role="alert"` `AdminErrorPanel` (*"Database connection unavailable"*) with a `Retry` button.
  - **Every unavailable KPI card renders `"—"` instead of `0`** (verified programmatically in `tests/phase41-super-admin-command-center.test.tsx`), preventing administrators from misreading an outage as zero listings or zero revenue.
  - Per-domain `safe()` wrappers inside `getAdminExecutiveOverview()` isolate domain failures so one unavailable collection does not blank out healthy panels.
- **Permission Restriction (`screenshots/18-moderator-rbac-view-1440.png`):**
  - Restricted KPIs show `"—"` with `"Permission or data unavailable"` or `"Restricted or unavailable"`; restricted rows (Commercial Performance, Business Verification Queue, Administration & Security sidebar groups, Financial Quick Actions) are omitted completely — never mislabeled as empty or Coming Soon.
- **Branded Workspace Error Boundary (`src/app/admin/error.tsx`, `screenshots/17-error-boundary-1440.png`):**
  - Catches unexpected render/runtime failures inside `/admin/**`, renders a Property25-branded recovery card with `Retry Module` (`reset()`) and `Return to Executive Dashboard`, shows only the safe `error.digest` reference code (zero stack traces or internal payloads).
