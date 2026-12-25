# 13 — Role-Based Settings Integration (Phase 27)

## Scope Discipline

Per Prompt 27 rules, operational dashboards (`Owner`, `Broker`, `Builder`, `Admin`) were **not** prematurely redesigned. Instead, shared account settings were built with clean role awareness and reusable primitives ready for Prompts 28–47.

## How Every Role Integrates Seamlessly

| Role | Account Settings Behavior (`/dashboard/profile`, `/settings`, `/sessions`, `/settings/notifications`) | Role Workspace Bridge | Verification & Lifecycle Rules Preserved |
| --- | --- | --- | --- |
| **Buyer / Tenant (`BUYER`, `TENANT`)** | Full personal profile (`fullName`, `preferredCity`), verified contacts, password, sessions, multi-channel notifications, privacy footprint, deactivation | Clean standard settings layout; ready for Prompt 28 Buyer Account / Saved Properties / Enquiry History integration | No business verification block shown; mobile masking preserved |
| **Self Owner (`OWNER`)** | Adds optional `Ownership type` field in Personal Details | `AccountSettingsLayout` displays role shortcut → `/dashboard/owner/profile` (*"Owner profile & listing settings"*) | Owner listing records remain preserved per policy upon deactivation |
| **Broker (`BROKER`)** | Displays `Broker Business Information` block (`agencyName`, `brokerCity`, `businessEmail`, `businessPhone`, `reraRegistrationNo`) + `Business verification` row | `AccountSettingsLayout` displays role shortcut → `/dashboard/broker/profile` (*"Broker profile & verification"*) | Preserves auto-approved broker verification flow on update (`approveDefaultBrokerAccess`) |
| **Builder / Developer (`BUILDER`)** | Displays `Developer Organization Information` block + explicit `Alert tone="warning"` explaining verification reset impact + `Business verification` row with reviewer notes | `AccountSettingsLayout` displays role shortcut → `/dashboard/builder/profile` (*"Developer organization profile"*) | Preserves server-side verification reset & builder session revocation on business detail modification |
| **Admin / Super Admin (`ADMIN`, `SUPER_ADMIN`)** | Full profile, password, sessions, and notification preferences | Standard admin link in `DashboardFrame` preserved | Self-deactivation form is replaced with honest `Administrator protection` notice mirroring server policy |

## Visual Verification of Role Variants

- Buyer Profile: `screenshots/desktop/account-profile-desktop.png`
- Broker Profile (`VERIFIED` + role workspace shortcut): `screenshots/desktop/account-profile-broker-desktop.png`
- Builder Profile (`PENDING_REVIEW` + verification-reset warning + role workspace shortcut): `screenshots/desktop/account-profile-builder-desktop.png`
