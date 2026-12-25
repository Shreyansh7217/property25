# 18 — Functional Test Results (Phase 28)

## Automated Build, Lint & Test Suite Verification

| Verification Gate | Command / File | Result | Details |
| --- | --- | --- | --- |
| TypeScript Check | `npm run typecheck` | **PASS** | `0` errors (`tsconfig.check.json`) |
| ESLint Check | `npm run lint` | **PASS** | `0` errors, `0` warnings (`--max-warnings=0`) |
| Production Build | `npm run build` | **PASS** | Next.js 15.5.29 compiled in `27.1s`, `40/40` static pages generated |
| New Phase 28 Suite | `tests/phase28-customer-account.test.tsx` | **PASS (6/6)** | Saved search chip parsing, chronological date grouping, unsafe URL stripping, `CustomerAccountOverview`, browser-local search history isolation, `SavedPropertiesView` filters/sort/remove/undo/unavailable items, `SavedSearchesManager` inline edit, `BuyerEnquiriesView` status filter & details modal, Notification Center ↔ Header Bell real-time unread sync |
| Phase 27 & 26 Regressions | `tests/phase27-account-settings.test.tsx`, `tests/phase26-authentication.test.tsx` | **PASS (15/15)** | Zero regressions across auth & account settings |
| CRM & Shortlist Regressions | `tests/crm-ui.test.tsx`, `tests/property-results-ui.test.tsx` | **PASS (9/9)** | Site visit cancellation & saved properties removal preserved 100% |
| Notification & Comparison Regressions | `tests/notifications-prompt17-ui.test.tsx`, `tests/ui13-property-comparison.test.tsx` | **PASS (15/15)** | Bell dropdown, notification center, preferences & comparison workspace preserved 100% |
| Policy & UI Readiness Regressions | `tests/master-account-policy.test.ts`, `tests/ui08-production-readiness.test.tsx` | **PASS (28/28)** | Account routing policy, contrast & Tailwind 3.4 compliance preserved 100% |
| Database Integration Suite | `tests/listing-payments-database.test.ts` | **PASS (63/63)** | Auth, verification, lead privacy & viewer/lister flows intact |
| Full Repository Suite | `npm test` | **869 / 870 PASS (118/119 runnable files, 3 skipped)** | Single pre-existing unrelated fixture-date failure (`tests/broker-agency.test.ts:884`, hardcoded `2026-11-15` outside 30-day rolling window) |

## Browser End-to-End & Guard Verification (Playwright Chromium)

| Scenario | Environment | Outcome |
| --- | --- | --- |
| Guest access to `/dashboard/buyer`, `/saved-properties`, `/enquiries`, `/notifications`, `/tenant` | Production (`next start -p 3091`) | All 5 redirected to `/login?redirectTo=%2Fdashboard` |
| Guest access to dev preview `/design-system/showroom/customer-account` | Production (`next start -p 3091`) | Returned **HTTP 404** |
| `/compare` rendering & 10-viewport sweep (`1920px–320px`) | Production (`next start -p 3091`) | `0px` overflow across all 10 viewports |
| Customer Overview, Saved Properties, Enquiries, Notification Center, Bell Dropdown, Saved Search Editor, Enquiry Details Dialog, Empty States | Dev preview (`next dev -p 3092`) | Pass 3: `errors: []`, `overflows: []` across all 10 viewports (`50/50` checks passed) |
