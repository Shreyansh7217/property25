# 22 — Complete Authentication & Account Final Handoff + Broker Dashboard Architecture Handoff (Prompt 29 Prep)

## Part A — Phase 6 Complete Integration Sign-Off (Prompts 26 + 27 + 28)

All three Phase 6 initiatives now operate as one cohesive, brand-locked Property25 customer & identity ecosystem:
- **Prompt 26 (Authentication):** `/login`, `/register`, `/complete-profile`, `/broker/login`, `/broker/onboarding`, `/broker/status`, `/account/access-review`, `/account/restricted`, and lazy-loaded `AuthDialog`.
- **Prompt 27 (Account Settings):** `/dashboard/profile`, `/dashboard/settings`, `/dashboard/sessions`, `/dashboard/settings/notifications`, `/forgot-password`, `/reset-password`, `/verify-email`, plus reusable `src/components/account/*` primitives.
- **Prompt 28 (Customer Account):** `CustomerAccountOverview` (`RoleDashboard` for Buyer/Tenant), `/dashboard/buyer/saved-properties` (with integrated `SavedSearchesManager` & `ContinueBrowserSearchCard`), `/dashboard/buyer/enquiries`, `/dashboard/notifications`, `GlobalNotificationBell`, `SavedPropertiesControl`, and `/compare` integration.

All Phase 6 screens share `.property25-theme` (`#6B0F29` Burgundy Prime, `#2F4A64` Slate Blue, `#D5D9DD` Soft Gray, `#F8F4EA` Ivory Creme, `#1E2936` Deep Slate), consistent Manrope/Inter typography, accessible Radix dialogs/switches/avatars, consistent loading skeletons, and strict server-side authorization.

---

## Part B — Broker Dashboard Architecture Handoff for Super Master Prompt 29/50

*Audited read-only during Prompt 28; zero broker operational routes or business rules were modified prematurely.*

### 1. Existing Broker Dashboard Routes (`src/app/dashboard/broker/`)
- **Layout & Feature Flag:** `src/app/dashboard/broker/layout.tsx` gates the entire workspace behind `isFeatureEnabledServer("broker_agency_dashboard")` (`404` when disabled) and `robots: { index: false, follow: false }`.
- **Core Operational Routes:**
  - `/dashboard/broker` — Overview (`BrokerOverviewView`, `getBrokerDashboardOverview`, `listingPaymentHistory`, `listManagedProperties`)
  - `/dashboard/broker/properties` — Managed listings (`new`, `[id]`, `[id]/edit`, `[id]/preview`, `[id]/analytics`)
  - `/dashboard/broker/pending-approvals` — Listings awaiting moderation/approval
  - `/dashboard/broker/leads` & `/dashboard/broker/leads/[id]` — CRM Lead pipeline, notes, follow-ups, site visit scheduling
  - `/dashboard/broker/inbox` — Broker enquiries / inbox view
  - `/dashboard/broker/analytics` & `/dashboard/broker/views` — Property views & CRM analytics
  - `/dashboard/broker/agency`, `/agency/team`, `/agency/invitations`, `/agency/assignments` — Agency & team management (`AGENCY_ADMIN` / `BROKER`)
  - `/dashboard/broker/payments`, `/payments/[id]`, `/listing-checkout`, `/payment-success`, `/payment-failed` — ₹25 listing pack checkout (minimum 5 listings, 30 days) & payment history
  - `/dashboard/broker/profile`, `/verification`, `/settings`, `/notifications`, `/support` — Broker profile, RERA verification, settings, notifications & support

### 2. Existing Broker API Surface (`src/app/api/broker/`)
- Overview & Analytics: `GET /api/broker/overview`, `/analytics`, `/crm-analytics`
- Inventory: `GET/POST /api/broker/properties`, `/properties/[id]`, `/documentation`, `/listing-entitlement`
- CRM & Leads: `GET /api/broker/leads`, `/leads/[id]`, `/notes`, `/follow-ups`, `/site-visits`, `/leads/bulk-assign`, `/follow-ups`, `/site-visits/[visitId]`
- Agency: `/api/broker/agency`, `/team`, `/members/[memberId]`, `/invitations`, `/invitations/accept`, `/assignments`
- Profile & Settings: `/api/broker/profile`, `/api/broker/settings`

### 3. Existing Broker Navigation & Layout Constraints (`src/components/dashboard/dashboard-frame.tsx`)
- `DashboardFrame` currently renders a 13-item `brokerNav` grouped with hardcoded `#6B1D2F` section labels (`Workspace`, `Performance`, `Account`) inside the legacy `:root` compatibility theme.
- **Prompt 29 Opportunity:** Migrate the Broker workspace shell onto a dedicated `.property25-theme` SaaS Broker Layout (`BrokerWorkspaceLayout`), clean up hardcoded `#6B1D2F` / legacy borders, preserve all 13+ route links and RBAC checks (`BROKER`, `AGENCY_ADMIN`, `SUPER_ADMIN`, `listingAccountConflict`), and preserve all ₹25 listing pack / minimum-5 checkout & lead assignment business logic.

### 4. Reusable Components Ready for Prompt 29
- From Prompts 04–05: `src/components/ui/*` (`Button`, `Badge`, `Card`, `Dialog`, `AlertDialog`, `Sheet`, `Tabs`, `Table`, `Switch`, `Skeleton`, `EmptyState`, `Alert`, `Input`, `Select`)
- From Prompt 27: `SettingsSection`, `SettingsRow`, `SettingsSaveBar`, `VerificationStatusBadge`, `DestructiveConfirmDialog`, `AccountProfileSummary`, `SettingsListSkeleton`
- From Prompt 28: `GlobalNotificationBell` (Property25-themed + synced), `NotificationCenterWorkspace`, `formatCustomerIstDateTime`, `isSafeNotificationDestination`
