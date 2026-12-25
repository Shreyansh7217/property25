# 08 — Command Palette & Global Quick Actions

## Global Command Palette (`src/components/admin/admin-command-center.tsx`)
- **Shortcut & Dismissal:** Global `Cmd+K` / `Ctrl+K` toggle, `ArrowDown` / `ArrowUp` selection, `Enter` activation, `Escape` / backdrop click dismissal, focus auto-directed to search input on open.
- **Pass 2 Full-Viewport Portal Fix:** Moved the Command Palette modal overlay into `createPortal(..., document.body)` so the backdrop spans `100vw × 100vh` crisply instead of clipping inside the `backdrop-blur-md` sticky `<header>` (verified in `screenshots/07-command-palette-1440.png`).
- **Dimensions & Styling:** `max-w-[640px]` desktop width, `h-10` search input inside a `48px` header bar, solid pure-white (`bg-white`) modal surface, Burgundy Prime (`bg-burgundy-50 text-burgundy-900`) selected row highlight.
- **Dual Authorized Data Sources:**
  1. **Live Server-Authorized Record Search (`GET /api/admin/command-search?q=...`):** Queries `PROPERTIES` (`property:moderate`), `ENQUIRIES` (`admin:view_users`), `LOCATIONS` (`admin:manage_locations`), and `CMS_PAGES` (`admin:manage_cms_content`), bounded to `take: 5` per group with `Cache-Control: no-store` and zero raw customer phone numbers or email addresses returned.
  2. **Unified 174-Module Command Center Registry:** Searches live navigation commands and planned capabilities scoped to `actorPermissionContext`; selecting a `COMING_SOON` or `PARTIAL` capability opens `AdminComingSoonDialog` without invoking `router.push()` or triggering any API mutation.
- **Honest Footer:** Displays *"↑↓ Navigate · Enter Open · Esc Close"* and *"Server-authorized search · No destructive shortcuts"*.

## Global Quick Actions Menu (`src/components/admin/admin-quick-actions-menu.tsx`)
- **Purpose:** Compact single-click launcher for high-frequency, non-destructive administrative queues (screenshot: `screenshots/08-quick-actions-menu-1440.png`).
- **Authorized Entries & Permission Gates:**
  - `Review Pending Properties` -> `/admin/properties/pending` (`property:moderate`)
  - `Review Business Verifications` -> `/admin/verifications` (`admin:review_business_verifications`)
  - `View New Enquiries` -> `/admin/enquiries?status=NEW` (`admin:view_users` + `admin_enquiries_and_listing_requests`)
  - `Open Payment Ledger` -> `/admin/payments` (`admin:manage_system_settings`)
  - `Review Support Tickets` -> `/admin/support/tickets` (`support:access_tickets`)
  - `Add New Property` -> `/admin/properties/new` (`property:moderate`)
  - `Edit Website CMS` -> `/admin/cms` (`admin:manage_cms_content`)
  - `Feature Governance` -> `/admin/settings/features` (`admin:manage_system_settings`)
- **Safety Verification:** Tested in `tests/phase41-super-admin-command-center.test.tsx` confirming `MODERATOR` sees `Review Pending Properties` while `Open Payment Ledger` and `Feature Governance` are strictly omitted. Zero destructive actions can be executed from the menu.
