# 08 — Super Admin RBAC & Permission Matrix

## 1. Strict Security Separation Invariant

A non-negotiable architectural rule of Property25's Super Admin Command Center is the strict separation between **authorization restrictions** and **feature availability**:

- **`RESTRICTED` != `COMING_SOON`:** If a signed-in staff actor lacks ANY required `PermissionCode` or is not included in a panel's `allowedRoles`, `resolveAdminPanelEffectiveStatus()` ALWAYS returns `"RESTRICTED"`.
- Restricted modules are **completely omitted** from:
  - Desktop expanded sidebar (`AdminShell`)
  - Desktop collapsed icon rail Popovers
  - Mobile navigation drawer
  - Searchable Command Center Registry Sheet (`AdminFeatureRegistrySheet`)
  - Global Command Center (`Cmd/Ctrl+K`, `AdminCommandCenter`)
- **Server-Side Authority:** Frontend visibility filtering is strictly a UX and defense-in-depth layer. Every `/admin/**` server layout, page, and `/api/admin/**` route continues to enforce server-side session authentication and `requirePermission()` / `resolveActorPermissions()` from `src/lib/auth/rbac.ts`.

## 2. Live Actor Permission Propagation

- `src/app/admin/layout.tsx` resolves the authenticated actor's live `roles` and `Array.from(resolveActorPermissions(actor))` server-side via `getCurrentActor()` and `resolveActorPermissions(actor)`.
- `src/components/admin/admin-feature-context.tsx` distributes `permissionContext` (`AdminActorPermissionContext`) via `useAdminPermissionContext()` to `AdminShell`, `AdminCommandCenter`, and `AdminFeatureRegistrySheet`.

## 3. Verified Role-by-Role Visibility Distribution (`174` Registry Modules)

| Platform Role | Visible Total | `AVAILABLE` | `PARTIAL` | `COMING_SOON` | `RESTRICTED` (Hidden) | Key Governance Scope |
|---|---:|---:|---:|---:|---:|---|
| `SUPER_ADMIN` | **174** | 48 | 25 | 101 | **0** | Full governance across all 23 categories including Security, Financial Ops, Infrastructure, Feature Flags, and AI Command Center |
| `ADMIN` | **72** | 36 | 14 | 22 | **102** | Day-to-day user, property, enquiry, project, location, CMS, support, and moderation operations; excluded from Super-Admin-only security, roles, payments reconciliation, tax, and infrastructure controls |
| `MODERATOR` | **12** | 6 | 1 | 5 | **162** | Strictly scoped to property moderation queues (`Pending`, `Approved`, `Rejected`, `Reported`, `Expired`), AI Property Verification/Content Moderation, and Duplicate Property Detection; zero visibility into Security, Financial Ops, or Infrastructure |
| `SUPPORT_STAFF` | **3** | 1 | 1 | 1 | **171** | Strictly scoped to `Support Tickets`, `User Complaints`, and `AI Customer Support Agent`; zero visibility into Moderation, Users, Payments, Security, or Infrastructure |

## 4. High-Risk Capabilities Restricted Exclusively to `SUPER_ADMIN`

The following sensitive governance domains enforce `allowedRoles: ["SUPER_ADMIN"]` plus privileged permissions (`admin:manage_system_settings`, `admin:manage_roles`, `admin:view_audit_logs`, `admin:suspend_users`):

- **Category 11 (Administration & Security):** Admin Management, Roles & Permissions, Activity Logs, Audit Logs, Security Settings, Platform Configuration, Notification Settings.
- **Category 07 & 16 (Payments & Financial Operations):** Revenue Overview, All Transactions, Payment Verification, Refund Management, Invoices, Wallet & Credits, ₹25 Offer Management, Membership Plans, Commission Management, Broker Payouts, GST & Tax Reports, Payment Reconciliation, Financial Audit Center.
- **Category 17 (Trust, Safety & Compliance):** Fraud Investigation Center, Consent Management, Privacy Request Management, Compliance Center, Property Document Verification.
- **Category 20 (Platform Infrastructure):** Feature Flag Management (`/admin/settings/features`), API Management, Webhook Management, System Health Monitoring, Server Performance, Error Monitoring, Database Health, Backup Management, Background Job Monitoring.
- **Category 12 & 14 (Sensitive Automation):** AI Platform Assistant, AI Fraud Detection, AI Property Valuation, Automated Voice Calling Agent, Call Recording & Analytics.
