# 01 — Owner Route Inventory

## Scope
Complete inventory of all 19 Next.js App Router pages under `src/app/dashboard/owner/**`, plus the 6 connected public/account routes that participate in end-to-end Property Owner journeys on Property25.

## Complete Owner Workspace Route Matrix (`src/app/dashboard/owner/**`)

| # | Route | Server Entry File | Primary UI Component(s) | Status | Auth / Role Gate | First Load JS |
|---|---|---|---|---|---|---|
| 1 | `/dashboard/owner` | `src/app/dashboard/owner/page.tsx` | `OwnerOverviewView`, `OwnerEntitlementPanel` | Live (Operational) | Authenticated + `assertOwnerAccountAccess` | `172 kB` |
| 2 | `/dashboard/owner/properties` | `src/app/dashboard/owner/properties/page.tsx` | `OwnerPropertiesWorkspace` | Live (Operational) | Authenticated + Owner scope | `181 kB` |
| 3 | `/dashboard/owner/properties/new` | `src/app/dashboard/owner/properties/new/page.tsx` | Server `redirect("/post-property")` | Live (Redirect) | Authenticated + Owner scope | `104 kB` |
| 4 | `/dashboard/owner/properties/[id]` | `src/app/dashboard/owner/properties/[id]/page.tsx` | `OwnerPropertyCockpit` | Live (Operational) | Authenticated + `buildOwnedPropertyScope` | `152 kB` |
| 5 | `/dashboard/owner/properties/[id]/edit` | `src/app/dashboard/owner/properties/[id]/edit/page.tsx` | `PropertyPostingWizard` (`edit` mode) | Live (Operational) | Authenticated + owner property check | `250 kB` |
| 6 | `/dashboard/owner/properties/[id]/preview` | `src/app/dashboard/owner/properties/[id]/preview/page.tsx` | `PropertyDetailView` (private preview banner) | Live (Operational) | Authenticated + owner property check | `262 kB` |
| 7 | `/dashboard/owner/properties/[id]/analytics` | `src/app/dashboard/owner/properties/[id]/analytics/page.tsx` | `OwnerPropertyAnalyticsView` | Live (Operational) | Authenticated + `owner_analytics` flag | `170 kB` |
| 8 | `/dashboard/owner/enquiries` | `src/app/dashboard/owner/enquiries/page.tsx` | `OwnerEnquiriesConsole` (Enquiries + Site Visits tabs) | Live (Operational) | Authenticated + `owner_enquiries` scope | `198 kB` |
| 9 | `/dashboard/owner/analytics` | `src/app/dashboard/owner/analytics/page.tsx` | `OwnerPerformanceWorkspace` | Live (Operational) | Authenticated + `owner_analytics` flag | `167 kB` |
| 10 | `/dashboard/owner/payments` | `src/app/dashboard/owner/payments/page.tsx` | `OwnerListingPlanBanner`, `ListingPaymentHistory` (`workspace="owner"`) | Live (Operational) | Authenticated + Owner scope | `153 kB` |
| 11 | `/dashboard/owner/payments/[id]` | `src/app/dashboard/owner/payments/[id]/page.tsx` | `ListingPaymentDetail` | Live (Operational) | Authenticated + Order owner check | `144 kB` |
| 12 | `/dashboard/owner/listing-checkout` | `src/app/dashboard/owner/listing-checkout/page.tsx` | `ListingCheckout` (Self-Owner ₹99 new / ₹149 renewal) | Live (Operational) | Authenticated + Self-Owner checkout | `139 kB` |
| 13 | `/dashboard/owner/payment-success` | `src/app/dashboard/owner/payment-success/page.tsx` | `ListingPaymentOutcome` (`success`) | Live (Operational) | Authenticated + Order verification | `144 kB` |
| 14 | `/dashboard/owner/payment-failed` | `src/app/dashboard/owner/payment-failed/page.tsx` | `ListingPaymentOutcome` (`failed`) | Live (Operational) | Authenticated + Order check | `144 kB` |
| 15 | `/dashboard/owner/tools` | `src/app/dashboard/owner/tools/page.tsx` | `OwnerToolsHub` (live links + 38 upcoming tools directory) | Live (Operational) | Authenticated + Owner scope | `131 kB` |
| 16 | `/dashboard/owner/notifications` | `src/app/dashboard/owner/notifications/page.tsx` | `OwnerNotificationsConsole` (Prompt 40 redesign) | Live (Operational) | Authenticated + Owner scope | `127 kB` |
| 17 | `/dashboard/owner/profile` | `src/app/dashboard/owner/profile/page.tsx` | `OwnerProfileEditor` (Prompt 40 redesign) | Live (Operational) | Authenticated + Owner scope | `129 kB` |
| 18 | `/dashboard/owner/settings` | `src/app/dashboard/owner/settings/page.tsx` | `OwnerSettingsConsole` (Prompt 40 redesign) | Live (Operational) | Authenticated + Owner scope | `131 kB` |
| 19 | `/dashboard/owner/rentals` | `src/app/dashboard/owner/rentals/page.tsx` | Feature-gated (`notFound()` while `BE-12` rental module disabled) | Intentionally Gated | `isFeatureEnabledServer("owner_rentals")` -> `false` | `122 kB` |

