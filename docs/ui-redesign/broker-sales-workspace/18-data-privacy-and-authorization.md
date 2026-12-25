# 18 — Data Privacy, Consent & Authorization Audit (Prompt 31 / Phase 7)

## Verified Server-Side & Frontend Security Controls
1. **Route & API Protection:** Unauthenticated requests to `/dashboard/broker/leads` and `/dashboard/broker/leads/[id]` redirect `307` to `/login`; `/api/broker/leads` and `/api/broker/follow-ups` return `401 Unauthorized`; dev showroom `/design-system/showroom/broker-sales-workspace` returns `404` in production.
2. **Role-Based Staff Contact Protection (`isViewerStaff`):**
   - `listBrokerCrmLeads` and `getBrokerLeadDetail` redact `contactEmail` and `contactPhone` to `null` server-side for `STAFF` members.
   - `BrokerKanbanBoard` disables dragging, hides `Move to Stage` & `Schedule Follow-Up` actions, and displays a `Lock` icon for Staff.
   - `BrokerLeadDetailDrawer` and `BrokerLeadDetailWorkspace` render `LockedContactState` instead of `AuthorizedContactActions` when contact lines are redacted.
3. **Zero Contact Leakage Across Sales Surfaces:**
   - Protected phone numbers and emails are NEVER rendered on Kanban cards, Follow-Up list/table rows, Calendar event pills, Calendar Event Details dialogs, or Activity timelines.
4. **Customer Consent Integrity:**
   - WhatsApp deep link (`wa.me`) appears ONLY when `contact.whatsappOptIn === true` AND contact details are authorized.
   - Site visit proposals default to `PENDING_CONFIRMATION` and enforce explicit buyer confirmation reference (`>= 5` chars) before recording `CONFIRMED`.
   - Shared WhatsApp Inbox preserves explicit `LIVE DISPATCH LOCKED · SIMULATION MODE`, 24h messaging window checks, and `isOptedOut` guards.
5. **Known Pre-Existing Backend Privacy Advisory (Unchanged per Prompt 31 Boundary):**
   - `src/modules/crm/lead-crm-service.ts:306-317` still includes `guestEmail`/`guestPhone` in Prisma's `q` search `OR` clause for `STAFF` users. Guarding those two clauses with `if (!isViewerStaff)` remains logged for backend remediation.
