# 29 — Property Owner Dashboard Handoff (Prompt 36 Blueprint)

Prepared from direct inspection of `src/app/dashboard/owner/*`, `src/components/owner/*`, `src/app/api/owner/*`, and `src/components/dashboard/dashboard-frame.tsx` — without modifying any Property Owner dashboard code during Phase 7.

## 1. Existing Property Owner Route & Component Inventory

| Owner Route | Primary Component(s) | Backend API(s) | Current UI State |
|---|---|---|---|
| `/dashboard/owner` | `owner-overview-view.tsx`, `owner-entitlement-panel.tsx` | `/api/owner/overview` | Legacy `DashboardFrame` (`ownerNav` flat list) |
| `/dashboard/owner/properties` | `SellerPropertiesManager` (`role="OWNER"`) | `/api/owner/properties` | Shared legacy table |
| `/dashboard/owner/properties/new`, `/[id]`, `/[id]/edit`, `/[id]/analytics` | `owner-property-cockpit.tsx`, `owner-property-analytics-view.tsx`, `owner-analytics-chart.tsx` | `/api/owner/properties/[id]`, `/api/owner/properties/[id]/analytics`, `/api/owner/analytics` | Legacy owner cards & raw bar chart |
| `/dashboard/owner/enquiries` | `owner-enquiries-console.tsx` | `/api/owner/enquiries`, `/api/owner/enquiries/[id]` | Legacy enquiry list |
| `/dashboard/owner/rentals` | Owner rental listings view | `/api/owner/properties` | Legacy view |
| `/dashboard/owner/payments`, `/payments/[id]`, `/listing-checkout`, `/payment-success`, `/payment-failed` | Owner `₹99` Self-Owner paid listing entitlement checkout & payment history | `/api/listing-payments/*` | Legacy owner billing views |
| `/dashboard/owner/notifications` | `owner-notifications-console.tsx` | `/api/owner/notifications`, `/api/owner/notifications/[id]` | Legacy card list (untouched in Phase 35) |
| `/dashboard/owner/profile` | `owner-profile-editor.tsx`, `public-owner-profile-card.tsx` | `/api/owner/profile` | Legacy single-card form |
| `/dashboard/owner/settings` | `owner-settings-console.tsx` | `/api/owner/settings` | Legacy card form |

## 2. Role Differences: Property Owner vs. Broker (Do NOT Copy Broker CRM Blindly!)
- **Simpler Portfolio Focus:** Individual property owners manage **1–3 personal properties** (not 50-listing multi-agent inventories). Omit agency management, team invitations, Kanban boards, bulk lead assignment, and complex 9-group Broker OS sidebars!
- **Distinct Commercial Rule (`₹99` Self-Owner Period vs. `₹25` Broker Pack):** Verified in `tests/listing-payments-database.test.ts` — Self-Owners pay `₹99` per single listing publication slot (slot releases after `SOLD`/`RENTED`, 30-day renewal supported). Never mix Broker `₹25` batch copy into Owner screens!
- **Owner-Friendly Terminology:** Use **"My Property / My Listings"**, **"Buyer & Tenant Enquiries"**, **"Listing Views"**, and **"Payments & Active Plan"** instead of CRM jargon ("Pipeline Cohort", "Agency Scope", "Sub-Agent Routing").

## 3. Reusable Foundations Ready from Phase 7
Prompt 36 can cleanly build a dedicated, calmer **`.property25-owner-shell`** reusing proven patterns (without coupling to broker-only logic):
- `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge` (or shared status badge helpers)
- Zero-dependency WCAG SVG chart pattern (`BrokerTrafficTrendChart` architecture adapted for simpler Owner Views)
- 2-column settings pattern (`BrokerSettingsConsole`) and date-grouped Notification Center pattern (`BrokerNotificationsConsole` + `NOTIFICATION_SYNC_EVENT`)
- Layout-matched `loading.tsx` skeletons for every owner route (`owner/` currently only has root `loading.tsx`!).

## 4. Prioritized Implementation Plan for Prompt 36
1. **P0:** Build calm, owner-specific `OwnerDashboardShell` (clean 6–7 item sidebar, compact header, mobile drawer) integrated cleanly inside `DashboardFrame` (`inOwnerPortal`).
2. **P1:** Redesign Owner Overview (`/dashboard/owner`) focusing on personal property status, live views, recent buyer/tenant enquiries, and transparent `₹99` listing slot status (`owner-entitlement-panel.tsx`).
3. **P2:** Upgrade Owner Properties, Enquiries, Analytics, Payments (`₹99`), Notifications, Profile, and Settings in subsequent Phase 8 prompts (`36–40`).
