# 15 — Component Source Registry (Phase 28)

## New Reusable Customer Account Components Created

| Component / Utility | File Path | Purpose |
| --- | --- | --- |
| `CustomerAccountLayout`, `CustomerActivitySummary`, `ContinueBrowserSearchCard` | `src/components/customer-account/customer-account-layout.tsx` | Unified `.property25-theme` customer shell, 6-item responsive navigation (2-col mobile / horizontal desktop), real-count activity tiles, and browser-local recent search resumption card |
| `CustomerAccountOverview` | `src/components/customer-account/customer-account-overview.tsx` | Personal customer workspace combining welcome header, activity tiles, reused `AccountProfileSummary`, live shortlist preview with heart-remove sync, saved searches, recent enquiries, browser search history & settings bridge |
| `parseSavedSearchCriteria`, `formatAlertFrequencyLabel`, `groupNotificationsByDate`, `isSafeNotificationDestination`, `formatRelativeNotificationTime`, `formatCustomerIstDateTime`, `dispatchNotificationCountSync` | `src/components/customer-account/customer-account-utils.ts` | Pure, zero-dependency helpers for readable search chips, chronological date grouping, destination safety validation, and bell-to-inbox unread count sync |

## Production Components & Routes Upgraded

| Component / Route | File Path | Key Improvements |
| --- | --- | --- |
| `RoleDashboard` | `src/components/dashboard/role-dashboard.tsx` | Routes `BUYER` & `TENANT` server views into `CustomerAccountOverview` with live saved properties, saved searches, enquiries & unread counts |
| `SavedPropertiesView` & Page | `src/components/dashboard/saved-properties-view.tsx`, `src/app/dashboard/buyer/saved-properties/page.tsx` | `CustomerAccountLayout`, category & city filters, price sorting, duplicate-click guard, short Undo restore bar, Property25 unavailable listings banner & integrated Saved Searches |
| `SavedSearchesManager` | `src/components/dashboard/saved-searches-manager.tsx` | Parsed filter criterion chips, alert cadence badges, custom-chevron inline editor, Property25 empty state & rollback error handling |
| `SavedPropertiesControl` | `src/components/navigation/saved-properties-control.tsx` | Displays locality & Indian price per shortlisted item + footer links to `/dashboard/buyer/saved-properties` and `/compare` |
| `BuyerEnquiriesView` & Page | `src/components/buyer/buyer-enquiries-view.tsx`, `src/app/dashboard/buyer/enquiries/page.tsx` | `CustomerAccountLayout`, cover image thumbnails, status filter pills, customer-safe `Details` dialog, mobile contact alignment & site visit cancellation |
| `NotificationCenterWorkspace` | `src/components/notifications/notification-center-workspace.tsx` | Property25 tokens, chronological date grouping, `SettingsListSkeleton`, dual unread indicator, URL validation & bell unread sync |
| `GlobalNotificationBell` | `src/components/notifications/global-notification-bell.tsx` | Property25 tokens, URL validation & bi-directional `property25:notifications-sync` event listener |

## Adopted Design System & Upstream Sources

- shadcn/ui + Radix UI primitives already installed and customized in `src/components/ui/`:
  - `https://ui.shadcn.com/docs/components/dialog` (`src/components/ui/dialog.tsx`)
  - `https://ui.shadcn.com/docs/components/avatar` (`src/components/ui/avatar.tsx`)
  - `https://ui.shadcn.com/docs/components/badge` (`src/components/ui/badge.tsx`)
  - `https://ui.shadcn.com/docs/components/button` (`src/components/ui/button.tsx`)
  - `https://ui.shadcn.com/docs/components/empty` (`src/components/ui/empty-state.tsx`)
  - `https://ui.shadcn.com/docs/components/skeleton` (`src/components/ui/skeleton.tsx`)
- Zero new third-party npm packages installed.
