# 06 — Property Owner Navigation & Header Specification

## 1. Owner Sidebar Information Architecture

Strictly scoped to real, operational Property Owner destinations (`src/components/owner/owner-navigation-config.ts`):

| Group | Label | Route | Visibility Rule |
| --- | --- | --- | --- |
| **Workspace** | Overview | `/dashboard/owner` | Always visible (`exact: true`) |
| **Workspace** | My Properties | `/dashboard/owner/properties` | Always visible |
| **Workspace** | Post Property | `/post-property` | Visible when `canPost === true` |
| **Workspace** | Buyer Enquiries | `/dashboard/owner/enquiries` | Always visible |
| **Listing Plan** | Listing Plan & Payments | `/dashboard/owner/payments` | Always visible (also active for `/listing-checkout`, `/payment-success`, `/payment-failed`) |
| **Account** | Notifications | `/dashboard/owner/notifications` | Always visible; live unread badge synced via `NOTIFICATION_SYNC_EVENT` |
| **Account** | Owner Profile | `/dashboard/owner/profile` | Always visible |
| **Account** | Account Settings | `/dashboard/owner/settings` | Always visible |
| **Account** | Help & Support | `/dashboard/support` | Always visible |

**Intentionally Omitted Destinations:**
- Zero broker CRM routes (`/dashboard/broker/*`, agencies, Kanban, lead marketplace, or 18 locked future Broker OS modules).
- `/dashboard/owner/rentals` is excluded because `isRentalManagementModuleEnabled()` is hard-locked to `false` in production (preventing dead-end 404 navigation).

## 2. Owner Header & Account Menu

- **Desktop (`64px`):** Dynamic breadcrumb trail (`Owner Workspace / Current Section`), Burgundy `Post Property` CTA (`h-10`), `GlobalNotificationBell` (`notificationsHref="/dashboard/owner/notifications"`, `preferencesHref="/dashboard/owner/settings"`), and accessible `OwnerAccountMenu` popover (`My Profile`, `Account Settings`, `Notifications`, `Saved Properties`, `Active Sessions`, `View Public Marketplace`, `Sign Out`).
- **Mobile (`60px`):** `44×44px` menu drawer trigger opening a `296px` accessible `Sheet` drawer (`44px` touch rows, focus restored on close), Property25 logo, notification bell, and compact avatar account menu. No decorative bottom tab bar duplicating header/drawer controls.
- **Collapse Preference:** Desktop sidebar collapse (`244px` ↔ `72px` icon rail with tooltips) persists non-sensitively in `localStorage` under `p25.owner.sidebarCollapsed`.
