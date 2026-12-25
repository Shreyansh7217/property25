# 07 — Login Implementation (`/login` & `/broker/login`)

**Files Modified / Created:**
- `src/components/auth/auth-screen.tsx`
- `src/components/auth/auth-flow-form.tsx`
- `src/components/auth/auth-layout.tsx`
- `src/components/auth/auth-inputs.tsx`
- `src/app/(public)/broker/login/page.tsx`

## 1. Login Experience Architecture

1. **Contextual Banner (`ContextualAuthPrompt`):** Surfaces an honest, serializable Ivory Creme or Warning callout whenever the user arrived via a protected redirect (`/property/...`, `/post-property`, `/broker/...`, `/dashboard/owner`, `/dashboard/support`, `/search`) or expired session (`?reason=session_expired` / `?expired=1`).
2. **Explicit Audience Choice (`Property Viewer` vs `Property Lister`):**
   - Rendered cleanly above credentials with non-color selection cues (filled Burgundy icon container + `CheckCircle2` indicator + `aria-pressed`).
   - Selecting `Property Viewer` dynamically reveals `PhoneNumberInput` (`required`, with `IN` prefix badge and live `+91` normalization cue) and honest note: *"No mobile OTP is required for Property Viewers."*
   - Selecting `Property Lister` updates guidance to *"Sign in with your existing Broker or Self Owner account to open your listing dashboard."*
   - Switching preserves entered email/phone and updates the `Create an account` link query string (`?intent=viewer|lister`).
3. **Credential Controls:**
   - `Email address` (`h-12`, `type="email"`, `autoComplete="email"`).
   - `Password` (`PasswordInputField`, `h-12`, `autoComplete="current-password"`, accessible `Show password`/`Hide password` button with `aria-pressed`).
   - Inline `Keep me signed in on this device` checkbox paired on the same row with `Forgot password?` (`/forgot-password`).
4. **Submission, Pending Feedback & Google OAuth:**
   - Connects untouched to `POST /api/auth/login` and `POST /api/auth/firebase-google`.
   - Prevents duplicate submissions (`working || googleWorking`), shows inline spinner (`Please wait…`), triggers `startNavigationProgress()` on confirmed redirect, and displays server errors inside `Alert tone="error"` (`role="alert"`) while preserving entered values.
5. **Broker Partner Login (`/broker/login`):**
   - Upgraded to the full Property25 split-screen `AuthPageLayout` with broker-specific brand messaging (`₹25 per listing (min 5)`, auto-approved broker access), deduplicated `<title>` (`Broker Login | property25`), preselected `Property Lister` intent, and structured partner links.
