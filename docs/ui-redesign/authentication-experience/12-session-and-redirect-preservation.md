# 12 — Session & Redirect Preservation Report

## 1. Session Lifecycle & Hydration Integrity

- **Server-Side Session Resolution (`getCurrentActor` / `getCachedCurrentActor`):**
  - Authenticated visitors visiting `/login` or `/register` are redirected cleanly server-side via `getAccountDestination(actor, redirectTo)` before rendering guest forms — zero flash of guest controls.
  - Guest header (`HeaderAccountMenu`) displays `Log in`, `Register`, and `Broker Partner Sign In`; authenticated header resolves exact role badge (`Property Owner`, `Verified Broker`, `Developer Workspace`, `Buyer Account`, `Super Admin`) and workspace shortcuts (`tests/navigation.test.tsx` — 7/7 PASS).
- **Session Expiration Feedback:**
  - Navigating to `/login?reason=session_expired&redirectTo=...` (or `?expired=1`) renders an accessible warning callout (`role="alert"`) informing the user their session expired and preserving their return path (`screenshots/desktop/login-session-expired-1440.png`).
- **Logout Preservation:** `SignOutButton` -> `POST /api/auth/logout` -> `clearAuthCookie()` remains untouched.

## 2. Open Redirect & Protected Route Verification

Verified live in Playwright (`screenshots/qa-report.json`) and unit tests (`tests/phase26-authentication.test.tsx`, `tests/master-account-policy.test.ts`):
- **Open Redirect Rejection (`safeRedirectPath`):**
  - `https://evil.example/phish` -> rejected -> `/dashboard`
  - `//evil.example/phish` -> rejected -> `/dashboard`
  - `/%2fevil.example` -> rejected -> `/dashboard`
  - `/property/sample-home` -> accepted -> `/property/sample-home`
- **Protected Route Enforcement (Unauthenticated Guest Sweep):**
  - `/complete-profile` -> redirected to `/login?redirectTo=%2Fproperties`
  - `/broker/onboarding` -> redirected to `/login?redirectTo=%2Fbroker%2Fonboarding`
  - `/broker/status` -> redirected to `/login?redirectTo=%2Fbroker%2Fstatus`
  - `/dashboard/owner` -> redirected to `/login?redirectTo=%2Fdashboard`
  - `/dashboard/broker` -> redirected to `/login?redirectTo=%2Fdashboard`
  - `/admin` -> gated by `AdminAccessNotice` (zero admin data leaked).
