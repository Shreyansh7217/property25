# 08 — Lead Detail Drawer & Full Workspace Architecture (Prompt 30 / Phase 7)

## Slide-Over `BrokerLeadDetailDrawer` (`560px` Right Sheet)
Implemented in [broker-crm-primitives.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-crm-primitives.tsx) atop Radix `Sheet`:
- **Context Preservation:** Opens over the CRM table on row click or `Inspect` button click without losing table scroll position, active filters, or page state (`~156ms` measured open latency in Pass 3).
- **Race-Condition Protection:** Tracks a monotonic `requestSeqRef` + `AbortController` and clears prior `detail` state immediately on open so rapidly switching between rows NEVER displays stale customer details.
- **Layout-Matched `LeadDetailSkeleton`:** Renders avatar, contact cards, requirement grid, and property card shimmers while `GET /api/broker/leads/[id]` resolves.
- **Sticky Drawer Header:** `44px` initials avatar, buyer full name, `BrokerStatusBadge`, `LeadPriorityBadge`, source + IST received date, assigned agent pill, direct **`Full Workspace ↗`** deep link to `/dashboard/broker/leads/[id]`, and compact `Overview | Notes (N) | Activity (M)` section tabs.
- **Live Mutation Sync:** Inline Priority switcher, Stage Transition (strictly enforcing `ALLOWED_LEAD_STATUS_TRANSITIONS`, `isCloseReasonRequired`, and `expectedVersion`), and Quick Internal Note composer invoke `onLeadMutated()` to refresh the underlying CRM table automatically.

## Dedicated Full Lead Workspace (`/dashboard/broker/leads/[id]`)
Upgraded [broker-lead-detail-workspace.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-lead-detail-workspace.tsx) to consume the exact same Property25 CRM primitives (`AuthorizedContactActions` / `LockedContactState`, `LeadAssociatedPropertyCard`, `BrokerStatusBadge`, `LeadPriorityBadge`, `LeadSourceBadge`) while preserving all Site Visit, Follow-Up, Note Edit, Qualification Profile, Assignment, and Activity Log workflows.

## Visual Evidence
- Authorized Drawer: [01-lead-detail-drawer-authorized.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/interaction-states/01-lead-detail-drawer-authorized.png)
- Staff Protected Drawer: [02-lead-detail-drawer-protected-staff.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/interaction-states/02-lead-detail-drawer-protected-staff.png)
- Full Lead Workspace (`1440px`): [05-lead-detail-page-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/desktop/05-lead-detail-page-1440.png)
