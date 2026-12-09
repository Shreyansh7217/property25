# Agency Permission & Tenant Isolation Matrix

## Organization Scopes (`OrganizationRole`)

BhumiSetu maps multi-agent brokerage capabilities directly onto Prisma `OrganizationRole`:

| Capability / Operation | `OWNER` | `ADMIN` | `MANAGER` | `AGENT` | `STAFF` (Viewer) | Cross-Agency User |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| Inspect Agency Dashboard & Profile | Yes | Yes | Yes | Yes | Yes | **403** |
| Edit Agency Name, RERA, Contact Info | Yes | Yes | No (`403`) | No (`403`) | No (`403`) | **403** |
| View Agency Pending Invitations | Yes | Yes | Yes | Hidden | Hidden | **403** |
| Invite `AGENT` / `STAFF` | Yes | Yes | Yes | No (`403`) | No (`403`) | **403** |
| Invite `MANAGER` / `ADMIN` | Yes | Yes | No (`403`) | No (`403`) | No (`403`) | **403** |
| Change Member Role / Revoke Member | Yes | Yes (non-Owner) | Agents/Viewers only | No (`403`) | No (`403`) | **403** |
| Assign / Reassign Agency Properties | Yes | Yes | Yes | No (`403`) | No (`403`) | **403** |
| Assign Agency Leads (`EnquiryAssignment`) | Yes | Yes | Yes | No (`403`) | No (`403`) | **403** |
| Create Drafts / Submit Agency Listings | Yes | Yes | Yes | Yes | No (`403`) | **403** |
| Edit Agency Inventory | All Org Listings | All Org Listings | All Org Listings | Assigned / Own Only | Read-Only (`403`) | **403** |
| Self-Approve Verification or Moderation | No | No | No | No | No | No |

## Multi-Tenant Enforcement Guarantees

- **Zero Client-Trusted Tenant IDs**: Every agency/property mutation checks active `OrganizationMembership` in PostgreSQL for `actor.userId` against `property.organizationId`.
- **Viewer (`STAFF`) Protection**: Both `/post-property` (`saveOrSubmitPropertyListing`) and `assertPropertyMutationAccess` explicitly block `STAFF` accounts from creating or mutating listings even if they hold another platform role.
- **Immediate Cascade on Removal**: Suspending or revoking a member via `PATCH /api/broker/agency/members/[memberId]` atomically sets `isActive: false`, `unassignedAt`, and `unassignedById` on every active `PropertyAssignment` and `EnquiryAssignment` in that agency.
