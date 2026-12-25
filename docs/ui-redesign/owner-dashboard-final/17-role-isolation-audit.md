# 17 — Role Isolation & Cross-Dashboard Security Audit

## Objective
Verify strict isolation between Property25's four distinct application workspaces:
1. **Public Marketplace & Customer Account** (`/`, `/properties`, `/dashboard/buyer/**`)
2. **Property Owner Dashboard** (`/dashboard/owner/**`)
3. **Broker Business Dashboard** (`/dashboard/broker/**`)
4. **Super Admin Command Center** (`/admin/**`)

## Server-Side Authorization Guards Verified
- **Owner Layout & Routes (`src/app/dashboard/owner/**`):**
  - Every Owner page verifies `isFeatureEnabledServer("owner_dashboard")`, checks `actor.isAuthenticated && actor.userId` (redirecting unauthenticated visitors to `/login?redirectTo=...`), and enforces `assertOwnerAccountAccess(actor)` / `buildOwnedPropertyScope(authed)` in `src/modules/owner/service.ts` (redirecting unauthorized accounts cleanly to `/dashboard`).
- **Disabled Rental Module Guard:**
  - `src/app/dashboard/owner/rentals/page.tsx` remains gated (`notFound()`) while `BE-12` rental operations are disabled, and zero navigation items expose it as a live route.
- **Dev Showroom Production Guard:**
  - `src/app/design-system/showroom/owner-dashboard-final/page.tsx` begins with `if (process.env.NODE_ENV === "production") { notFound(); }` so preview fixtures are completely unreachable in production builds.

## Cross-Dashboard Isolation Matrix

| Check | Scope Tested | Result |
|---|---|---|
| Zero Broker CRM routes/labels inside Owner Dashboard (`Available Leads`, `Sales Pipeline`, `Agency Team`, `₹25 Lead Pack`, `Broker Credits`) | `OwnerDashboardShell`, `owner-navigation.ts`, `OwnerQuickJump`, `OwnerOverviewView`, `OwnerEnquiriesConsole`, `ListingPaymentHistory(workspace="owner")` | **PASS** — Confirmed by `tests/phase36-owner-dashboard-foundation.test.tsx` & `tests/phase40-owner-dashboard-final.test.tsx` |
| Broker Dashboard untouched & fully operational (including Bonus 34.1 locked future features) | `tests/phase34-1-broker-upcoming-features.test.tsx` + `npm run build` (`/dashboard/broker/**` all 25 routes compiled cleanly) | **PASS** — **6/6 tests passed**, zero Broker regressions |
| Super Admin Command Center untouched & 174-module registry preserved (Bonus Super Admin Phase) | `tests/bonus-super-admin-architecture.test.tsx` + `tests/ui06-super-admin-console.test.tsx` + `npm run build` (`/admin/**` compiled cleanly) | **PASS** — **11/11 tests passed** (`6/6` + `5/5`), zero Admin regressions |
| Self-Owner commercial boundaries (`₹99` new / `₹149` renewal only; no broker ₹25 pack) | `OwnerListingPlanBanner`, `ListingPaymentHistory`, `OwnerOverviewView`, `OwnerSettingsConsole` | **PASS** — Verified by `tests/phase39-owner-analytics-commercial.test.tsx` (**9/9 passed**) |
| Protected buyer contact isolation | `OwnerEnquiriesConsole` & `src/modules/owner/service.ts` | **PASS** — Restricted buyer phone/email never exposed in DOM or unmasked action links (`tests/phase38-owner-enquiry-experience.test.tsx` **4/4 passed**) |
