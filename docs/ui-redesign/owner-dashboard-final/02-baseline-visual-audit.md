# 02 — Baseline Visual Audit (Pre-Prompt 40)

## Methodology
Before editing any production Owner Dashboard files in Prompt 40, we audited every file under `src/components/owner/` and `src/app/dashboard/owner/**` by modification date, visual grammar, functional completeness, and design-system adherence, and captured 5 real Chromium baseline screenshots in `docs/ui-redesign/owner-dashboard-final/screenshots/baseline/`:

- `before-owner-profile-1440.png` (Desktop `1440×900`)
- `before-owner-settings-1440.png` (Desktop `1440×900`)
- `before-owner-notifications-1440.png` (Desktop `1440×900`)
- `before-owner-overview-1440.png` (Desktop `1440×900`)
- `before-owner-profile-mobile-390.png` (Mobile `390×844`)

## Legacy Gaps Identified Across the Pre-Prompt 40 Owner Workspace

### 1. Legacy Owner Profile (`src/components/owner/owner-profile-editor.tsx` — Last touched Dec 8)
- Rendered a stark, flat white single-column card with raw `<input>` / `<select>` / `<textarea>` controls lacking visual hierarchy, avatar summary header, optional completion indicator, or verification summary.
- Contained raw markdown backticks inside helper text (`` `/owner/${publicIdentifier}` ``) visible directly to customers.
- Used a bare HTML checkbox for `showPublicProfile` rather than an accessible Radix/token `Switch`.
- Lacked unsaved-change detection (`isDirty`), a `Discard` reset control, and a clean split between Account Identity and Public Marketplace Profile.
- Server page (`src/app/dashboard/owner/profile/page.tsx`) read `profile.verification` as a single object even though `getOwnerProfileAndSettings` returns an array of `BusinessVerificationRecord[]`, risking undefined status badges in production.

### 2. Legacy Owner Settings (`src/components/owner/owner-settings-console.tsx` — Last touched Dec 8)
- Rendered a single stacked card with 4 raw browser checkboxes (`emailEnquiries`, `emailSavedSearches`, `productUpdates`, `securityAlerts`) and 1 raw `<select>` for `publicContactPreference`.
- No 2-column settings navigation (`Notifications`, `Privacy & Contact`, `Verification Status`, `Security & Sessions`).
- No distinction between Essential alerts and Optional marketing/digest preferences, and no honest disclosure that SMS/WhatsApp alerts are locked/unavailable.
- No inline Verification Status panel showing masked phone, email verification status, or truthful Self-Owner review state.
- No inline Security & Sessions section connecting `PUT /api/account/password`, `/dashboard/sessions`, and `/dashboard/settings`.

### 3. Legacy Owner Notifications (`src/components/owner/owner-notifications-console.tsx` — Last touched Nov 16)
- Oldest untouched component in the entire Owner Dashboard.
- Displayed raw enum strings (`ENQUIRY_RECEIVED`, `LISTING_MODERATION`, `SUBSCRIPTION_BILLING`) instead of readable category badges and icons.
- Lacked category filters (`Properties`, `Enquiries`, `Payments`, `Account`), date-bucket grouping (`Today` / `Yesterday` / `Earlier`), and server pagination controls when `totalPages > 1`.
- Did **not** dispatch `NOTIFICATION_SYNC_EVENT` (`dispatchNotificationCountSync`), leaving the header bell and sidebar unread badge stale after marking notifications read.
- Did **not** guard `actionUrl` with `isSafeNotificationDestination` against unsafe protocols (`javascript:`).

### 4. Shell & Cross-Module Integration Inconsistencies
- `OwnerDashboardShell` header displayed a misleading bare `"Verified"` badge next to `"Property Owner"` whenever `emailVerifiedAt` was present, which risked misrepresenting email verification as full ownership/document verification.
- No honest quick-jump (`Cmd/Ctrl+K`) navigation modal inside the Owner header for jumping between live Owner workspace routes and discovering the 38 upcoming Owner tools.
- No `src/app/dashboard/owner/error.tsx` workspace error boundary; runtime exceptions inside Owner pages bubbled to the root fallback instead of rendering a branded Owner recovery surface.
- `src/app/dashboard/owner/notifications/loading.tsx` fell back to a generic list skeleton rather than a dedicated notifications skeleton, and `settings/loading.tsx` did not match the 2-column settings architecture.
- Page headers and status pills varied subtly across Overview, Properties, Enquiries, Analytics, Payments, Tools, Profile, Settings, and Notifications due to the absence of shared `OwnerPageHeader` and `OwnerStatusBadge` primitives.
- `getBuyerInitials` in `owner-enquiry-helpers.ts` assumed a non-null string without defensive null/undefined guarding.

## Baseline Audit Verdict
Modules built during Prompts 36–39 and Bonus 39.1 (Overview, Properties, Enquiries & Site Visits, Analytics, Payments, and the 38-feature Locked Sidebar + Coming Soon Dialog) already exhibited strong editorial craftsmanship, while Profile, Settings, Notifications, Error Recovery, Shell Header honesty, and cross-module header consistency required Prompt 40 unification to reach cohesive commercial maturity.
