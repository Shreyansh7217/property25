# 06 — Mobile Authentication Specification (`320px–767px`)

## 1. Mobile-First Design Principles Implemented

- **Zero Desktop Split-Image Bloat:** `AuthBrandPanel` hides cleanly on `< 1024px` (`hidden lg:flex`), opening immediately into the focused white authentication surface inside `px-4 py-5` -> `px-5 py-6` horizontal ergonomics.
- **Touch Target & Input Ergonomics:**
  - All inputs (`Email`, `Password`, `PhoneNumberInput`, `Full name`, broker business fields) are `h-12` (`48px` height, `15px` legible font size to avoid iOS zoom).
  - Primary submit button (`Sign in securely`, `Create account`, `Verify & continue`) and Google OAuth button are full-width `h-12` (`48px`).
  - Role cards stack into a single column below `380px` (`grid-cols-1 min-[380px]:grid-cols-2`) ensuring zero text clipping down to `320px`.
- **Keyboard & Autofill Ergonomics:**
  - `PhoneNumberInput` sets `type="tel"` + `inputMode="tel"` + `autoComplete="tel"`.
  - `Email` sets `type="email"` + `autoComplete="email"`.
  - `PasswordInputField` sets `autoComplete="current-password"` / `"new-password"` and supports password managers & paste.
  - `OtpInputGroup` sets `inputMode="numeric"`, `pattern="[0-9]*"`, and `autoComplete="one-time-code"` on digit 1 with fluid `minmax(0, 44px)` columns safe down to `320px`.
- **Mobile Contextual Sheet (`AuthDialog`):**
  - Rounded top sheet (`rounded-t-2xl`), scrollable up to `max-h-[92dvh]`, safe-area bottom inset (`pb-[max(1.5rem,env(safe-area-inset-bottom))]`), `pt-11` close-button clearance (`screenshots/mobile/auth-sheet-mobile-390.png`).

## 2. Mobile Visual Verification

- Verified `0px` horizontal overflow across `430px`, `390px`, `360px`, and `320px` on all 6 auth routes (`screenshots/mobile/login-mobile-390.png`, `register-mobile-390.png`, `register-broker-mobile-390.png`, `broker-login-mobile-390.png`, `account-access-review-mobile-390.png`, `auth-sheet-mobile-390.png`).
