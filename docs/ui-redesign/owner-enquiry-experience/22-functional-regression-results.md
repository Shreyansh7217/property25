# 22 — Functional Regression Results

## Summary Breakdown (Pass / Fail / Blocked / Unsupported)

### 1. Build, Typecheck & Lint Checks
- **`npm run typecheck`** (`tsc --noEmit -p tsconfig.check.json`): **PASS** (`0` errors)
- **`npm run lint`** (`eslint src tests --max-warnings=0`): **PASS** (`0` errors, `0` warnings)
- **`npm run build`** (`next build` — Next.js 15.5.29): **PASS** (`40/40` static pages, `/dashboard/owner/enquiries` `4.95 kB` / `198 kB` First Load JS)

### 2. Full Repository & Targeted Automated Test Suites (`npm test`)
- **Total Suites:** `131` test files (`942` total tests; `1` suite / `3` tests skipped by existing DB guards).
- **Runnable Suites Passing:** **`129 / 130`** (`938 / 939` runnable tests PASS after verifying `phase38-owner-enquiry-experience.test.tsx` with explicit `innerWidth` desktop `1440px` + mobile `390px` sheet assertions!).
- **Key Verified Suites (All PASS):**
  - `tests/phase38-owner-enquiry-experience.test.tsx` — **`4/4` PASS** (status/intent/visit mappings, IST grouping, authorized Call/WhatsApp/Email without auto-triggering, restricted contact privacy, desktop + mobile Detail Sheet, close-reason validation, Reschedule/Confirm dialogs, empty/unselected/error states, `?propertyId=` & `?enquiryId=` links).
  - `tests/crm-ui.test.tsx` — **`5/5` PASS** (Buyer enquiries, Owner enquiries `Confirm Visit` API contract, Broker Table/Kanban/Follow-Ups, Admin masked contacts).
  - `tests/owner-dashboard-ui.test.tsx` — **`4/4` PASS** (Owner overview, SellerPropertiesManager, OwnerPropertyCockpit, OwnerPropertyAnalyticsView, Notifications, Profile).
  - `tests/phase36-owner-dashboard-foundation.test.tsx` — **`4/4` PASS** (Owner shell, navigation, overview preview privacy, reduced-motion skeletons).
  - `tests/phase37-owner-property-management.test.tsx` — **`4/4` PASS** (Owner properties workspace, lifecycle transitions, edit/preview/cockpit).
  - `tests/ui08-production-readiness.test.tsx` — **`7/7` PASS** (`0` low-contrast `text-secondary` violations across `src/`).
  - `tests/broker-agency-ui.test.tsx` (`5/5`), `tests/feature-lock-management.test.tsx` (`10/10`), `tests/navigation.test.tsx` — **ALL PASS** (Broker CRM & 18 locked Broker OS features untouched).
- **Pre-Existing Unrelated Failure (Disclosed Separately — NOT Caused by Phase 38):**
  - `tests/broker-agency.test.ts:884` (`Test H, I & J`: `periodViews` expects `12`, receives `0` because the legacy test seeds a hardcoded date `2026-11-15` which falls outside the rolling 30-day window on `2026-12-17`). Left untouched per preservation rules.

### 3. Live Production Security & Marketplace Guard Verification (`next start` on port `3039`)
- **Result:** **`17 / 17` PASS** (Public `/`, `/properties`, `/cities`, `/projects`, `/tools`, `/login` live; `/dashboard/owner`, `/dashboard/owner/properties`, `/dashboard/owner/enquiries`, `/dashboard/owner/enquiries?propertyId=test&tab=visits`, `/dashboard/broker/leads` redirect `307` unauthenticated; `/api/owner/enquiries`, `/api/owner/enquiries/fake-id`, `/api/broker/leads` reject `401`; `PATCH /api/owner/enquiries/fake-id` rejects `403` on both unauth and cross-origin CSRF; dev showroom `/design-system/showroom/owner-enquiry-experience` returns `404` in production).

### 4. Unsupported & Blocked Items (Reported Separately)
- **Unsupported Backend Capabilities:** In-app owner–buyer chat messaging, standalone owner notes CRUD, persistent `Enquiry.readAt`, owner-initiated standalone appointment creation, backend slot conflict detection, and live SMS/WhatsApp Business push delivery.
- **Blocked (Environment):** Live authenticated database end-to-end mutations against a hosted production DB and real field CrUX telemetry are out-of-scope for isolated local synthetic verification (external calls/WhatsApp/emails intentionally mocked / never sent to real buyers).
