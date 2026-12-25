# 20 — Responsive Validation Matrix (11 Viewports, 24 Captures)

Validated via headless Chromium Playwright (`qa-phase37.mjs`) across all `11` required breakpoints (`1920`, `1440`, `1366`, `1280`, `1024`, `820`, `768`, `430`, `390`, `360`, `320`) plus `3` baseline captures (`27` total PNGs under `docs/ui-redesign/owner-property-management/screenshots/`).

| Viewport | Screenshot(s) | Doc / Main Overflow | Broken Images | Console / Page Errors | Verified Experience |
| --- | --- | :---: | :---: | :---: | --- |
| `1920 × 1080` | `desktop/08-inventory-1920.png` | `0` | `0` | `0` | Crisp 3-col property cards bounded cleanly inside `1440px` workspace |
| `1440 × 900` | `desktop/01`–`07`, `cockpit/11`–`13`, `editor-media/14`–`15` | `0` | `0` | `0` | Grid, Compact List, Action Menu, Pause AlertDialog, Empty, Error, Skeleton, Active & Changes Cockpit, Lightbox, Media Manager, Live Preview |
| `1366 × 768` | `desktop/09-inventory-1366.png` | `0` | `0` | `0` | Clean 3-col cards & full toolbar alignment |
| `1280 × 800` | `desktop/10-inventory-1280.png` | `0` | `0` | `0` | Comfortable desktop spacing without crowding |
| `1024 × 768` | `tablet/16-inventory-1024.png` | `0` | `0` | `0` | Persistent sidebar + 2-col photography grid |
| `820 × 1180` | `tablet/17-cockpit-820.png` | `0` | `0` | `0` | Clean cockpit hero, 2×2 approval steps, gallery & timeline |
| `768 × 1024` | `tablet/18-media-768.png` | `0` | `0` | `0` | 2-col media grid with accessible preview/cover/reorder buttons |
| `430 × 932` | `mobile/19-inventory-430.png` | `0` | `0` | `0` | Full-width property cards, 2×2 summary metrics, mobile filter trigger |
| `390 × 844` | `mobile/20`–`22` | `0` | `0` | `0` | Inventory, Bottom Filter Sheet, Active Cockpit all clean |
| `360 × 800` | `mobile/23-media-360.png` | `0` | `0` | `0` | Mobile dropzone, 1-col photo & floor plan cards, zero clipping |
| `320 × 720` | `mobile/24-inventory-320.png` | `0` | `0` | `0` | Minimum-width mobile verified cleanly with `48px` primary CTA |

**Aggregate Result:** **`24 / 24` PASS | `0` Overflows | `0` Broken Images | `0` Console Errors | `0` Page Errors**.
