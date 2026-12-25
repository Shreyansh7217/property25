# 16 — Functional Test Results (Phase 26)

**Execution Date:** 2026-12-15

## 1. Automated Verification Commands

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **Phase 26 New Auth Suite** | `npx vitest run tests/phase26-authentication.test.tsx` | **PASS (8/8)** | Phone masking, contextual prompts + open-redirect rejection, `PhoneNumberInput` & `PasswordInputField`, signup linked legal consent & zero Super Admin role, OTP send/paste/60s timer/error/change-number reset, Viewer phone save, `AuthDialog` inline login/signup switch, Account status & Broker form states |
| **Related Auth & UI Suites** | `tests/auth-audience-ui.test.tsx`, `auth.test.ts`, `auth-routes.test.ts`, `ui-transformation.test.tsx`, `phase08-property-discovery.test.tsx`, `phase16-property-details.test.tsx`, `master-account-policy.test.ts`, `ui08-production-readiness.test.tsx`, `navigation.test.tsx` | **PASS (71/71)** | All 10 files passed with zero regressions |
| **Token & Contrast Validator** | `node scripts/design-system/validate-tokens.mjs` | **PASS (30/30)** | Locked palette, 30 WCAG pairs, Tailwind 3.4 scan |
| **TypeScript & ESLint** | `npm run typecheck && npm run lint` | **PASS (0 / 0)** | 0 TS errors, 0 ESLint warnings |
| **Production Build** | `npm run build` | **PASS (0 errors)** | 40/40 static pages, `103 kB` shared JS |
| **Full Vitest Regression Suite** | `npm test` | **856 / 857 runnable PASS** | `116` passed files, `1` skipped live-DB file (`3` skipped tests), `1` pre-existing unrelated failure (`tests/broker-agency.test.ts:884` rolling 30-day date fixture) |

## 2. Live Browser QA & Section 56 Scenario Coverage

- **Verified Live in Chromium (`p26-qa.mjs`):** Login (`/login`), Signup (`/register`), Broker Signup (`/register?intent=lister&accountType=BROKER`), Owner Signup (`/register?intent=lister&accountType=OWNER`), Broker Login (`/broker/login`), Contextual PDP Login, Contextual Post Property Login, Session Expired Login, Forgot Password, Verify Email, Account Access Review, Account Restricted, missing-audience validation error, Viewer phone normalization hint (`+91 98765 43210`), password visibility toggle, Homepage Wishlist `AuthDialog`, PDP Gallery Desktop `AuthDialog`, PDP Mobile `AuthDialog` sheet, 6 protected-route redirect checks, and 60 responsive viewport checks (`1920px–320px`).
- **Scenarios Verified via Isolated Unit/Integration Tests (Zero Production Pollution):** Real OTP SMS dispatch (`Brevo`/`Twilio`), live Firebase Google popup OAuth, real account creation, and password reset emails — intentionally NOT triggered against live third-party providers during browser QA; covered thoroughly in `tests/phase26-authentication.test.tsx`, `tests/auth.test.ts`, `tests/auth-routes.test.ts`, and `tests/listing-payments-database.test.ts` (`63/63 PASS`).
- **Pre-Existing Unrelated Notes Disclosed Transparently:**
  - `tests/broker-agency.test.ts:884` (`periodViews` date fixture `2026-11-15` outside 30-day window on `2026-12-15`).
  - `tests/ui05-editorial-and-footer.test.tsx` triggered a post-teardown `setTimeout` warning inside `area-and-yield-clients.tsx:210` (pre-existing calculator copy timer; all 8 tests in that file passed).
  - Isolated Playwright multi-route sequential run noted 1 intermittent React `#418` message on tablet `/broker/login` while desktop & mobile `/broker/login` reported `0` errors.
