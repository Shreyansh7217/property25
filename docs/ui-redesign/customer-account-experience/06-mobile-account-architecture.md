# 06 — Mobile Account Architecture (Phase 28)

## Mobile-First Patterns Implemented (`320px–639px`)

1. **Full-Visibility 2-Column Customer Navigation Grid:** Below `640px` (`sm:`), `CustomerAccountLayout` renders all customer destinations (`Overview`, `Saved`, `Enquiries`, `Inbox [N]`, `Compare`, `Settings`) in a crisp 2-column grid with `min-h-[42px]` touch targets—zero clipped horizontal scroll tabs and zero conflicting bottom navigation bars.
2. **2×2 Compact Activity Summary:** On mobile, `CustomerActivitySummary` adapts smoothly from 4 columns to a balanced 2×2 grid (`gap-3`) with crisp tabular counts and tap targets.
3. **Single-Column Photography-First Cards:** Saved properties stack cleanly into full-width `PropertyCard`s with accessible heart toggles and readable Indian prices; Saved Search cards stack cleanly with wrapping criterion chips.
4. **Mobile Enquiry Cards:** Property thumbnail (`80×64px`), status pills, title, location/price, aligned `PhoneCall` preferred-contact row (polished in Pass 2), and stacked `Cancel Visit` inputs fit cleanly down to `320px` with `0px` horizontal overflow.
5. **Mobile Notification Inbox & Dropdown:** Notification rows stack actions (`Open`, `Mark Read`, `Archive`) cleanly below descriptions; `GlobalNotificationBell` constrains width to `max-w-[92vw]` so it never clips off narrow viewports.
6. **Mobile Property Comparison:** `/compare` verified at `390×844` and `320px` with `0px` page-level horizontal overflow (`screenshots/mobile/compare-mobile.png`).

## Mobile Visual Evidence

- `screenshots/mobile/customer-overview-mobile.png`
- `screenshots/mobile/saved-properties-mobile.png`
- `screenshots/mobile/buyer-enquiries-mobile.png`
- `screenshots/mobile/notification-center-mobile.png`
- `screenshots/mobile/compare-mobile.png`
