# 17 — Administrator Permission & RBAC Mapping

## Server-Side Authorization Architecture (`src/lib/auth/rbac.ts` & `src/lib/auth/session.ts`)
Every administrative route, API endpoint, and data query enforces server-side RBAC. Frontend visibility toggles strictly mirror server permissions for clean UX and NEVER replace backend authorization checks.

## Executive Dashboard & Shell Permission Matrix

| Administrative Role | `/admin` Entry (`admin:access_dashboard`) | Moderation Queue (`property:moderate`) | User Directory & Role Bars (`admin:view_users`) | Verifications Queue (`admin:review_business_verifications`) | Financial Ledger & ₹25 Offer (`admin:manage_system_settings` / `ADMIN` / `SUPER_ADMIN`) | Audit Activity Feed (`admin:view_audit_logs`) | Support Desk (`support:access_tickets`) | Registry Panels Visible (of 174) |
|---|---|---|---|---|---|---|---|---|
| **`SUPER_ADMIN`** | Allowed | Full Preview & Links | Full Preview & Links | Full Preview & Links | Full INR Ledger & Transactions | Full Activity Preview | Full Ticket Count | **`174 / 174`** (`0` restricted) |
| **`ADMIN`** | Allowed | Full Preview & Links | Full Preview & Links | Full Preview & Links | Allowed (`ADMIN` scope) | Restricted unless granted | Full Ticket Count | **`~140 / 174`** (`>30` restricted) |
| **`MODERATOR`** | Guarded by route permission | Allowed (`Properties Requiring Review` + Quick Action) | Hidden / Restricted | Hidden (`Business Verification Queue` omitted) | Hidden (Entire Row 06 & Payment Quick Action omitted) | Hidden | Hidden | **`<74 / 174`** (`>100` restricted) |
| **`SUPPORT_STAFF`** | Guarded by route permission | Hidden | Hidden | Hidden | Hidden | Hidden | Allowed (`core-support-tickets`) | **`<74 / 174`** (`>100` restricted) |
| **`BUYER` / `TENANT` / `OWNER` / `BROKER`** | **Denied** (`AdminAccessNotice` / `403`) | Denied | Denied | Denied | Denied | Denied | Denied | **`0 / 174`** |

## Verified RBAC Test & Visual Evidence
- `tests/bonus-super-admin-architecture.test.tsx`: Verifies `MODERATOR` and `SUPPORT_STAFF` have `>100` panels resolved strictly to `RESTRICTED` (never `COMING_SOON`), while retaining legitimate moderation/support access.
- `tests/phase41-super-admin-command-center.test.tsx`: Verifies `MODERATOR` Quick Actions menu includes `Review Pending Properties` and strictly excludes `Open Payment Ledger` and `Feature Governance`.
- Visual proof: `screenshots/18-moderator-rbac-view-1440.png` shows the complete RBAC-filtered Executive Dashboard for `Meera Nair (MODERATOR)` with zero financial cards, zero verification cards, zero Admin/Security sidebar categories, and zero Infrastructure categories.
