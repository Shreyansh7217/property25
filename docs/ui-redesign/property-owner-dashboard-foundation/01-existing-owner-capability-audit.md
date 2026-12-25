# 01 — Existing Property Owner Capability Audit

Audited directly from the repository (`src/app/dashboard/owner/*`, `src/components/owner/*`, `src/app/api/owner/*`, `src/modules/owner/service.ts`, `src/modules/listing-payments/owner-entitlement.ts`, and `src/modules/rentals/rollout-gate.ts`).

## 1. Owner Route & API Inventory

| Route | Component(s) | Authoritative API / Service | Status |
| --- | --- | --- | --- |
| `/dashboard/owner` | `OwnerDashboardShell`, `OwnerOverviewView`, `OwnerEntitlementPanel` | `getOwnerDashboardOverview()`, `ownerEntitlementState()`, `/api/owner/overview` | **Operational** (Upgraded in Phase 36) |
| `/dashboard/owner/properties` | `SellerPropertiesManager (role="OWNER")` | `listManagedProperties()`, `/api/owner/properties/[id]` | **Operational** (Refinement scheduled in Prompt 37) |
| `/dashboard/owner/properties/new` | Redirect to `/post-property` | Property submission wizard | **Operational** |
| `/dashboard/owner/properties/[id]` | `OwnerPropertyCockpit` | `getOwnerPropertyDetail()`, `/api/account/properties/[id]/status` | **Operational** (Prompt 37) |
| `/dashboard/owner/properties/[id]/edit` | Redirect to `/dashboard/properties/[id]/edit` | Authorized property editor | **Operational** (Prompt 37) |
| `/dashboard/owner/properties/[id]/analytics` | `OwnerPropertyAnalyticsView`, `OwnerAnalyticsChart` | `getOwnerPropertyAnalytics()`, `/api/owner/properties/[id]/analytics` | **Operational** (Prompt 39) |
| `/dashboard/owner/enquiries` | `OwnerEnquiriesConsole` | `listOwnerEnquiriesEnhanced()`, `/api/owner/enquiries`, `/api/owner/enquiries/[id]` | **Operational** (Prompt 38) |
| `/dashboard/owner/payments`, `/payments/[id]` | `ListingPaymentHistory (workspace="owner")`, `ListingPaymentDetail` | `listingPaymentHistory()`, `/api/listing-payments/*` | **Operational** (Prompt 39) |
| `/dashboard/owner/listing-checkout`, `/payment-success`, `/payment-failed` | `ListingCheckout (workspace="owner")` | `getListingPricing("OWNER")`, `submitOwnerBatch()`, `₹99` new / `₹149` renewal | **Operational** (Prompt 39) |
| `/dashboard/owner/notifications` | `OwnerNotificationsConsole` | `listUserNotifications()`, `/api/owner/notifications` | **Operational** (Prompt 40) |
| `/dashboard/owner/profile` | `OwnerProfileEditor` | `getOwnerProfileAndSettings()`, `/api/owner/profile` | **Operational** (Prompt 40) |
| `/dashboard/owner/settings` | `OwnerSettingsConsole` | `getOwnerProfileAndSettings()`, `/api/owner/settings` | **Operational** (Prompt 40) |
| `/dashboard/owner/rentals` | `RentalManagementWorkspace` | `isRentalManagementModuleEnabled()` (`false` in production) | **Restricted / Locked (`notFound()` in prod)** |
| `/dashboard/support` | Shared Support Workspace | `/api/support/tickets` | **Operational** |

## 2. Capability Classification Matrix

| Capability | Classification | Evidence / Governing Rule |
| --- | --- | --- |
| Owner role & single-listing account conflict check | **Operational** | `assertOwnerAccountAccess()`, `listingAccountConflict()` — Owner & Broker cannot operate simultaneously |
| Portfolio counts & lifecycle status breakdown | **Operational** | `getOwnerDashboardOverview()` real DB `statusCounts` across all statuses |
| Pending action & moderation feedback detection | **Operational** | Real `DRAFT`, `CHANGES_REQUESTED`, `PENDING_MODERATION`, `pendingRevisionSubmittedAt`, `mediaCount` |
| Self-Owner 30-day listing slot (`₹99` new / `₹149` renewal) | **Operational** | `ownerEntitlementState()`, `assertOwnerSubmission()`, `releaseOwnerEntitlement()` (slot releases on `SOLD`/`RENTED`/`ARCHIVED`) |
| 30-day public listing views & unique visitors | **Operational** | `getOwnerAccountAnalyticsOverview()` (qualified public views excluding owner/admin previews) |
| Buyer & tenant enquiry inbox | **Operational** | `listOwnerEnquiries()`, scoped strictly to `recipientUserId` or owned properties |
| Owner notifications & unread sync | **Operational** | `listUserNotifications()` + `NOTIFICATION_SYNC_EVENT` live header/sidebar sync |
| Rental tenancy, digital agreements, rent ledger & maintenance | **Restricted** | Hard-locked by `isRentalManagementModuleEnabled()` (`false` in production) |
| Broker lead marketplace, ₹25 batch pack, wallet, agencies, Kanban | **Not Applicable** | Broker-only business model — intentionally excluded from Owner Dashboard |
| AI listing copy, automated property valuation, PDF brochures | **Unavailable** | Documented for product-owner evaluation prior to Prompt 40 |
