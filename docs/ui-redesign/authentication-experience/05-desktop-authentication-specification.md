# 05 — Desktop Authentication Specification (`1024px–1920px`)

**Implementation Files:** `src/components/auth/auth-layout.tsx`, `src/components/auth/auth-screen.tsx`, `src/app/(public)/broker/login/page.tsx`

## 1. Split-Screen Composition (`AuthPageLayout variant="split"`)

- **Outer Container:** `max-w-[1140px]` centered on Ivory Creme (`bg-section`), `rounded-2xl border border-border bg-surface shadow-card`, asymmetric two-column grid (`lg:grid-cols-[0.82fr_1.18fr]` — ~42% visual panel / 58% authentication workspace).
- **Left Architectural Panel (`AuthBrandPanel`):**
  - Authorized architectural photography (`/images/auth/auth-architecture.jpg`) rendered with `next/image` `priority`.
  - Multi-stop gradient scrim (`rgba(20,30,42,0.90)` -> `rgba(24,34,46,0.78)` -> `rgba(20,26,36,0.93)` -> `rgba(48,10,23,0.96)`) plus a frosted dark container (`bg-[#141D28]/75`) around the 3 factual platform trust points (Pass 2 refinement ensuring >12:1 text contrast over bright twilight lobby windows).
  - Compact white `BrandLogo`, warm Ivory eyebrow, `28–32px` Manrope headline (`Your next property opportunity starts here.` on login; `Discover. Connect. Move forward.` on register; `Manage client listings and enquiries in one place.` on Broker Login).
- **Right Authentication Workspace:**
  - Constrained cleanly to `max-w-[440px]` with `px-12 py-10` breathing room.
  - Eliminated baseline's redundant stacked right-column logo + shield header (~130px saved vertically), placing the complete Login form (`Welcome back`, Viewer/Lister selector, Email, Password, Remember Me + Forgot Password, Burgundy CTA, Google button) inside the first `1440×900` desktop viewport (`screenshots/desktop/login-first-viewport-1440.png`).

## 2. Centered Transactional Layout (`AuthPageLayout variant="centered"`)

- Used for `/complete-profile`, `/broker/onboarding`, `/broker/status`, `/account/access-review`, and `/account/restricted`.
- `max-w-[480px]` crisp white surface with explicit top-left `Back` breadcrumb link and clear single-column action hierarchy.

## 3. Desktop Contextual Modal (`AuthDialog`)

- `max-w-[464px]` focused white modal with `pt-11` close-button clearance, contextual Ivory banner, and live `AuthFlowForm` (zero decorative banner imagery inside the modal).
- Evidence: `screenshots/interaction-states/auth-dialog-wishlist-desktop.png`, `screenshots/interaction-states/auth-dialog-pdp-desktop.png`.
