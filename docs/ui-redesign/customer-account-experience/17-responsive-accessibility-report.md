# 17 — Responsive and Accessibility Report (Phase 28)

## 10-Viewport Zero-Overflow Sweep (Section 66 Matrix)

Tested via Playwright Chromium at all 10 mandated widths (`1920`, `1440`, `1280`, `1024`, `820`, `768`, `430`, `390`, `360`, `320` px) verifying `scrollWidth <= clientWidth`:

| Route / View | Viewports Tested | Overflow Violations (`> 1px`) | Pass Status |
| --- | --- | --- | --- |
| `/compare` (Production `next start`) | 10 (`1920px–320px`) | `0` | PASS |
| Customer Account Overview (`CustomerAccountOverview`) | 10 (`1920px–320px`) | `0` | PASS |
| Saved Properties & Saved Searches (`SavedPropertiesView`) | 10 (`1920px–320px`) | `0` | PASS |
| My Enquiries & Site Visits (`BuyerEnquiriesView`) | 10 (`1920px–320px`) | `0` | PASS |
| Notification Center (`NotificationCenterWorkspace`) | 10 (`1920px–320px`) | `0` | PASS |
| **Total** | **50 viewport checks** | **`0` overflows** | **100% PASS** |

## WCAG 2.2 AA Accessibility Checklist

- **Semantic Navigation & Landmarks:** `CustomerAccountLayout` exposes `<nav aria-label="Customer account sections">` with `aria-current="page"` on the active section and a single `<h1>` per route.
- **Filter Groups & Toggle States:** Purpose, Category, Status, View Mode, and Notification Read-State button groups expose `role="group"`, descriptive `aria-label`s, and `aria-pressed` states.
- **Accessible Cards & Controls:** `PropertyCard` maintains non-nested interactive controls (separate link and heart button with explicit `aria-label="Remove [Title] from saved properties"`).
- **Non-Color Status Indicators:** Unread notifications combine an icon dot, `"Unread"` text badge, and subtle tint; enquiry & site visit statuses pair clear text labels with semantic badges.
- **Keyboard & Focus Management:** Radix `Dialog` (`Enquiry Details`, `SavedPropertiesControl`) traps focus cleanly and closes on `Escape`; `GlobalNotificationBell` supports `Escape` and outside-click dismissal; `.property25-theme` maintains high-contrast Burgundy `:focus-visible` outlines.
- **Touch Targets:** Mobile navigation buttons (`min-h-[42px]`), action controls, and shortlist items provide comfortable tap areas across `390px` and `320px` screens.
- **Hydration & Live Regions:** `role="status"` announces undo removals; `role="alert"` announces API errors; `suppressHydrationWarning` prevents timestamp hydration drift across minute boundaries (`0` page/console errors in Pass 3).
