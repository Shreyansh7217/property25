# Lead Assignment & CRM RBAC Permissions

## Scoping Rules (`resolveBrokerScopeWhere` & `requireLeadAccess`)
1. **Super Admin (`SUPER_ADMIN`)**: Read/audit across CRM overview; contact reveal requires explicit audited action (`admin.crm.contact_revealed`).
2. **Agency Managers (`OWNER`, `ADMIN`, `MANAGER`)**:
   - View and assign all leads associated with their active non-suspended `Organization` or agency properties.
   - Assignment target validation verifies target `userId` holds an `ACTIVE` membership in the **same organization** with role `OWNER | ADMIN | MANAGER | AGENT` (blocks cross-agency assignment and read-only `STAFF`).
3. **Agency Agent (`AGENT`)**:
   - Scoped to leads assigned to them (`assignedAgentId === user.id`), active `EnquiryAssignment` rows, or listings they created/own (`listedById` / `ownerId`).
   - Can update status, priority, qualification, notes (edit own notes only), follow-ups, and site visits; cannot reassign agency-wide leads across other agents unless promoted to `MANAGER+`.
4. **Agency Viewer (`STAFF`)**:
   - Strictly read-only access inside organization scope.
   - `contactEmail` and `contactPhone` are omitted server-side (`null`) in `listBrokerCrmLeads` and `getBrokerLeadDetail`.
   - All write mutations return HTTP `403`.
5. **Suspended Organizations**: Blocked from all CRM write mutations while retaining read inspection where allowed.
6. **Owner Portal (`/dashboard/owner/enquiries`)**: Strictly scoped via `ownerId`, `listedById`, or `recipientUserId`, rejecting cross-owner updates (`403`) and never returning agency internal notes.
