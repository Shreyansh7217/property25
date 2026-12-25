# 02 — Account Route and Permission Matrix (Phase 27)

## Public Recovery & Verification Routes

| Route | Auth Requirement | Server Guard Behavior | Backend Endpoints Used | SEO / Robots |
| --- | --- | --- | --- | --- |
| `/forgot-password` | Public (unauthenticated or authenticated) | `force-dynamic`, renders `AuthScreen mode="forgot-password"` | `POST /api/auth/forgot-password` | `noindex, nofollow` |
| `/reset-password` | Public with one-time URL fragment `#token=...` | Reads token from `window.location.hash` & immediately strips fragment via `history.replaceState` | `POST /api/auth/reset-password` | `noindex, nofollow` |
| `/verify-email` | Public with `#token=...` or email resend | Strips fragment token on read; supports both verification and resend | `POST /api/auth/verify-email`, `POST /api/auth/resend-verification` | `noindex, nofollow` |
| `/complete-profile` | Authenticated | Redirects guests to `/login`; verifies or saves mobile number | `POST /api/account/phone/save`, `/send`, `/verify` | `noindex, nofollow` |

## Authenticated Account Settings Routes

| Route | Auth Guard (Verified in Prod Build) | Authorized Roles | Read/Write APIs | Scoped Design System |
| --- | --- | --- | --- | --- |
| `/dashboard/profile` | Redirects unauthenticated to `/login?redirectTo=%2Fdashboard` | All active authenticated roles (`BUYER`, `TENANT`, `OWNER`, `BROKER`, `BUILDER`, `AGENCY_ADMIN`, `ADMIN`, `SUPER_ADMIN`) | `getOwnAccount` (SSR), `PUT /api/account/profile`, `POST /api/account/business-verification` | `.property25-theme` via `AccountSettingsLayout` |
| `/dashboard/settings` | Redirects unauthenticated to `/login?redirectTo=%2Fdashboard` | All active authenticated roles (Admin/Super Admin blocked from self-deactivation both in UI and server) | `getOwnAccount` (SSR), `PUT /api/account/preferences`, `POST /api/account/email`, `PUT /api/account/password`, `GET /api/account/privacy`, `POST /api/account/deactivate` | `.property25-theme` via `AccountSettingsLayout` |
| `/dashboard/sessions` | Redirects unauthenticated to `/login?redirectTo=%2Fdashboard` | All active authenticated roles (strictly scoped to `actor.userId`) | `GET /api/account/sessions`, `DELETE /api/account/sessions/[sessionId]` | `.property25-theme` via `AccountSettingsLayout` |
| `/dashboard/settings/notifications` | Redirects unauthenticated to `/login?redirectTo=%2Fdashboard` | All active authenticated roles | `getUserNotificationPreferences` (SSR), `PUT /api/notifications/preferences` | `.property25-theme` via `AccountSettingsLayout` |

## Role-Specific Operational Profile Routes (Preserved for Phases 29–42)

| Route | Access Control | Relationship to Phase 27 |
| --- | --- | --- |
| `/dashboard/owner/profile` & `/dashboard/owner/settings` | Feature flag `owner_dashboard` + `OWNER` authorization | Linked cleanly from `AccountSettingsLayout` role shortcut when `accountType === "OWNER"` |
| `/dashboard/broker/profile`, `/broker/settings`, `/broker/verification` | `BROKER` authorization | Linked cleanly from `AccountSettingsLayout` role shortcut when `accountType === "BROKER"` |
| `/dashboard/builder/profile` | Feature flag `builder_dashboard` + `BUILDER` authorization | Linked cleanly from `AccountSettingsLayout` role shortcut when `accountType === "BUILDER"` |
| `/design-system/showroom/account` | Strictly `NODE_ENV === "development"` — returns **HTTP 404** in production build | Dev-only QA preview harness for inspecting authenticated components without weakening auth |

## Production Guard Verification Results

Verified live against compiled production `next start -p 3091`:
- `GET /dashboard/profile` → `http://localhost:3091/login?redirectTo=%2Fdashboard`
- `GET /dashboard/settings` → `http://localhost:3091/login?redirectTo=%2Fdashboard`
- `GET /dashboard/sessions` → `http://localhost:3091/login?redirectTo=%2Fdashboard`
- `GET /dashboard/settings/notifications` → `http://localhost:3091/login?redirectTo=%2Fdashboard`
- `GET /design-system/showroom/account` → **HTTP 404**
