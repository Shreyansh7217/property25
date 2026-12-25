# 16 — Data Privacy and Authorization Findings (Phase 28)

## Route & Access Control Verification (Production Build)

Verified against compiled production `next start -p 3091`:
- `/dashboard/buyer` → Redirects unauthenticated guests to `/login?redirectTo=%2Fdashboard`
- `/dashboard/buyer/saved-properties` → Redirects unauthenticated guests to `/login?redirectTo=%2Fdashboard`
- `/dashboard/buyer/enquiries` → Redirects unauthenticated guests to `/login?redirectTo=%2Fdashboard`
- `/dashboard/notifications` → Redirects unauthenticated guests to `/login?redirectTo=%2Fdashboard`
- `/dashboard/tenant` → Redirects unauthenticated guests to `/login?redirectTo=%2Fdashboard`
- `/design-system/showroom/customer-account` → Returns **HTTP 404** in production (`NODE_ENV === "production"`)

## Ownership, Privacy & Safety Guarantees Preserved

1. **Strict Account Scoping:** Every saved property, saved search, enquiry, site visit, and notification query remains server-scoped to `actor.userId` (`listUserSavedProperties`, `listBuyerEnquiriesAndVisits`, `listUserNotifications`, `prisma.savedSearch.findMany({ where: { userId } })`).
2. **No Cross-Account or Private CRM Leakage:** `BuyerEnquiriesView` and its new `Details` dialog render strictly buyer-safe DTO fields (`buyerStatusLabel`, `buyerStatusTone`, `message`, `advertiserDisplayName`, `preferredContactMethod`, `siteVisits`)—never internal broker CRM notes, internal database IDs, or private owner phone numbers.
3. **Unavailable Listing Safety:** Off-market saved properties expose only publication-safe `statusLabel` and `savedAt` date—private draft attributes and active enquiry controls remain hidden.
4. **Notification Destination Validation:** `isSafeNotificationDestination` prevents untrusted external (`https://...`), protocol-relative (`//...`), or script (`javascript:...`) URLs from rendering as clickable links inside both `NotificationCenterWorkspace` and `GlobalNotificationBell`.
5. **Search Engine Protection (`robots: noindex, nofollow`):** All authenticated customer routes explicitly emit `noindex, nofollow` metadata.
6. **Existing ₹25 Offer & Role Boundaries Preserved:** Zero broker-only paid workflows, lead queues, or automatic ₹25 enrollments are shown inside ordinary customer accounts. `resolveAccountDestination` (`tests/master-account-policy.test.ts`: 21/21 PASS) remains 100% preserved.
7. **Zero Unauthorized Tracking:** Browser-local recent searches (`localStorage`) are explicitly disclosed as device-local and user-clearable; no server-side browsing surveillance was added.
