# 23 — Functional Regression Test Results (Phase 37)

## 1. Automated Verification Matrix

| Verification Gate | Command / Scope | Result |
| --- | --- | --- |
| **TypeScript Strict Check** | `npm run typecheck` | **PASS** — `0` errors |
| **ESLint (`--max-warnings=0`)** | `npm run lint` | **PASS** — `0` errors, `0` warnings |
| **Production Build (`Next.js 15.5.29`)** | `npm run build` | **PASS** — `31.3s`, `40/40` static pages, `103 kB` shared JS |
| **Phase 37 Owner Property Management Suite** | `tests/phase37-owner-property-management.test.tsx` | **PASS** — `4 / 4` tests |
| **Phase 36 Owner Foundation Suite** | `tests/phase36-owner-dashboard-foundation.test.tsx` | **PASS** — `4 / 4` tests |
| **Legacy Owner Dashboard UI Suite** | `tests/owner-dashboard-ui.test.tsx` | **PASS** — `4 / 4` tests |
| **Post Property Wizard Suite** | `tests/phase24-post-property.test.tsx` | **PASS** — `8 / 8` tests |
| **UI-08 Contrast, Branding & Security Guard** | `tests/ui08-production-readiness.test.tsx` | **PASS** — `7 / 7` tests |
| **Broker Property Management Regression** | `tests/phase32-broker-property-management.test.tsx` | **PASS** — `8 / 8` tests |
| **Full Repository Regression Suite** | `npm test` (`130` files, `938` tests) + clean re-run of 2 CPU-contention UI suites (`phase26`, `ui-component-library` `18/18` PASS) | **`128` passed, `1` skipped, `1` pre-existing failed** (`934 / 935` runnable tests PASS — `99.89%`) |
| **Live Production Security & Route Guards** | `next start` HTTP probe (`16` endpoints) | **PASS** — `16 / 16` verified |
| **Playwright 11-Viewport Visual QA** | `qa-phase37.mjs` (`1920px` → `320px`) | **PASS** — `24 / 24` captures, `0` overflows, `0` broken images, `0` console/page errors |

---

## 2. Live Production HTTP Guards Verified (`16 / 16` PASS)
- **Public Marketplace (`200 OK`):** `/`, `/properties`, `/projects`
- **Protected Owner Property Routes (`307 Redirect`):** `/dashboard/owner`, `/dashboard/owner/properties`, `/dashboard/owner/properties/new`, `/dashboard/owner/properties/sample-id`, `/dashboard/owner/properties/sample-id/edit`, `/dashboard/owner/properties/sample-id/preview`, `/dashboard/owner/properties/sample-id/analytics`
- **Protected Broker Routes (`307 Redirect`):** `/dashboard/broker`, `/dashboard/broker/properties`
- **Protected APIs (`401 Unauthorized`):** `/api/account/properties`, `/api/owner/overview`, `/api/owner/enquiries`
- **Dev-Only Showroom Gate (`404 Not Found` in prod):** `/design-system/showroom/owner-property-management`

---

## 3. Pre-Existing Unrelated Failure Disclosure
- **`tests/broker-agency.test.ts:884` (`Test H, I & J`):** Hardcodes `2026-11-15` analytics seed date falling outside the rolling 30-day window on `2026-12-17` (`periodViews` expects `12`, gets `0`). Pre-dates Phases 7 & 8; intentionally untouched per repository preservation rules.
