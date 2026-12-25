# 05 — Property Inventory Architecture

## 1. Structural Anatomy of `/dashboard/broker/properties`

Implemented in `src/components/broker/broker-listings-workspace.tsx` and shared by `/dashboard/broker/pending-approvals`:

1. **Compact Architectural Header (`DashboardPageHeader`):** Eyebrow `Broker Portfolio · Property Inventory`, dynamic `heading`, live count pill (`N properties in view`), and dual primary actions: `₹25 Listing Checkout` (`/dashboard/broker/listing-checkout`) and `+ Add Property` (`/dashboard/broker/properties/new`).
2. **Real-Server Inventory Summary Strip (4 clickable KPI cards):** Powered strictly by global server `statusCounts` (never paginated slices):
   - `Total Inventory` (clicks to `ALL`)
   - `Published Live` (`ACTIVE` → clicks to `PUBLISHED`)
   - `Pending Review` (`PENDING_MODERATION` → clicks to `PENDING_APPROVAL`)
   - `Drafts & Revisions` (`DRAFT + REJECTED + CHANGES_REQUESTED` → clicks to `DRAFT`)
3. **Shopify-Style Primary Status Tabs (`role="tablist"`):** `All Properties`, `Published`, `Pending Review`, `Draft`, `Rejected`, `Paused`, `Expired`, each displaying live server counts.
4. **Two-Tier Search, Filter, Sort & View Toolbar:** Debounced `role="searchbox"` (`AbortController` + request sequence counter), full lifecycle/payment status dropdown (14 server-supported states), 5-option server sort selector, `Columns` visibility popover (`Table` view), and `Table | Grid` switcher (`localStorage` persisted), plus removable Active Filter Chips + `Clear all`.
5. **Zero-Duplicate Responsive Results Surface:**
   - Desktop (`>= 768px`) `table` mode → Attio/Shopify enterprise table with opaque sticky right `Actions`.
   - Desktop (`>= 768px`) `grid` mode → 1–3 column architectural `ManagedPropertyGridCard` grid.
   - Mobile (`< 768px`, `matchMedia`) → Purpose-built full-width `ManagedPropertyGridCard` stack with `44px` touch targets and Mobile Filter & Sort `Sheet` (never renders hidden duplicate desktop table DOM).
6. **Pagination Footer, Honest Empty State, Recoverable Error Banner & Loading Skeleton (`loading.tsx`).**
