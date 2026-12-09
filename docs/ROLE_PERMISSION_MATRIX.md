# Platform Role and Permission Matrix

## Publicly selectable account types

| Registration choice | Active on verified email | Additional access | Approval |
| --- | --- | --- | --- |
| Buyer | `BUYER` | Search, saved properties/searches, own enquiries and site visit requests | Email verification |
| Tenant | `BUYER`, `TENANT` | Tenant account profile | Email verification |
| Owner | `BUYER`, `OWNER` | Owner profile and future property workflows | Email verification |
| Broker | `BUYER` | Broker profile and verification submission | Admin business review activates `BROKER` |
| Builder | `BUYER` | Builder profile and verification submission | Admin business review activates `BUILDER` |

No public registration value maps to `ADMIN`, `SUPER_ADMIN`, `MODERATOR`, `SUPPORT_STAFF`, or organization staff roles.

## Platform permissions

| Role | Account/dashboard scope | Admin scope |
| --- | --- | --- |
| `GUEST` | Public property read, public enquiry create | None |
| `BUYER` | Saved properties/searches, own enquiries, visit requests | None |
| `TENANT` | Buyer capabilities and tenant profile | None |
| `OWNER` | Buyer capabilities plus own property draft/publish permission | None |
| `BROKER` | Approved professional property and lead capabilities | None |
| `BUILDER` | Approved project, inventory, organization and lead capabilities | None |
| `ADMIN` | Admin dashboard and user/business review | View users, suspend users, review business verification |
| `AGENCY_ADMIN`, `BUILDER_STAFF` | Existing organization-scoped permissions | None by default |
| `SUPPORT_STAFF` | Support ticket access | None by default |
| `MODERATOR` | Moderation queue and property moderation | None by default |
| `SUPER_ADMIN` | Full platform role permissions | User/role management, system settings, CMS, media metadata, audit access, business review |

Effective permissions are the union of active platform assignments plus the requested verified organization membership scope. UI visibility is convenience only; route handlers and domain services enforce permissions server-side.

## Administrative safeguards

- `ADMIN` cannot grant roles, access CMS content/settings, or inspect security audit history.
- Only `SUPER_ADMIN` can modify role assignments.
- Public registration cannot grant administrative roles.
- Broker and builder assignments require a matching VERIFIED business record. Changing verified business details removes that professional assignment until another review.
- An administrator cannot change their own status or role through user management.
- Suspension revokes active sessions and consumes outstanding tokens.
- The last active SUPER_ADMIN cannot be suspended or removed.
- Bootstrap requires `ALLOW_SUPER_ADMIN_BOOTSTRAP=true`, interactive hidden password input, and zero active SUPER_ADMIN accounts.


---

## Prompt 05 Permissions

Added two fine-grained RBAC permissions in `src/lib/auth/rbac.ts`:

| Permission Code | Granted Roles | Scope |
|---|---|---|
| `admin:manage_taxonomy` | `ADMIN`, `SUPER_ADMIN` | Create/edit/reorder/archive categories, subtypes, purposes, field definitions, and field mappings (`/api/admin/taxonomy/*`) |
| `admin:manage_locations` | `ADMIN`, `SUPER_ADMIN` | Manage states, cities, localities, sub-localities, search regions, and location aliases (`/api/admin/locations/*`) |
