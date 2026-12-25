# 17 — Authorization, Role Isolation & Privacy Audit

## 1. Server-Side Authorization & Role Isolation Preserved
- **Unauthenticated Route Protection:** `src/app/dashboard/layout.tsx` redirects unauthenticated requests to `/login?redirectTo=%2Fdashboard`; every `/dashboard/owner/*` server page independently checks `getCurrentActor()` and redirects with encoded `redirectTo`.
- **Owner Role & Single-Account Policy:** `assertOwnerAccountAccess()` and `listingAccountConflict()` ensure Buyer/Tenant accounts are redirected out of `/dashboard/owner`, and conflicting Broker+Owner accounts route to `/account/access-review` (cannot bypass via frontend navigation).
- **Cross-Owner IDOR Prevention:** `buildOwnedPropertyScope()` scopes every property query, status mutation, analytics call, and enquiry query strictly to `ownerId`, `listedById`, or authorized organization memberships.
- **No Unauthorized Role Switching:** `OwnerDashboardShell` renders `RoleSwitcher` only when `isAdmin` or non-exclusive roles permit; individual Self-Owners never see broker CRM links, agency consoles, or super admin tools.
- **Restricted Rental Module:** `/dashboard/owner/rentals` stays hard-locked behind `isRentalManagementModuleEnabled()` (`false` in production) and is omitted from owner navigation.
- **Server-Only Entitlement Boundary:** Extracted pure presentational `OwnerListingPlanBanner` into `src/components/owner/owner-listing-plan-banner.tsx` so `OwnerEntitlementPanel` (which calls MongoDB/Prisma `ownerEntitlementState`) remains strictly server-only and never leaks into client bundles.

## 2. Privacy & Contact Protection
- **Overview Enquiry Privacy:** `OwnerRecentEnquiriesCard` displays only authorized `senderDisplayName`, property title, message preview, intent, and status — deliberately excluding raw phone numbers and emails from overview surfaces and URLs (asserted in `tests/phase36-owner-dashboard-foundation.test.tsx`).
- **Protected Media Preserved:** `src/middleware.ts` continues gating `/images/properties/*` for unauthenticated viewers; dev showroom uses only public architectural assets (`/images/categories/*`, `/images/hero/*`) and synthetic non-customer fixture names (`Aarav Mehta`, `Meera Nair`, `Rohan Deshmukh`).
- **Minimal Non-Sensitive Storage:** Only sidebar collapse state (`p25.owner.sidebarCollapsed = "0" | "1"`) is persisted in `localStorage` — zero customer data, tokens, or PII stored.
