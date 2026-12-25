# 16 — Desktop Responsive Validation

Validated across **6 desktop and office-laptop viewports** (`1920 × 1080`, `1600 × 900`, `1440 × 900`, `1366 × 768`, `1280 × 800`, and `1024 × 768`) in Playwright Pass 3:
- **`1920 × 1080` (`desktop/11-notifications-1920.png`):** Crisp `max-w-[1440px]` centered main column preventing ultra-wide eye-scan fatigue; sidebar locked at `252px` expanded (`72px` collapsed).
- **`1600 × 900` (`desktop/12-settings-1600.png`):** Clean 2-column settings layout (`232px` section nav + `820px` main form).
- **`1440 × 900` (`desktop/01`–`09`, `cross-module/15`–`16`):** All core working sidebar groups (`Workspace`, `Property Management`, `Business` including `₹25` Checkout & `Agency & Team`) sit cleanly above the fold; Notifications, Profile, Agency, Payments, Analytics, and Locked OS Nav maintain uniform `DashboardPageHeader`, card radii, and typography.
- **`1366 × 768` (`desktop/13-profile-1366.png`):** Standard Indian office laptop viewport — 2-column Broker Profile forms fit comfortably with `0` overflow and clear label/input breathing room.
- **`1280 × 800` (`cross-module/14-analytics-1280.png`):** Full 6-column property rankings table (`Inspect ↗` unclipped) + 4-column stacked Lead Source donut without label truncation.
- **`1024 × 768` (`tablet/17-settings-1024.png`):** 2-column settings grid fits cleanly beside the `252px` sidebar with zero clipping or overflow.
- **Zero overflows (`docOverflow: false`, `mainOverflow: false`) across all desktop captures.**
