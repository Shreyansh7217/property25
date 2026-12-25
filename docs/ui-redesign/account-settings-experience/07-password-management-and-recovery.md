# 07 — Password Management and Recovery (Phase 27)

## Backend Policy Alignment (`src/validations/auth.ts`)

Every password control across Change Password (`/dashboard/settings#password`), Reset Password (`/reset-password`), and Registration (`/register`) now shares `evaluatePasswordPolicy` and `PasswordRequirementsChecklist`, matching the exact server Zod rules without fabricating unsupported complexity criteria:
1. Minimum 12 characters (`min(12)`)
2. Minimum 12 non-space characters (`trim().length >= 12`)
3. Maximum 128 characters (`max(128)`)
4. Password confirmation exact match (`password === confirmPassword`)

## Change Password (`/dashboard/settings#password`)

- Upgraded raw `<input type="password">` controls to Property25 `PasswordInputField` with accessible show/hide visibility toggle (`aria-pressed`) and live `X/12+ chars` meter.
- Added live `PasswordRequirementsChecklist` beneath the inputs.
- Explicitly notifies users before submission: *"All active sessions end immediately after password update."*
- Includes direct `Forgot password?` link (`/forgot-password`) and `Manage active sessions` shortcut (`/dashboard/sessions`).
- On success (`PUT /api/account/password` returning `signInRequired: true`), clears all password state in memory and replaces the form with a clear confirmation card and `Sign in again` (`/login`) CTA.

## Forgot Password (`/forgot-password`)

- Upgraded `AuthFlowForm` (`mode="forgot-password"`) with a dedicated `RecoveryConfirmation` card upon submission (`POST /api/auth/forgot-password`):
  - Displays neutral anti-enumeration copy (*"If an eligible account exists for this email, reset instructions will be sent."*) so attackers cannot probe registered emails.
  - Shows honest delivery status (inbox notice, local `/dev-mail` capture link in dev, or explicit non-configured notice).
  - Provides `Return to sign in` (`/login`) and `Try another email` actions, and suppresses duplicate footer sign-in links.

## Reset Password (`/reset-password`)

- **Valid Token Present (`#token=...`):** Fragment token is captured into state and immediately scrubbed from `window.location.hash`; renders `New password`, `Confirm password`, live `PasswordRequirementsChecklist`, and Burgundy `Set new password` CTA. Upon completion, displays a dedicated `Password updated` card explaining that previous sessions were signed out and routes cleanly to `/login`.
- **Missing, Invalid, or Expired Token:** Renders an actionable `RecoveryErrorState` card with three clear next steps: `Request a new reset link` (`/forgot-password`), `Return to sign in` (`/login`), and `Contact support` (`/contact`).

## Visual Evidence

- Forgot Password Before/After: `screenshots/before-after/before-forgot-password-desktop.png` → `screenshots/before-after/after-forgot-password-desktop.png`
- Recovery Confirmation State: `screenshots/interaction-states/forgot-password-confirmation.png`
- Reset Password Error State (Desktop & Mobile): `screenshots/before-after/after-reset-password-error-desktop.png`, `screenshots/before-after/after-reset-password-mobile.png`
- Reset Password Live Checklist: `screenshots/interaction-states/reset-password-checklist.png`
