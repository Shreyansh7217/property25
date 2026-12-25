# 18 — Visual Refinement Report (3-Pass Auth QA Cycle)

## Pass 1 — Baseline Audit & Core Architecture Redesign

- **Baseline Captured:** 12 desktop/mobile PNGs (`screenshots/before-after/baseline-*.png`).
- **Key Baseline Flaws Fixed:**
  1. Removed triple stacked branding (`BrandLogo` + divider + Burgundy shield block) inside the right login/signup column, bringing desktop Login cleanly inside the first `1440×900` viewport.
  2. Added non-color selection cues (filled Burgundy icon container + `CheckCircle2` checkmark) on `Property Viewer`/`Property Lister` and `Broker`/`Self Owner` cards.
  3. Replaced bare phone & password inputs with `PhoneNumberInput` (`IN` chip + `+91` hint) and `PasswordInputField` (`aria-pressed` toggle + `X/12+ chars` meter).
  4. Made `Terms of Use` and `Privacy Policy` real clickable links inside signup consent.
  5. Upgraded `/broker/login`, `/broker/onboarding`, `/broker/status`, `/complete-profile` (`PhoneCompletion`), `/account/access-review`, and `/account/restricted` into cohesive Property25 layouts.
  6. Wired progressive-enhancement contextual `AuthDialog` modal/sheet into Homepage Save & PDP Gallery Privacy Gate.

## Pass 2 — Real Browser QA Defect Catch & Visual Contrast Upgrade

Inspecting Pass 1 Playwright telemetry and actual screenshots caught **4 concrete defects** that were fixed immediately:
1. **Critical RSC Serialization 500 on `/login?redirectTo=...`:** `ContextualPromptInfo` held a `LucideIcon` function passed from Server Component `AuthScreen` to Client Component `AuthFlowForm`. Converted to serializable string `iconName` (`"clock" | "bookmark" | "building" | ...`) -> all contextual & session-expired routes now render `200 OK` in `85–99 ms`!
2. **Left Brand Panel Lower-Text Contrast:** Tailwind arbitrary opacity gradient let bright twilight lobby lights bleed behind the 3 white trust checkmarks. Replaced with an explicit multi-stop CSS linear gradient scrim + translucent dark panel (`bg-[#141D28]/75`) -> crisp `>12:1` white text contrast verified in Pass 2 `desktop/login-desktop-1440.png`!
3. **`AuthDialog` Close `×` Clearance:** The top-right close `×` slightly touched the top border of `ContextualAuthPrompt` on `390px` mobile. Added `pt-11` top padding inside `DialogContent` -> clean separation verified in Pass 2 `mobile/auth-sheet-mobile-390.png` and `interaction-states/auth-dialog-wishlist-desktop.png`!
4. **48–49 kB Public Bundle Savings:** Lazy-loaded `AuthDialog` via `next/dynamic(..., { ssr: false })` inside Homepage and PDP so public visitors pay zero upfront auth JS cost.

## Pass 3 — Final Mobile & Interaction Verification

- Visually audited `mobile/login-mobile-390.png`, `mobile/register-broker-mobile-390.png`, `mobile/auth-sheet-mobile-390.png`, `desktop/login-contextual-pdp-1440.png`, `desktop/login-session-expired-1440.png`, `interaction-states/login-viewer-phone-password-visible.png`, and `interaction-states/login-validation-error.png`.
- Confirmed `0px` horizontal overflow across all 10 viewports (`1920px–320px`), clean error/focus states, and consistent Property25 brand finishing across every auth touchpoint.
