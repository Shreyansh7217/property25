# 14 — Security and Privacy Findings (Phase 27)

## Security Controls Verified & Preserved

1. **Strict Route Protection (Zero Auth Bypass):**
   - Verified in production `next start` that `/dashboard/profile`, `/dashboard/settings`, `/dashboard/sessions`, and `/dashboard/settings/notifications` all enforce server-side authentication and redirect guests to `/login?redirectTo=%2Fdashboard`.
   - Verified dev-only QA route `/design-system/showroom/account` returns **HTTP 404** in production (`NODE_ENV === "production"`).
2. **Anti-Enumeration Recovery UX:**
   - `/forgot-password` and `/verify-email` resend flows display strictly neutral confirmation wording (*"If an eligible account exists for this email, reset instructions will be sent."*) — never disclosing whether an email address is registered.
3. **URL Fragment Token Scrubbing:**
   - `/reset-password` and `/verify-email` read `#token=...` from the URL hash (preventing server access-log leakage) and immediately strip the fragment via `window.history.replaceState`.
4. **Session Invalidation Transparency:**
   - Both Change Password (`PUT /api/account/password`) and Change Email (`POST /api/account/email`) explicitly warn the user that active sessions end upon completion; password success clears password state in memory and prompts re-authentication via `/login`.
5. **Re-Authentication & Final Confirmation for Destructive Actions:**
   - Account deactivation requires current password + confirmation checkbox + final Radix `AlertDialog` confirmation before invoking `POST /api/account/deactivate` (rate-limited at 5 requests/hour + same-origin CSRF check).
   - Single-session and bulk other-device revocations require explicit `AlertDialog` confirmation before calling `DELETE /api/account/sessions/[sessionId]`.
   - Admin and Super Admin self-deactivation remains blocked both in UI and server service.
6. **Mandatory Security Alerts Lock:**
   - Security alerts (`Account security alerts` in `AccountSettings` and `Account Security, Verification & Legal Alerts` in `NotificationPreferencesConsole`) cannot be toggled off (`disabled` switch + `Always Active` badge + server-side lock).
7. **Contact Privacy & Data Minimization:**
   - Mobile numbers render masked (`+91 ••••• ••210`) in account summary and security overview surfaces.
   - Marketing opt-in (`Optional Product Updates & Market Insights`) is explicitly decoupled from transactional alerts and defaults to opt-in consent.
   - Zero credentials, reset tokens, or passwords are stored in `localStorage` or `sessionStorage`.

## Non-Fabrication Security Honesty

- Confirmed no TOTP/SMS 2FA, passkey, security score, bulk archive download, or hard-delete endpoints exist in the backend; none were faked in UI.
- Confirmed zero real emails, OTPs, account modifications, session revocations, or deactivations were sent during QA (all browser QA mutations were intercepted safely via Playwright `page.route` and unit tests via mocked `fetch`).
