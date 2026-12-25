# 10 — Notification Preferences Experience (Phase 27)

## Dual-Layer Notification Architecture (100% Preserved & Unified)

Property25 exposes two complementary notification APIs, both preserved intact and visually unified under Property25's design system:

1. **Core Email Summary (`/dashboard/settings#notifications-summary` → `PUT /api/account/preferences`):**
   - Quick-access Burgundy `Switch` controls for `Enquiries & replies`, `Saved searches`, and `Product updates`, plus a locked read-only `Account security alerts (Always Active)` row.
   - Header button `All channels & quiet hours` links directly into the full multi-channel console.
2. **Full Multi-Channel Console (`/dashboard/settings/notifications` → `PUT /api/notifications/preferences`):**
   - Wrapped inside `AccountSettingsLayout` (`activeSection="notifications"`) with a direct `Notification inbox` shortcut (`/dashboard/notifications`).
   - **Mandatory Security Banner:** Clearly communicates CMS-driven `essentialNoticeText` with a `Lock` icon and `Always Active` badge (`Account Security, Verification & Legal Alerts`).
   - **Responsive 7×4 Activity × Channel Matrix:** Covers all 7 categories (`Property Listing Activity`, `Enquiries & Leads`, `Site Visits & Appointments`, `Follow-Ups & Reminders`, `Saved Searches & Property Alerts`, `Support & Dispute Tickets`, `Agency & Team Operations`) across `In-App`, `Email`, `SMS`, and `WhatsApp`.
   - **Zero Duplicate DOM Controls & Zero Mobile Overflow:** Uses a single responsive CSS grid (`grid-cols-1 md:grid-cols-[minmax(0,1fr)_repeat(4,84px)]`) so each category renders as crisp 2×2 channel cards on mobile (`320px–767px`) and aligns into a clean matrix on desktop (`>= 768px`), with 44×44 accessible `Switch` controls (`role="switch"`).
   - **Digest Cadence, Language, Quiet Hours & Separate Marketing Consent:**
     - Custom-styled `ChevronDown` selects for `Saved-Search Alert Digest Frequency` (`INSTANT`, `DAILY`, `WEEKLY`, `OFF`) and `Preferred Communication Language` (`en-IN`, `hi-IN`).
     - Accessible `Switch` controls for `Enable Quiet Hours (IST)` (`22:00`–`08:00`, `Asia/Kolkata`) and `Optional Product Updates & Market Insights` (explicitly separate from transactional alerts).
   - **Dirty-State Save Bar:** Standalone borderless footer card displaying `Unsaved changes`, `Discard`, and `Save Notification Preferences`.

## Visual Evidence

- Desktop Notification Preferences: `screenshots/desktop/account-notifications-desktop.png`
- Mobile Notification Preferences (`375px`): `screenshots/mobile/account-notifications-mobile.png`
- Dirty State Interaction Capture: `screenshots/interaction-states/notifications-unsaved-changes.png`
