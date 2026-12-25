# 17 — Data Privacy & Authorization Verification (Prompt 29 / Phase 7)

## Zero Auth / RBAC Regression Audit
All server-side authorization and privacy protections remain intact and verified against the production build (`next start -p 3091`):

1. **Layout & Route Protection (`src/app/dashboard/layout.tsx`, `broker/layout.tsx`, `broker/page.tsx`):**
   - Unauthenticated requests to `/dashboard/broker`, `/properties`, `/leads`, `/payments`, `/analytics`, `/listing-checkout`, `/agency`, `/verification` return **`307 Temporary Redirect`** -> `/login?redirectTo=%2Fdashboard`.
   - `BUYER` / `TENANT` roles are redirected away from `/dashboard` at layout level.
   - Feature flag `broker_agency_dashboard` remains enforced (`notFound()` when disabled).
   - Unauthorized `AuthorizationError` from `getBrokerDashboardOverview` redirects safely to `/dashboard`.
2. **API Endpoint Authorization:**
   - `GET /api/broker/overview` returns **`401 Unauthorized`** unauthenticated.
   - `GET /api/broker/analytics?rangeDays=7` returns **`401 Unauthorized`** unauthenticated.
   - `listingPaymentHistory(actor)` enforces `requireListingCustomer(actor)` and scopes strictly to `brokerId: actor.userId`.
3. **Lead & Media Privacy:**
   - Lead preview cards in `BrokerOverviewView` render ONLY server-provided `senderDisplayName` and `senderContactSummary` (never exposing unmasked buyer phone/email unless authorized by backend).
   - Protected property photography middleware (`src/middleware.ts` -> `/api/protected-property-file`) remains 100% untouched (verified returning `401` for unauthenticated `/images/properties/*` requests during Pass 1).
4. **Client Storage Safety:**
   - `BrokerDashboardShell` stores ONLY a non-sensitive UI boolean (`p25.broker.sidebarCollapsed` = `"1"` | `"0"`) in `localStorage`. Zero user PII, tokens, lead records, or payment metadata are ever written to browser storage.
5. **Dev Showroom Production Guard:**
   - `/design-system/showroom/broker-dashboard` enforces `if (process.env.NODE_ENV !== "development") notFound();` and was verified returning **`HTTP 404`** on the production server (`next start -p 3091`).
6. **Zero Raw ID Exposure in UI Navigation:**
   - `resolveBrokerBreadcrumbs()` translates dynamic routes (`/properties/[id]`, `/leads/[id]`, `/payments/[id]`) into clean labels (`Property Details`, `Lead Details`, `Payment Receipt`) without echoing internal database identifiers into header chrome.
