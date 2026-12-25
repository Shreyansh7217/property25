# 06 — Contact Information Management (Phase 27)

## Design Principles

Contact credentials (primary email and mobile number) are security-sensitive identity anchors rather than ordinary profile text fields. Property25 separates display from verified mutation flows so unauthorized edits or silent account lockouts cannot occur.

## Email Address Management

- **Profile View (`/dashboard/profile`):** Displays the primary email with a real `VerificationStatusBadge` (`Verified` when `emailVerifiedAt` is non-null, `Not verified` otherwise). Unverified accounts receive an immediate `Verify email` button (`/verify-email`); all accounts have a `Change email` action linking to `/dashboard/settings#change-email`.
- **Security View (`/dashboard/settings#change-email`):**
  - Displays current verified email and verification state.
  - Provides a clean email change form backed by `POST /api/account/email` (rate-limited at 3 requests/hour server-side).
  - Clearly warns users before submission that confirming a new email ends existing sessions.
  - Handles all three real delivery responses honestly (`sent`, `dev_capture` local inbox notice, and unavailable email delivery notice).

## Mobile Number Management

- **Masking by Default:** Mobile numbers are displayed via `maskPhoneNumber` (from `src/components/auth/auth-inputs.tsx`, e.g., `+91 ••••• ••210`) across `AccountProfileSummary`, `ProfileEditor`, and `AccountSettings` to prevent shoulder-surfing exposure.
- **Verification Status:** Reflects actual `phoneVerifiedAt` from `User` (`Verified` vs. `Not verified`, or `Not added` when `phone === null`).
- **Dedicated Update & Verification Route:** Clicking `Add mobile`, `Update mobile`, or `Manage mobile` navigates directly to `/complete-profile` (upgraded in Prompt 26 with 6-slot OTP input, 60-second cooldown, paste support, and Viewer direct-save path when OTP is not required).

## Email Verification & Resend Flow (`/verify-email`)

- Token links carry `#token=...` in the URL fragment, which `AuthFlowForm` reads into React state and immediately removes from browser history via `window.history.replaceState`.
- When opened without a token, users can submit their email to `POST /api/auth/resend-verification`, transitioning cleanly into the neutral anti-enumeration `RecoveryConfirmation` panel.
