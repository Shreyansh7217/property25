# Property Assignment Workflow

## Separation of Legal Ownership & Operational Assignment

In **BhumiSetu**, assigning a listing to an agent **never modifies `Property.ownerId` or `Property.listedById`**. Operational responsibility inside a brokerage is modeled cleanly via `PropertyAssignment`:

- `propertyId` -> `Property` (`organizationId` enforced to match agency)
- `organizationId` -> `Organization`
- `assignedToUserId` -> Target active non-viewer (`OWNER | ADMIN | MANAGER | AGENT`) member in the same agency
- `assignedByUserId` -> Assigning manager/owner
- `isActive` -> At most one active primary operational assignment per property at a time
- `unassignedAt` / `unassignedById` -> Historical audit preservation when reassigned or unassigned

## Assignment Paths

1. **Creation-Time Optional Assignment (`/post-property`)**:
   - Verified Agency Owners/Admins/Managers see team agents inside Step 8 when selecting their verified agency organization and may optionally pre-assign `assignedToUserId`.
   - `AGENT` creators under a verified agency receive an automatic initial `PropertyAssignment` so listings immediately register in `Assigned to Me` and manager analytics attribution.
2. **Portfolio Assignment Board (`/dashboard/broker/agency/assignments`) & Property Cockpit (`/dashboard/broker/properties/[id]`)**:
   - Powered by `POST /api/broker/agency/assignments` (`assignAgencyPropertyToAgent`).
   - Deactivates any previous `isActive: true` assignment with `unassignedAt` and `unassignedById` inside `Prisma.TransactionIsolationLevel.Serializable`.
   - Supports clean unassignment (`assignedToUserId: null`), emits `AuditLog` (`agency.property.assign` / `agency.property.unassign`), and creates a `SYSTEM_ANNOUNCEMENT` notification for the newly assigned agent.

## Scoped Inventory Filtering (`/dashboard/broker/properties`)

Brokers filter properties across 4 explicit scopes (`scope` query param):
- `all`: Own + created + assigned + (if manager/viewer) all agency inventory.
- `mine`: Properties where caller is `ownerId` or `listedById`.
- `assigned`: Active `PropertyAssignment` assigned to caller in non-suspended organizations.
- `agency`: Inventory belonging to caller's active agency (filtered further to caller's own/assigned if `AGENT`).
