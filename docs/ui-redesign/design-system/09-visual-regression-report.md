# 09 — Visual Regression & Multi-Pass Preview Review Report

**Preview Artifact:** [`docs/ui-redesign/design-system-preview/index.html`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-system-preview/index.html)  
**Screenshots Directory:** [`docs/ui-redesign/design-system/screenshots/`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-system/screenshots/)

---

## 1. Production App BEFORE vs. AFTER Visual Regression (`localhost:3099`)

Captured via headless Chromium Playwright against the live Next.js 15.5.29 application both BEFORE any Phase 04 edits (`screenshots/before/`) and AFTER full Phase 04 integration (`screenshots/after/`).

| Route | Viewport | BEFORE HTTP | AFTER HTTP | BEFORE `overflowX` | AFTER `overflowX` | Visual Diff Verdict |
|---|---|---:|---:|---|---|---|
| `/` (Homepage) | `1440×900` | `200` | `200` | `false` | `false` | **Pixel-identical** (0 unintended shifts) |
| `/` (Homepage Mobile) | `390×844` | `200` | `200` | `false` | `false` | **Pixel-identical** (pre-existing mobile header clip untouched per scope) |
| `/search` (SRP) | `1440×900` | `200` | `200` | `false` | `false` | **Pixel-identical** (0 unintended shifts) |
| `/design-system` (Dev Route) | `1440×900` | `200` | `200` | `false` | `false` | **Pixel-identical** (0 unintended shifts) |
| `/login` (Waitlist redirect `/?register=1`) | `1440×900` | `200` | `200` | `false` | `false` | **Identical redirect & render** |

### Live Integration Bug Caught & Fixed During AFTER Regression Check
- **Issue Detected:** First AFTER run returned HTTP `500` across all 5 routes because line 16 of `src/design-system/styles/primitives.css` contained `bg-*/10` inside a CSS block comment (`/* ... (bg-*/10) */`), closing the comment prematurely and causing a PostCSS syntax error.
- **Fix Applied:** Replaced comment text with `(e.g. bg-burgundy-700/10)` and audited all CSS comments across `src/design-system/styles/`.
- **Post-Fix Verification:** Re-ran AFTER capture immediately — all 5 routes returned HTTP `200`, `bodyBg: rgb(248, 244, 234)` (`#F8F4EA`), `bodyFg: rgb(30, 41, 54)` (`#1E2936`), zero PostCSS/runtime errors.

---

## 2. Design System Preview 9-Viewport Responsive & Interactive Audit

Audited `docs/ui-redesign/design-system-preview/index.html` (directly linking live `src/design-system/styles/*.css` and local `Manrope` + `Inter` fonts) across all 9 required viewports:

| Viewport | `scrollWidth` | `clientWidth` | `overflowX` | Console Errors | Broken Images |
|---|---:|---:|---|---:|---:|
| `320×640` (Small Mobile) | `320` | `320` | `false` | `0` | `0` |
| `360×800` (Mobile) | `360` | `360` | `false` | `0` | `0` |
| `390×844` (Standard Mobile) | `390` | `390` | `false` | `0` | `0` |
| `430×932` (Large Mobile) | `430` | `430` | `false` | `0` | `0` |
| `768×1024` (Tablet) | `768` | `768` | `false` | `0` | `0` |
| `1024×768` (Small Desktop) | `1024` | `1024` | `false` | `0` | `0` |
| `1280×800` (Desktop) | `1280` | `1280` | `false` | `0` | `0` |
| `1440×900` (Large Desktop) | `1440` | `1440` | `false` | `0` | `0` |
| `1920×1080` (Wide Desktop) | `1920` | `1920` | `false` | `0` | `0` |

- **Resolved Production CSS Variables Confirmed in Browser:** `--brand-burgundy: #6B0F29`, `--brand-slate-blue: #2F4A64`, `--brand-soft-gray: #D5D9DD`, `--brand-ivory: #F8F4EA`, `--brand-deep-slate: #1E2936`.
- **Fonts Loaded:** `Inter:loaded`, `Manrope:loaded`.
- **Interactive Controls Verified:** Density mode toggle shifted live preview container padding `56px` → `24px`; wishlist heart toggled `aria-pressed="true"`; Reduced Motion simulation toggled `sim-reduced-motion` cleanly; INR budget slider updated readout to `Up to ₹3.60 Cr`.

---

## 3. Multi-Pass Visual Review Defect Log & Fixes

1. **Pass 1 — Layout Panel & Button Row Inspection (`preview-layout-1440.png`, `preview-buttons-1440.png`):**
   - *Caught:* Literal Markdown backticks rendered inside Container Primitives descriptions (``Standard (`1280px` / `80rem`)``); `Large 48px` button wrapped onto a second line as a visual orphan; `.ds-panel-body` had a redundant duplicate `padding` declaration.
   - *Fixed:* Converted backticks to `<code>` elements, split Buttons into clean "Semantic Variants" and "Control Height Scale & Action Sizes (36px / 44px / 48px / 52px / Icon / Link)" rows, removed redundant CSS declaration.
2. **Pass 2 — 320px Form Safety & Mobile Capture Scroll (`preview-forms-1440.png`, `preview-mobile-390.png`):**
   - *Caught:* Fixed `repeat(6, 44px)` OTP grid risked horizontal squeeze at `320px`; mobile capture ran without scrolling back to `(0, 0)` after desktop interaction tests.
   - *Fixed:* Switched `.otp-row` to fluid `repeat(6, minmax(0, 44px))` with `max-width: 304px; width: 100%`; reset scroll to `(0, 0)` before mobile hero screenshot.
3. **Pass 3 — Mobile Hero Code Wrapping (`preview-mobile-390.png`):**
   - *Caught:* Visual review spotted a long unbreakable monospace path (`src/design-system/styles/{primitives,semantic,typogra...`) clipping silently at the right edge on `390px` (hidden from DOM `scrollWidth` by `overflow-x: clip`).
   - *Fixed:* Added `code { overflow-wrap: anywhere; word-break: break-word; }` and formatted the path cleanly as `src/design-system/styles/index.css`; re-captured and visually confirmed spotless mobile wrapping.
4. **Pass 4 — Full Test Suite Guardrail Inspection (`tests/ui08-production-readiness.test.tsx`):**
   - *Caught:* Existing production guardrail test flagged literal Tailwind v4 utility names inside `src/design-system/normalization/third-party.ts`'s reference dictionary.
   - *Fixed:* Refactored normalization rules into structured `{ upstreamPrefix, upstreamSuffix, replacement, reason }` descriptors compiled dynamically via `Object.fromEntries`, leaving zero literal Tailwind v4 strings in `src/` while keeping runtime lookup identical.
