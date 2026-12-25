# 01 — Existing Authentication Architecture Audit

**Phase:** Property25 Super Master Prompt 26/50 (Phase 6 — Premium Authentication Experience)  
**Scope:** Complete pre-redesign inspection of authentication routes, providers, APIs, sessions, RBAC, OTP verification, and middleware.

## 1. Core Authentication Provider & Credential Architecture

- **Primary Identity Store:** Prisma/PostgreSQL (`User`, `Profile`, `Session`, `BusinessVerification`) + MongoDB (`PhoneChallenge`, `EarlyAccessLead`, rate limits).
- **Password Security (`src/lib/auth/crypto.ts`, `src/validations/auth.ts`):**
  - Salted adaptive `scrypt` hashing (`passwordSchema` enforces `>= 12` non-space characters, max `128`).
  - Passwords are never persisted in browser storage or logged.
- **Session Architecture (`src/lib/auth/cookie.ts`, `src/lib/auth/session.ts`):**
  - HTTP-only, `SameSite=Lax`, environment-aware `Secure` cookie (`SESSION_COOKIE_NAME` / `bhumisetu_session`) storing opaque session tokens hashed server-side.
  - Persistent cookie expiry when `rememberMe: true`, session-scoped cookie otherwise.
  - Active sessions inspectable and revocable under `/dashboard/sessions`.
- **Social OAuth Provider (`src/lib/auth/firebase-client.ts`, `src/app/api/auth/firebase-google/route.ts`):**
  - Firebase Google Popup OAuth (`signInWithFirebaseGooglePopup`) verified server-side (`src/lib/auth/firebase-verify.ts`).
  - Enforces explicit `accountIntent` (`VIEWER` vs `LISTER`), `accountType` (`BROKER` / `OWNER` for new Listers), Viewer phone requirement, and `termsAccepted` on registration.

## 2. Actual Authentication Endpoints & Public Entry Routes

| Area | API Endpoint(s) | Public Route(s) |
| --- | --- | --- |
| **Sign In** | `POST /api/auth/login` | `/login`, `/broker/login` |
| **Register** | `POST /api/auth/register` | `/register` |
| **Google OAuth** | `POST /api/auth/firebase-google` | Integrated in `AuthFlowForm` & `AuthDialog` |
| **Sign Out & Session** | `POST /api/auth/logout`, `GET /api/auth/session` | `SignOutButton` in Header/Dashboards |
| **Email Verification** | `POST /api/auth/verify-email`, `POST /api/auth/resend-verification` | `/verify-email` |
| **Password Recovery** | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | `/forgot-password`, `/reset-password` |
| **Phone Save / OTP** | `POST /api/account/phone/save`, `/send`, `/verify` | `/complete-profile` (`PhoneCompletion`) |
| **Broker Onboarding / Status** | `POST /api/account/broker-application` | `/broker/onboarding`, `/broker/status` |
| **Account Holds** | Server-resolved via `resolveAccountDestination()` | `/account/access-review`, `/account/restricted` |

## 3. Route Protection & Media Gating (`src/middleware.ts`, `src/modules/auth/destination.ts`)

- `src/middleware.ts` rewrites `/images/properties/*` through `/api/protected-property-file` and blocks unauthenticated `/_next/image` proxy bypasses on protected property media (`403`).
- `resolveAccountDestination()` enforces strict server-side routing:
  - Suspended accounts -> `/account/restricted`
  - Admin/Moderator/Support roles -> `/admin`
  - Owner + Broker role conflict -> `/account/access-review`
  - Viewers (`BUYER`/`TENANT`) without mobile number -> `/complete-profile?next=...` (save phone without OTP)
  - Listers without verified phone accessing restricted media -> `/complete-profile?next=...` (SMS OTP required)
  - Brokers -> `/dashboard/broker` (auto-approved; pending/unsubmitted -> `/broker/onboarding` or `/broker/status`)
  - Owners -> `/dashboard/owner`; Builders -> `/dashboard/builder`.
- `safeRedirectPath()` rejects external URLs, protocol-relative `//`, backslashes, and encoded traversal (`%2f`, `%5c`).
