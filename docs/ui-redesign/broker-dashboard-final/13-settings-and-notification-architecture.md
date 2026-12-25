# 13 — Settings and Notification Center Architecture (Phase 35 Upgrade)

## 1. Broker Account Settings ([`broker-settings-console.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-settings-console.tsx))
- **Two-Column Linear/Stripe Layout (`lg:grid-cols-[232px_minmax(0,1fr)]`):** Clean section navigation (`Alert Preferences`, `Privacy & Contact`, `Security & Access`) collapsing gracefully to a horizontal pill strip on mobile.
- **Persisted Controls Only (`PUT /api/broker/settings`):** `emailEnquiries`, `securityAlerts`, `emailSavedSearches`, `productUpdates` (proper `Property25` branding), `publicContactPreference`, and `showPublicProfile`.
- **Unsaved Changes Protection & Error Recovery:** Tracks dirty state against the last server-confirmed snapshot (`Unsaved changes` pill + `Discard` button), prevents duplicate submissions, and preserves unsaved input on transient network/server errors.
- **Honest Security Section:** Links directly to live `/dashboard/settings` (Email & Password), `/dashboard/sessions` (Active Sessions), and `/dashboard/broker/verification` — zero fabricated MFA switches or fake session tables.

## 2. Broker Profile & Verification ([`broker-profile-editor.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-profile-editor.tsx))
- Sectioned into **Personal & Brokerage Identity**, **Markets & RERA Registration**, and **Public Broker Page & Contact Preference** inside `DashboardPageHeader`.
- Explicitly labels `RERA Registration No. (Supplied)` separately from the server-authoritative verification status badge (`Access approved` / `PENDING REVIEW` / `NOT SUBMITTED`) and warns when modifying RERA credentials triggers compliance re-review.

## 3. Dedicated Broker Notification Center ([`broker-notifications-console.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-notifications-console.tsx))
- Replaces legacy `OwnerNotificationsConsole` delegation on `/dashboard/broker/notifications` while preserving exact `/api/owner/notifications` API contracts.
- Features `All` / `Unread` server toggles, category filter pills (`Leads & Visits`, `Properties & Approvals`, `Payments`, `Agency & Team` matched against real `NotificationType` enums), accurate date grouping (`Today`, `Yesterday`, `Earlier`), real-time `NOTIFICATION_SYNC_EVENT` broadcast syncing the header bell & sidebar unread pill immediately, safe internal-only `Open ↗` deep links, `Retry` error banner, and clean empty states.