## Shared Layout, Loading Skeletons, and Error Boundary
- **Layout:** `src/app/dashboard/owner/layout.tsx` -> wraps all routes in `OwnerDashboardShell` (`src/components/owner/owner-shell.tsx`).
- **Error Boundary (Added in Prompt 40):** `src/app/dashboard/owner/error.tsx` -> accessible workspace recovery card with `Try again` and `Return to Owner Overview`, zero raw stack traces.
- **Route Loading Skeletons:**
  - `src/app/dashboard/owner/loading.tsx` -> `OwnerRouteSkeleton` (`variant="overview"`)
  - `src/app/dashboard/owner/properties/loading.tsx` -> `OwnerRouteSkeleton` (`variant="properties"`)
  - `src/app/dashboard/owner/enquiries/loading.tsx` -> `OwnerRouteSkeleton` (`variant="enquiries"`)
  - `src/app/dashboard/owner/analytics/loading.tsx` -> `OwnerRouteSkeleton` (`variant="analytics"`)
  - `src/app/dashboard/owner/payments/loading.tsx` -> `OwnerRouteSkeleton` (`variant="payments"`)
  - `src/app/dashboard/owner/notifications/loading.tsx` -> `OwnerRouteSkeleton` (`variant="notifications"`, added in Prompt 40)
  - `src/app/dashboard/owner/profile/loading.tsx` & `settings/loading.tsx` -> `OwnerRouteSkeleton` (`variant="settings"`, upgraded to 2-column layout in Prompt 40)

## Connected Cross-Platform Owner Journeys
| Route | Role in Owner Journey |
|---|---|
| `/post-property` | Canonical 6-step property creation wizard (reached from `+ Post Property` in Header, Sidebar, Overview, and Empty State) |
| `/owner/[publicIdentifier]` | Public Owner Profile page (when `showPublicProfile` is enabled and `publicIdentifier` is set) |
| `/property/[slug]` | Live public marketplace listing detail page (linked from active owner listings) |
| `/dashboard/sessions` | Active session inventory and sign-out management (linked from Owner Settings -> Security) |
| `/dashboard/settings` | Shared account email change and deactivation controls (linked from Owner Settings -> Security) |
| `/dashboard/support` | Authenticated Property25 Help & Support ticket workspace (linked from Owner sidebar Support group) |

## API Contract Inventory Consumed by Owner Dashboard
- `GET /api/owner/overview`
- `GET /api/owner/properties`, `PATCH /api/owner/properties/[id]/status`, `DELETE /api/owner/properties/[id]`
- `GET /api/owner/enquiries`, `GET /api/owner/enquiries/[id]`, `PATCH /api/owner/enquiries/[id]`
- `GET /api/owner/site-visits`, `POST /api/owner/site-visits`, `PATCH /api/owner/site-visits/[id]`
- `GET /api/owner/analytics`, `GET /api/owner/properties/[id]/analytics`
- `GET /api/owner/profile`, `PUT /api/owner/profile`
- `GET /api/owner/settings`, `PUT /api/owner/settings`
- `GET /api/notifications`, `PATCH /api/notifications` (`markAllRead: true`), `PATCH /api/notifications/[id]/read`
- `PUT /api/account/password` (live password update from Owner Settings -> Security tab)
- `GET /api/listing-payments/history`, `POST /api/listing-payments/create-order`, `POST /api/listing-payments/verify`
