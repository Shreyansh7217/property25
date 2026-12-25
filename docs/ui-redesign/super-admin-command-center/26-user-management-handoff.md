# 26 — Prompt 42 Handoff: Super Admin User Management & Verification Workflows

## Scope Audited for Super Master Prompt 42/50
Inspected all existing User Management and Business Verification backend services, routes, components, and RBAC rules so Prompt 42 can immediately begin high-velocity production implementation without rediscovery.

## Existing Routes Ready for Prompt 42 Redesign
1. **`/admin/users`** (`src/app/admin/users/page.tsx` -> `AdminUsersConsole`, currently `222 kB` First Load JS) — Unified user directory supporting query search (`fullName`, `email`, `phone`, `id`), `status` filter, `role` filter, `verificationStatus` filter, and server pagination.
2. **`/admin/users/[id]`** (`src/app/admin/users/[id]/page.tsx` -> `AdminUserDetail`) — Detailed account inspector including `profile`, `ownerProfile`, `brokerProfile`, `builderProfile`, `roleAssignments[]`, `businessVerification[]`, and active `authSessions[]`.
3. **`/admin/users/brokers`** (`src/app/admin/users/brokers/page.tsx` -> `AdminBrokersConsole`) — Broker & Agency accounts directory.
4. **`/admin/users/owners`** (`src/app/admin/users/owners/page.tsx` -> `AdminOwnersConsole`) — Property Owner accounts directory.
5. **`/admin/verifications`** (`src/app/admin/verifications/page.tsx` -> `BusinessVerificationConsole`, currently `222 kB`) — Broker & Builder verification review queue.
6. **`/admin/agencies` & `/admin/agencies/[id]`** (`AdminAgenciesConsole`, `AdminAgencyDetailInspector`) and **`/admin/developers`** (`AdminDevelopersConsole`) — Connected business organization views.

## Verified Backend Service & Business Rules (`src/modules/admin/users-service.ts`)
- **Permissions Required:**
  - Read directory & detail: `admin:view_users`
  - Suspend / restore account: `admin:suspend_users` (prevents self-suspension, prevents suspending the last active `SUPER_ADMIN`, requires verified email before activation, revokes active sessions & unconsumed auth tokens on suspension, writes `auditLog` inside serializable transaction!)
  - Assign / revoke platform roles: `admin:manage_roles` (prevents self-role modification, prevents revoking the last active `SUPER_ADMIN`, enforces that `BROKER` / `BUILDER` roles require `businessVerification.status === "VERIFIED"`, revokes role-bound sessions on revocation, writes `auditLog`!)
  - Decide business verification: `admin:review_business_verifications` (`PENDING_REVIEW` -> `VERIFIED` | `REJECTED` | `SUSPENDED` with `decisionReason`, prevents self-review, triggers user notification & audit log!)
- **Platform Roles Supported (`PlatformRole`):** `BUYER`, `TENANT`, `OWNER`, `BROKER`, `AGENCY_ADMIN`, `BUILDER`, `BUILDER_STAFF`, `MODERATOR`, `SUPPORT_STAFF`, `ADMIN`, `SUPER_ADMIN` (multi-role capable via `RoleAssignment`).
- **Account Statuses Supported:** `ACTIVE`, `PENDING`, `SUSPENDED` (+ `emailVerifiedAt` / `phoneVerifiedAt`).
- **Privacy & Export Guardrails:** Never expose raw passwords, session hashes, or unmasked identity documents in directory tables or URL query parameters; preserve existing export restrictions.

## Reusable Enterprise Foundations Built in Phase 41 for Prompt 42
Prompt 42 can directly import and compose:
- `AdminShell` (upgraded 5-section sidebar + single-row `64px` Global Header + auto `AdminPageHeader`)
- `AdminPageHeader` & `AdminMetricCard` (for User KPI summary strips)
- `AdminFilterToolbar` (search + role/status/verification selects + removable active filter chips + clear all)
- `AdminDataTable<T>` (sortable columns, `tabular-nums`, loading/empty/error states, server pagination footer)
- `AdminFamilyStatusBadge` (`family="user"` and `family="verification"` already configured!)
- `AdminSlideDrawer` (from `src/components/admin/admin-primitives.tsx` — accessible right-hand detail drawer!)
- `AdminConfirmDialog` (from `src/components/admin/admin-enterprise-primitives.tsx` — ready for suspension, restoration, role revocation, and verification rejection confirmations!)

## Clean Stop Point Confirmation
Zero User Management page UI files were prematurely redesigned during Prompt 41. The codebase is clean, tested (`65/65`), built (`38.8s`), and ready to execute **SUPER MASTER PROMPT 42/50** immediately.
