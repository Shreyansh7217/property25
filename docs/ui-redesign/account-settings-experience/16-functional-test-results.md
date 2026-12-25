# 16 — Functional Test Results (Phase 27)

## Automated Test & Quality Gate Summary

| Verification Gate | Command | Result | Details |
| --- | --- | --- | --- |
| TypeScript Check | `npm run typecheck` | **PASS** | `0` errors (`tsconfig.check.json`) |
| ESLint Check | `npm run lint` | **PASS** | `0` errors, `0` warnings (`--max-warnings=0`) |
| Production Build | `npm run build` | **PASS** | Next.js 15.5.29 compiled cleanly; 40/40 static pages generated |
| New Phase 27 Suite | `tests/phase27-account-settings.test.tsx` | **PASS (7/7)** | Profile dirty/discard/save/review, password change, privacy summary, deactivation `AlertDialog`, admin guard, parsed sessions + revoke `AlertDialog`, notification switches, recovery confirmation & missing-token error |
| Phase 26 Regression | `tests/phase26-authentication.test.tsx` | **PASS (8/8)** | Zero auth regressions, zero React controlled-input warnings |
| Notification UI Suite | `tests/notifications-prompt17-ui.test.tsx` | **PASS (4/4)** | Mandatory security lock, channel switches, save flow intact |
| UI Readiness Gate | `tests/ui08-production-readiness.test.tsx` | **PASS (7/7)** | Zero Tailwind v4 utilities, zero low-contrast `text-secondary` |
| Full Repository Suite | `npm test` | **863/864 PASS (117/118 runnable files, 3 skipped)** | Only 1 pre-existing unrelated fixture-date failure (`tests/broker-agency.test.ts:884`, hardcoded `2026-11-15` outside 30-day rolling window on `2026-12-15`) |

## Browser Functional & Guard Verification (Playwright Chromium)

| Scenario Verified | Environment | Outcome |
| --- | --- | --- |
| Unauthenticated `/dashboard/profile`, `/settings`, `/sessions`, `/settings/notifications` | Production (`next start -p 3091`) | All 4 redirected to `/login?redirectTo=%2Fdashboard` |
| Dev preview `/design-system/showroom/account` in production build | Production (`next start -p 3091`) | Returned **HTTP 404** |
| `/forgot-password` neutral confirmation flow (route intercepted) | Production (`next start -p 3091`) | Rendered `RecoveryConfirmation` without exposing account existence |
| `/reset-password` missing token & `#token=...` live checklist | Production (`next start -p 3091`) | Rendered `RecoveryErrorState` (missing token) and green `PasswordRequirementsChecklist` (valid-format token, hash scrubbed) |
| Profile dirty state (`Unsaved changes` + `Discard`) | Dev preview (`next dev -p 3092`) | Verified visually & functionally |
| Privacy summary (`GET /api/account/privacy` intercepted) | Dev preview (`next dev -p 3092`) | Rendered all 6 tabular Data Footprint cards & policy note |
| Account Deactivation & Session Revocation Radix `AlertDialog`s | Dev preview (`next dev -p 3092`) | Opened cleanly (`z-[55]`), trapped focus, closed on `Escape` |
| 10-Viewport Sweep (`1920px–320px` across 7 routes) | Prod + Dev | **70/70 checks passed with `0px` horizontal overflow**, `0` page errors |
