# 14 — Cross-Module Data Consistency Audit

## Shared Data Contracts Verified Across All Owner Views

| Data Entity | Source Service / API | Consuming Owner Views | Consistency Audit Result |
|---|---|---|---|
| **Unread Notification Count** | `listUserNotifications` / `PATCH /api/notifications*` + `NOTIFICATION_SYNC_EVENT` | `OwnerDashboardShell` (Header bell + Sidebar badge), `OwnerOverviewView`, `OwnerNotificationsConsole` | **VERIFIED** — Prompt 40 added `dispatchNotificationCountSync` to `OwnerNotificationsConsole`, closing the previous badge drift bug |
| **Owner Identity & Display Name** | `getOwnerProfileAndSettings` / `PUT /api/owner/profile` | `OwnerDashboardShell` header/sidebar, `OwnerProfileEditor`, `OwnerSettingsConsole`, `/owner/[publicIdentifier]` | **VERIFIED** — `router.refresh()` propagates saved profile updates across layout and pages |
| **Email, Mobile & Verification Status** | `User.emailVerifiedAt`, `User.phoneVerifiedAt`, `User.businessVerification[]` | `OwnerDashboardShell` (`Email Verified` / `Email Pending`), `OwnerProfileEditor`, `OwnerSettingsConsole` (Verification tab) | **VERIFIED** — Fixed `verification[]` array extraction in both `profile/page.tsx` and `settings/page.tsx` and standardized badge mapping via `resolveOwnerVerificationBadge` |
| **Property Counts & Listing Statuses** | `getOwnerDashboardOverview` / `listOwnerProperties` | `OwnerOverviewView` KPI cards, `OwnerPropertiesWorkspace` tabs, `OwnerPropertyCockpit`, `OwnerPerformanceWorkspace` | **VERIFIED** — Consistent status labels (`Active`, `Under Review`, `Changes Requested`, `Draft`, `Paused`, `Sold`, `Rented`) |
| **Buyer Enquiries & Site Visits** | `listOwnerEnquiries` / `listOwnerSiteVisits` | `OwnerOverviewView` recent enquiries, `OwnerEnquiriesConsole` (Enquiries + Site Visits tabs), `OwnerPropertyCockpit` | **VERIFIED** — Consistent sender display fallbacks (`"Interested Home Seeker"` / `"HS"` initials) and IST date formatting |
| **Analytics Views & Shortlists** | `getOwnerAnalyticsOverview` / `getPropertyAnalytics` | `OwnerOverviewView`, `OwnerPerformanceWorkspace`, `OwnerPropertyAnalyticsView`, `OwnerPropertiesWorkspace` | **VERIFIED** — Same `viewsTotal`, `uniqueViewsTotal`, `enquiryCount`, `favoriteCount` fields without client-side fabrication |
| **Self-Owner Listing Plan & Orders** | `getListingEntitlementSummary` / `/api/listing-payments/history` | `OwnerOverviewView` entitlement panel, `OwnerListingPlanBanner`, `ListingPaymentHistory`, `ListingCheckout` | **VERIFIED** — Uniform ₹99 new / ₹149 renewal 30-day pricing and verified Razorpay order metadata across all commercial screens |

## Consistency Bugs Eliminated in Prompt 40
1. Fixed `profile.verification` / `data.verification` array-vs-object mismatch in `src/app/dashboard/owner/profile/page.tsx` and `src/app/dashboard/owner/settings/page.tsx`.
2. Fixed stale unread badge drift between `/dashboard/owner/notifications` and the shell header/sidebar counters via `dispatchNotificationCountSync`.
3. Added `BILLING` and `SUBSCRIPTION` matching to `classifyOwnerNotification` so real Prisma `SUBSCRIPTION_BILLING` records filter cleanly under `Payments`.
4. Harmonized verification badge phrasing (`Email Verified` vs `Standard Self-Owner` vs `Verified Owner`) so no two pages contradict each other.
