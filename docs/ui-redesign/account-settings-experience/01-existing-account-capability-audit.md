# 01 — Existing Account Capability Audit (Phase 27)

## Executive Summary

Before modifying any code in Prompt 27, the complete Property25 account backend, API surface, authentication providers, role authorization layer, and dashboard settings UI were audited directly from source (`src/modules/auth/account-service.ts`, `src/app/api/account/**`, `src/app/api/auth/**`, `src/app/dashboard/**`, `src/components/dashboard/**`, `src/components/notifications/**`).

## Verified Backend Capabilities vs. Unsupported Features

| Account Capability | Backend Status | Verified Source / Endpoint | UI Treatment in Phase 27 |
| --- | --- | --- | --- |
| Personal profile (`fullName`, `preferredCity`) | **Supported** | `PUT /api/account/profile` (`updateOwnProfile`) | Upgraded `ProfileEditor` with dirty-state tracking, Discard, `beforeunload` guard, and Burgundy Save Bar |
| Role-specific profile fields (`OWNER`, `BROKER`, `BUILDER`) | **Supported** | `PUT /api/account/profile` | Preserved all fields; added honest Builder verification-reset warning |
| Profile avatar image display (`avatarUrl`) | **Read-only (`avatarUrl` column)** | `getOwnAccount` selects `avatarUrl` | Renders real `AvatarImage` if present, otherwise Property25 initials `AvatarFallback`; **no fake upload dropzone** |
| Email address change with confirmation | **Supported** | `POST /api/account/email` (`requestEmailChange`) | Dedicated `#change-email` section with explicit session-invalidation notice |
| Mobile number add / update / OTP verification | **Supported** | `/complete-profile` (`POST /api/account/phone/*`) | Linked cleanly from Profile & Security via `Manage mobile` / `Update mobile` |
| Change password (`>= 12` non-space chars) | **Supported** | `PUT /api/account/password` (`changeAccountPassword`) | Upgraded with `PasswordInputField` visibility toggles + live `PasswordRequirementsChecklist` + `Sign in again` transition |
| Forgot password / Reset password / Verify email | **Supported** | `/api/auth/forgot-password`, `/reset-password`, `/verify-email`, `/resend-verification` | Upgraded with neutral `RecoveryConfirmation`, actionable `RecoveryErrorState`, and live `PasswordRequirementsChecklist` |
| Business verification (`BROKER` & `BUILDER`) | **Supported** | `POST /api/account/business-verification` | Integrated status badges, reviewer `decisionReason`, timestamps, and submit CTA |
| Active session list & single-session revocation | **Supported** | `GET /api/account/sessions`, `DELETE /api/account/sessions/[sessionId]` | Parsed UA devices (`Chrome on macOS`, `Safari on iOS`), current-session pinning, `AlertDialog` confirmation, sequential "Sign out other devices" |
| Core email notification toggles | **Supported** | `PUT /api/account/preferences` | Accessible `Switch` controls + locked `Always Active` security alerts row |
| Granular multi-channel notification console | **Supported** | `PUT /api/notifications/preferences` | Property25-themed 4-channel matrix (In-App, Email, SMS, WhatsApp), Digest Frequency, Locale, Quiet Hours (IST), and separate Marketing Consent |
| Account privacy & data footprint summary | **Supported** | `GET /api/account/privacy` (`getAccountPrivacySummary`) | Live read-only tabular Data Footprint cards + policy note + links to `/privacy-policy` & `/terms-and-conditions` |
| Account deactivation (soft lifecycle) | **Supported** | `POST /api/account/deactivate` (`deactivateOwnAccount`) | Password + checkbox + Radix `AlertDialog` final confirmation; preserves Admin self-deactivation lockout |
| Profile photo file upload endpoint | **Not supported** | No upload route under `/api/account/*` | Honestly omitted; initials avatar updates automatically from `fullName` |
| Two-factor authentication (TOTP / SMS 2FA) | **Not supported** | No 2FA schema or endpoints | Never fabricated; no fake toggle or "Security Score" |
| Passkeys / WebAuthn / Backup codes | **Not supported** | No WebAuthn endpoints | Never fabricated |
| Automated data archive export download | **Not supported** | `GET /api/account/privacy` returns summary DTO only | Honestly documented with link to `/contact` for formal privacy requests |
| Permanent hard account deletion | **Not supported** | Backend explicitly preserves listings & audit logs (`status: DEACTIVATED`) | Clearly distinguished from deactivation in `#deactivate` copy and confirmation dialog |
| Login/security history feed (`GET /api/account/activity`) | **Not supported** | `/api/account/activity` is `POST` user-interest telemetry (`SEARCH`, `ENQUIRY_INITIATED`) | Honestly omitted rather than fabricating fake login event rows |

## Legacy Defects Identified in Baseline Audit

1. **Hardcoded Legacy Blue & Theme Drift:** `profile-editor.tsx` and `account-settings.tsx` used hardcoded `hover:bg-[#1D4ED8]`, raw unstyled inputs, and `DashboardFrame` header had legacy `text-blue-200` on `bg-primary`.
2. **Unthemed Dashboard Account Routes:** `.property25-theme` was only applied on `(public)` routes, leaving `/dashboard/profile`, `/dashboard/settings`, `/dashboard/sessions`, and `/dashboard/settings/notifications` on the legacy `:root` compatibility theme.
3. **Raw User-Agent Dumps in Session Manager:** `session-manager.tsx` rendered raw `userAgent.slice(0, 110)` strings in a single cramped JSX block with plain `"Loading sessions…"` text and zero confirmation modal before revoking a session.
4. **Legacy Palette in Notification Preferences Console:** `notification-preferences-console.tsx` used raw `border-slate-200`, `bg-blue-50/70`, `text-brand-primary`, `font-heading`, raw checkboxes, and an overflowing desktop table on mobile.
5. **Missing Recovery Confirmation & Error Recovery Paths:** Submitting `/forgot-password` only showed an inline alert rather than a clear confirmation panel, and opening `/reset-password` without a valid token showed a dead-end warning banner without direct recovery CTAs.
