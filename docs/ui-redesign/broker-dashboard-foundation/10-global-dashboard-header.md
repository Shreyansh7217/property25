# 10 — Global Dashboard Header Architecture (Prompt 29 / Phase 7)

## Header Anatomy (`64px` Sticky Bar)
Implemented inside [broker-shell.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-shell.tsx):
`sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-sm sm:gap-3 sm:px-5 lg:px-7`.

### Left Zone — Navigation Context
- **Mobile Menu Trigger (`lg:hidden`):** `40x40px` accessible button opening the left `Sheet` navigation drawer.
- **Desktop Sidebar Collapse Button (`hidden lg:inline-flex`):** `36x36px` button toggling expanded/collapsed rail with `aria-expanded`.
- **Dynamic `DashboardBreadcrumb`:**
  - `resolveBrokerBreadcrumbs(pathname)` maps every static and dynamic route cleanly (e.g., `/dashboard/broker/properties/[id]` → `Broker Workspace > My Properties > Property Details`; `/leads/[id]` → `Lead Details`; `/payments/[id]` → `Payment Receipt`).
  - **Zero raw database IDs** ever appear in breadcrumbs.
  - Compacts `"Broker Workspace"` to `"Broker"` between `640px` and `1279px` so nested page labels never truncate awkwardly at `1024px`.

### Right Zone — High-Frequency Broker Controls
1. **Workspace Command Palette (`⌘K` / `Ctrl+K`):**
   - Trigger button displays `"Search workspace…"` + `⌘K` chip on desktop and compact icon on mobile.
   - Opens an accessible Radix `Dialog` with `role="searchbox"` input (`type="text"` — avoiding native browser double-`×` icons), instant client-side filtering across all authorized broker routes & quick actions, keyboard `ArrowUp` / `ArrowDown` / `Enter` / `Escape` controls, and honest scope footer `"Authorized broker routes & actions"`.
2. **Quick Create Control (`canPost` gated):**
   - Split button on `sm+`: Primary Burgundy `+ Add Property` link (`/dashboard/broker/properties/new`) + chevron popover menu offering `Add New Property`, `₹25 Listing Checkout`, and `Open Leads CRM`.
   - Compact `36x36px` Burgundy `+` popover button on `< 640px` mobile.
3. **Synced `GlobalNotificationBell`:**
   - Reuses Property25's live polling & event-synced bell with `notificationsHref="/dashboard/broker/notifications"` and `preferencesHref="/dashboard/broker/settings"`.
4. **`BrokerAccountMenu` (Radix `Popover`):**
   - Shows initials avatar + broker name (`xl+`) and opens a compact panel with full name, email, agency/role badge, email verification badge, links to Broker Profile, Verification Status, Workspace Settings, Help & Support, Public Marketplace, optional `RoleSwitcher`, and `SignOutButton`.

## Interaction Evidence
- Command Palette: [01-command-palette-open.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/interaction-states/01-command-palette-open.png)
- Quick Create Popover: [02-quick-create-open.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/interaction-states/02-quick-create-open.png)
- Account Menu Popover: [03-account-menu-open.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/interaction-states/03-account-menu-open.png)
