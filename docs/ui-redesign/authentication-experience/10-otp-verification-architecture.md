# 10 — Existing OTP Verification Architecture & UI Upgrade

**Route:** `/complete-profile` (`src/app/(public)/complete-profile/page.tsx` -> `src/components/auth/phone-completion.tsx`)  
**Backend Implementation Preserved Untouched:** `src/modules/accounts/phone.ts`, `src/modules/accounts/brevo-sms.ts`

## 1. Verified Backend OTP Specification

- **Applicability:** Required (`requireOtp = true`) for Listers / non-Viewer accounts accessing restricted property media or locations; explicitly bypassed (`requireOtp = false`, `POST /api/account/phone/save`) for Property Viewers per published Privacy Policy.
- **SMS Providers:** Brevo Transactional SMS (default: 6-digit CSPRNG code, HMAC-SHA256 hashed with `AUTH_SECRET`, never logged or stored in plaintext) or Twilio Verify (`SMS_PROVIDER=TWILIO`).
- **Security Limits Preserved:**
  - Code length: `6` digits (Brevo); verification schema accepts 4–10 numeric digits.
  - Expiration: `600s` (`10 minutes`).
  - Resend cooldown: `60s` (`OTP_RESEND_WAIT`, HTTP `429`).
  - Rate limits: max `5` sends/hour per user & per phone; max `5` attempts per challenge; max `10` checks per `10 minutes`.
  - Atomic consumption in MongoDB transaction preventing replay (`OTP_USED`, HTTP `409`) and duplicate phone linking (`PHONE_IN_USE`, HTTP `409`).

## 2. Phase 26 UI & Interaction Upgrades (`PhoneCompletion`)

1. **Branded Centered Auth Surface:** Replaced bare `rounded-3xl` box with Property25's centered verification card, `Back to properties` navigation, signed-in user summary chip, and `Complete Profile & Mobile Verification` page title.
2. **Masked Verification Destination (`maskPhoneNumber`):** Displays `+91 ••••• ••210` (or international prefix + last 3 digits) instead of exposing the full phone number during code entry.
3. **Accessible 6-Slot `OtpInputGroup`:** Replaces raw text field with 6 discrete numeric slots supporting direct typing, full-code clipboard paste, `ArrowLeft`/`ArrowRight`/`Backspace` navigation, `inputMode="numeric"`, `autoComplete="one-time-code"`, and `320px`-safe fluid sizing.
4. **Wall-Clock 60-Second Resend Countdown:** Syncs against `Date.now() + 60_000` so countdown remains accurate even if the mobile browser is backgrounded while switching to the SMS app (`Resend code in 00:59`), also synced on server `429`.
5. **Safe Change Number & Stale-Challenge Protection:** `Change number` increments a monotonic `challengeEpochRef` (ignoring any in-flight responses from the previous challenge), clears `code`, and returns cleanly to the `PhoneNumberInput` step.
6. **Verified in Automated Tests:** `tests/phase26-authentication.test.tsx` tests both `requireOtp=true` (send, masked phone, 60s timer, 6-digit paste, invalid OTP alert, change-number reset) and `requireOtp=false` (Viewer save -> redirect). Live `/complete-profile` guest redirect to `/login?redirectTo=%2Fproperties` verified via Playwright (zero auth bypasses).
