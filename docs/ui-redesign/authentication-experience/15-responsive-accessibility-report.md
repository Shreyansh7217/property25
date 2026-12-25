# 15 — Responsive & Accessibility Report (WCAG 2.2 AA)

## 1. 10-Viewport Responsive Sweep (`60 / 60` Route Checks = `0px` Overflow)

Tested routes: `/login`, `/register`, `/register?intent=lister&accountType=BROKER`, `/broker/login`, `/forgot-password`, `/account/access-review`.

| Viewport Width | Device Class | Max Horizontal Overflow | Failing Routes | Status |
| --- | --- | --- | --- | --- |
| `1920px` | Wide Desktop | `0px` | None | PASS |
| `1440px` | Standard Desktop | `0px` | None | PASS |
| `1280px` | Laptop Desktop | `0px` | None | PASS |
| `1024px` | Landscape Tablet | `0px` | None | PASS |
| `820px` | iPad Portrait | `0px` | None | PASS |
| `768px` | Tablet Portrait | `0px` | None | PASS |
| `430px` | Large Mobile | `0px` | None | PASS |
| `390px` | Standard Mobile | `0px` | None | PASS |
| `360px` | Compact Android | `0px` | None | PASS |
| `320px` | Small Mobile Minimum | `0px` | None | PASS |

## 2. WCAG 2.2 AA Accessibility Verification

- **Contrast (`validate-tokens.mjs`):** **30 / 30** color pairs PASS (Deep Slate `#1E2936` on White `14.73:1`, Burgundy Primary Button `12.17:1`, Focus indicator `12.17:1`, Input boundary `3.98:1`). Left architectural brand panel upgraded in Pass 2 with multi-stop dark scrim + frosted container ensuring `>12:1` white text contrast over bright twilight lobby windows.
- **Non-Color Selection Indicators:** Both `Property Viewer`/`Property Lister` cards (`aria-pressed`) and `Broker`/`Self Owner` radio cards (`role="radiogroup"`, `aria-checked`) combine Burgundy borders, filled icon badges, and `CheckCircle2` checkmarks vs empty circles — never relying on color alone.
- **Keyboard, Screen Reader & Autofill Support:**
  - Every input binds an explicit `<label htmlFor="...">` with accurate `type`, `inputMode`, and `autoComplete` (`name`, `email`, `tel`, `current-password`, `new-password`, `one-time-code`).
  - Password visibility toggle exposes `aria-label` (`Show password`/`Hide password`) and `aria-pressed`.
  - Validation errors render in `Alert tone="error"` (`role="alert"`); OTP resend countdown uses `aria-live="polite"`.
  - `AuthDialog` traps keyboard focus via Radix Dialog and closes cleanly on `Escape` or accessible close button (`pt-11` clearance prevents overlap with contextual prompts).
  - Single `<h1>` verified across all 12 desktop, 3 tablet, and 5 mobile auth pages (`h1Count === 1`).
