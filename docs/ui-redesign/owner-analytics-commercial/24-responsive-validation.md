# 24 — Responsive Validation Report (11-Viewport Matrix)

**Tooling:** Headless Chromium via Playwright (`scratch/qa-phase39.mjs`) across all 11 mandatory viewport widths (`1920`, `1440`, `1366`, `1280`, `1024`, `820`, `768`, `430`, `390`, `360`, `320`) on `performance`, `payments`, and `tools` (`33/33` viewport matrix checks + `24` dedicated route/state captures).

## 1. 11-Viewport Overflow & Stability Summary

| Viewport Width | Category | Performance Overflow | Payments Overflow | Property Tools Overflow | Console / Page Errors |
| --- | --- | --- | --- | --- | --- |
| `1920 × 1080` | Wide Desktop | `0px` | `0px` | `0px` | `0` |
| `1440 × 900` | Standard Desktop | `0px` | `0px` | `0px` | `0` |
| `1366 × 768` | Laptop | `0px` | `0px` | `0px` | `0` |
| `1280 × 800` | Compact Desktop | `0px` | `0px` | `0px` | `0` |
| `1024 × 768` | Landscape Tablet | `0px` | `0px` | `0px` | `0` |
| `820 × 1180` | iPad Air Portrait | `0px` | `0px` | `0px` | `0` |
| `768 × 1024` | Portrait Tablet | `0px` | `0px` | `0px` | `0` |
| `430 × 932` | Large Phone | `0px` | `0px` | `0px` | `0` |
| `390 × 844` | Standard Phone | `0px` | `0px` | `0px` | `0` |
| `360 × 800` | Compact Android | `0px` | `0px` | `0px` | `0` |
| `320 × 720` | Minimum Phone | `0px` | `0px` | `0px` | `0` |

## 2. Responsive Breakpoint Fixes Verified in Pass 2 → Pass 3

1. **`1024px` Tablet Comparison Cards:** Raised `Property Performance Comparison` desktop table breakpoint from `md:` to `xl:` (`1280px`) so `1024px` tablet (with `244px` sidebar) renders spacious comparison cards with `View Performance` and `Enquiries` buttons 100% visible (`02-owner-performance-tablet-1024.png`).
2. **`320px` & `390px` KPI Trend Wrapping:** Replaced `truncate` with multi-line `leading-snug` wrapping on `Views (30d)` half-period trend delta so `+128 (+129%) vs prior 5d` displays completely without clipping at `320px` (`05-owner-performance-mobile-320.png`).
3. **Zero-Duplicate Mobile Payments Ledger:** Preserved `ListingPaymentHistory`'s `matchMedia("(max-width: 767px)")` switch so mobile renders purpose-built touch cards (`10-owner-payments-mobile-390.png`) instead of cramped horizontal tables.
4. **In-Frame Chart Inspection:** Chart hover/tap readout renders in an inline `aria-live="polite"` banner above the SVG, guaranteeing `0px` overflow even at `320px`.
