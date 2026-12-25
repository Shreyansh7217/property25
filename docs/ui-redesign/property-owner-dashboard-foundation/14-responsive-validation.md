# 14 — Responsive Validation Matrix (11 Viewports, 21 Pass 3 Captures)

Validated via headless Chromium Playwright (`qa-phase36.mjs`) across all `11` required breakpoints (`1920`, `1440`, `1366`, `1280`, `1024`, `820`, `768`, `430`, `390`, `360`, `320`) plus `2` legacy baseline captures (`23` total PNGs under `docs/ui-redesign/property-owner-dashboard-foundation/screenshots/`).

## 1. Pass 3 Final Verification Matrix

| Viewport | Screenshot(s) | Doc / Main Overflow | Broken Images | Console / Page Errors | Notes |
| --- | --- | :---: | :---: | :---: | --- |
| `1920 × 1080` | `desktop/05-owner-multi-1920.png` | `0` | `0` | `0` | Max-width `1440px` main canvas stays balanced without stretching |
| `1440 × 900` | `desktop/01`–`04`, `states/08`–`11` | `0` | `0` | `0` | 3-col multi-property grid, 1-property spotlight, 0-property onboarding, collapsed `72px` sidebar, Account & Property menus, Skeleton & Error states |
| `1366 × 768` | `desktop/06-owner-multi-1366.png` | `0` | `0` | `0` | Crisp 3-col property cards & 7/5 lower split |
| `1280 × 800` | `desktop/07-owner-multi-1280.png` | `0` | `0` | `0` | Comfortable spacing with persistent `244px` sidebar |
| `1024 × 768` | `tablet/12-owner-tablet-1024.png` | `0` | `0` | `0` | Persistent sidebar + 2-col property grid + stacked lower cards |
| `820 × 1180` | `tablet/13-owner-tablet-820.png` | `0` | `0` | `0` | Clean drawer trigger, 2-col property grid, 2×2 KPI cards |
| `768 × 1024` | `tablet/14-owner-tablet-768.png` | `0` | `0` | `0` | Single-property horizontal spotlight adapts gracefully |
| `430 × 932` | `mobile/15-owner-mobile-430.png` | `0` | `0` | `0` | Single-column full-width property cards, 2×2 KPI strip |
| `390 × 844` | `mobile/16`–`19` | `0` | `0` | `0` | Multi, Mobile `296px` Drawer, Single, and First-Time Empty all clean |
| `360 × 800` | `mobile/20-owner-mobile-360.png` | `0` | `0` | `0` | Zero horizontal clipping across chart, enquiries & performance rows |
| `320 × 720` | `mobile/21-owner-mobile-320.png` | `0` | `0` | `0` | Verified zero overflow at minimum mobile width; `48px` primary CTA |

**Pass 3 Aggregate Result:** **`21 / 21` PASS | `0` Overflows | `0` Broken Images | `0` Console Errors | `0` Page Errors**.
