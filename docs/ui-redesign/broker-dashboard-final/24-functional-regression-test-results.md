# 24 — Functional Regression Test Results (Phase 35)

## 1. Automated Verification Summary

| Verification Suite / Gate | Scope | Command | Result |
| --- | --- | --- | --- |
| **TypeScript Type Check** | Full repository (`strict`) | `npm run typecheck` | **PASS** — `0` errors |
| **ESLint (`--max-warnings=0`)** | Full repository | `npm run lint` | **PASS** — `0` errors, `0` warnings |
| **Production Build (`Next.js 15.5.29`)** | All public, dashboard & API routes | `npm run build` | **PASS** — `29.3s`, `40/40` static pages, `103 kB` shared base JS |
| **Phase 35 Broker Final Suite** | Settings, Profile, Dedicated Notifications, Agency & Skeletons | `npx vitest run tests/phase35-broker-dashboard-final.test.tsx` | **PASS** — `4 / 4` tests |
| **Broker Targeted Regression Matrix** | Phases 29, 34, 34.1, 35, `broker-agency-ui`, `ui08` | `npx vitest run` (6 suites) | **PASS** — `36 / 36` tests |
| **Full Repository Regression Suite** | All `128` Vitest files (`930` total tests) | `npm test` | **`126` passed, `1` skipped, `1` pre-existing failed** (`926 / 927` runnable tests PASS — `99.89%`, duration `103.53s`) |
| **Live Production Security & Route Guards** | `next start` HTTP probe (`17` endpoints) | Production server curl suite | **PASS** — `17 / 17` verified |
| **12-Viewport Playwright Visual QA** | Desktop, Tablet, Mobile, Empty/Skeleton, Cross-module | `scratch/qa-phase35.mjs` | **PASS** — `26 / 26` PNGs, `0` overflows, `0` console/page errors, `0` broken images |

---

## 2. Phase 35 Unit & Integration Tests (`tests/phase35-broker-dashboard-final.test.tsx`)

All `4 / 4` assertions pass:
1. **Broker Settings Console:** Verifies `Alert Preferences`, `Privacy & Contact`, `Security & Access` navigation tabs, dirty-state detection (`Unsaved changes` + `Discard`), honest `"Property25 Product Announcements"` casing, zero fabricated MFA controls, and live `PUT /api/broker/settings` submission & error recovery.
2. **Broker Profile Editor:** Verifies `Personal & Brokerage Identity`, `Markets & RERA Registration`, `Public Broker Page & Contact Preference`, explicit `RERA Registration No. (Supplied)` labeling vs. verification state, styled `/broker/` handle preview without literal markdown backticks, dirty tracking, and `PUT /api/broker/profile` persistence.
3. **Dedicated Broker Notification Center:** Verifies `All` / `Unread` toggle, category pills mapped to real Prisma `NotificationType` enums (`ENQUIRY_RECEIVED`, `LEAD_ASSIGNED`, `SITE_VISIT_UPDATE`, `FOLLOW_UP_REMINDER`, `LISTING_MODERATION`, `SUBSCRIPTION_BILLING`, `AGENCY_UPDATE`), date grouping (`Today`, `Yesterday`, `Earlier`), safe internal links, mark-as-read API calls, and `NOTIFICATION_SYNC_EVENT` cross-shell dispatch.
4. **Unified Route Skeleton (`BrokerRouteSkeleton`):** Verifies `settings`, `form`, `detail`, and `list` loading variants render accessible `role="status"` / `aria-busy="true"` containers with `motion-reduce:animate-none`.

---

## 3. Broker & Platform Regression Suites Executed (`npm test`)

Key broker and commercial suites verified green in the full `npm test` run:
- `tests/phase29-broker-dashboard.test.tsx` — **PASS** (`9/9`)
- `tests/phase30-broker-lead-crm.test.tsx` — **PASS**
- `tests/phase31-broker-sales-workspace.test.tsx` — **PASS**
- `tests/phase32-broker-property-management.test.tsx` — **PASS**
- `tests/phase33-broker-commercial-workspace.test.tsx` — **PASS**
- `tests/phase34-broker-business-analytics.test.tsx` — **PASS** (`5/5`)
- `tests/phase34-1-broker-upcoming-features.test.tsx` — **PASS** (`6/6`)
- `tests/phase35-broker-dashboard-final.test.tsx` — **PASS** (`4/4`)
- `tests/broker-agency-ui.test.tsx` — **PASS** (`5/5`)
- `tests/feature-lock-management.test.tsx` — **PASS** (`10/10`)
- `tests/listing-payments-database.test.ts` — **PASS** (`63/63` — ₹25/₹49 commercial logic, verification, lead privacy & explicit Viewer/Lister authentication)
- `tests/owner-dashboard-ui.test.tsx` — **PASS** (confirming zero disruption to Owner Dashboard ahead of Prompt 36)
- `tests/ui01-homepage-redesign.test.tsx` through `tests/ui12-projects-developers.test.tsx` — **PASS** (confirming zero public marketplace regression)

---

## 4. Live Production Server HTTP Guard Results (`17 / 17` PASS)

Verified against a live `next start` production build:
- **Public Marketplace Routes (`3/3` → `200 OK`):** `/`, `/properties`, `/projects`
- **Protected Broker Pages (`10/10` → `307 Redirect` to login when unauthenticated):** `/dashboard/broker`, `/dashboard/broker/leads`, `/dashboard/broker/properties`, `/dashboard/broker/payments`, `/dashboard/broker/analytics`, `/dashboard/broker/settings`, `/dashboard/broker/profile`, `/dashboard/broker/notifications`, `/dashboard/broker/agency`, `/dashboard/broker/upcoming-features`
- **Protected Broker APIs (`3/3` → `401 Unauthorized` when unauthenticated):** `/api/broker/analytics`, `/api/broker/settings`, `/api/broker/profile`
- **Development-Only Showroom Gate (`1/1` → `404 Not Found` in production):** `/design-system/showroom/broker-dashboard-final`

---

## 5. Pre-Existing Unrelated Failure Disclosure

- **`tests/broker-agency.test.ts:884` (`Test H, I & J`):** `expect(analyticsJson.totals.periodViews).toBe(12)` received `0` (`viewsTotal` passed at `42`).
  - **Root Cause:** The legacy test file seeds an analytics view row with a hardcoded date (`2026-11-15`), which sits `31` days prior to `2026-12-16` and therefore falls outside the rolling 30-day window.
  - **Action Taken:** Intentionally untouched per strict repository preservation rules; verified completely unrelated to Phase 7 UI changes (`6/7` tests inside `tests/broker-agency.test.ts` pass, including all auth, agency creation, invitation honesty, RBAC, IDOR isolation, and CMS checks).
