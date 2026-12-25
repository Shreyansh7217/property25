# 22 — Lead Pipeline, Kanban, Follow-Ups & Communication Handoff (Prompt 31 Prep)

## Purpose
This handoff equips **Super Master Prompt 31/50 (World-Class Sales Pipeline, Premium Kanban Workspace, Lead Follow-Ups, Task Management, Calendar, Reminders, Customer Activity Timeline & Existing Communication Management)** with exact verified backend contracts and reusable Phase 29–30 UI primitives.

## Verified Existing Pipeline, Follow-Up, Visit & Communication Capabilities

| Capability | Existing Backend Implementation | Notes & Constraints for Prompt 31 |
| :--- | :--- | :--- |
| **11 Lead Lifecycle Stages** | `LEAD_PIPELINE_STATUSES` & `ALLOWED_LEAD_STATUS_TRANSITIONS` (`src/validations/crm.ts`) | Directed transition graph; `CLOSED_LOST`, `NOT_INTERESTED`, `SPAM` require `reason` (`>= 3` chars); `CLOSED_WON` is terminal; optimistic concurrency via `expectedVersion`. |
| **Kanban Pipeline View** | Currently a lightweight column preview inside `BrokerLeadsConsole` (`KANBAN_COLUMNS`: 7 active stages) | Prompt 31 can upgrade this into a full interactive Kanban board with accessible keyboard move + drag-and-drop respecting `ALLOWED_LEAD_STATUS_TRANSITIONS` and prompting a close-reason modal before moving into terminal loss/spam buckets! |
| **Follow-Up Management & Reminders** | `GET /api/broker/follow-ups` (`overdue`, `today`, `upcoming`, `completed`), `POST /api/broker/leads/[id]/follow-ups`, `PATCH /api/broker/leads/[id]/follow-ups/[followUpId]` (`COMPLETE`, `RESCHEDULE`, `CANCEL`), `scheduleLeadFollowUpReminder` | Timezone is `Asia/Kolkata` (IST) stored in UTC; reminder cancellation runs automatically on complete/cancel. |
| **Site Visit Scheduling & Responses** | `POST /api/broker/leads/[id]/site-visits`, `PATCH /api/broker/site-visits/[visitId]` (`CONFIRM`, `RESCHEDULE`, `DECLINE`, `COMPLETE`, `CANCEL`, `NO_SHOW`) | Enforces `buyerConfirmed` confirmation note guard when broker creates a pre-confirmed visit. |
| **Internal Notes & Activity Timeline** | `POST/PATCH /api/broker/leads/[id]/notes` (`isInternal: true`, author-only edits) + `LeadActivity[]` (up to 60 events per lead) | Never expose internal notes or non-buyer-visible activities outside authorized brokerage scope. |
| **WhatsApp Shared Inbox** | `/dashboard/broker/inbox` (`SharedWhatsappInboxClient`, `listAuthorizedInboxConversations`) | Gated by `isWhatsappAiModuleEnabled()`; respects 24-hour WhatsApp messaging window (`windowStatus`) and `isOptedOut` opt-out rules. |
| **Native Call Recording / Automated Email / Calendar Sync** | **Not implemented in backend** | Do NOT fabricate call recordings, automated drip sequences, or Google Calendar two-way sync; build calendar views purely from real `LeadFollowUp[]` and `SiteVisit[]` timestamps! |

## Reusable Primitives Ready for Prompt 31
- From `broker-dashboard-primitives.tsx`: `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `BrokerFilterBar`, `BrokerDataTableShell`.
- From `broker-crm-primitives.tsx`: `LeadPriorityBadge`, `LeadSourceBadge`, `LeadIdentityCell`, `AuthorizedContactActions`, `LockedContactState`, `LeadAssociatedPropertyCard`, `BrokerLeadDetailDrawer`, `formatCrmTimestampIst`.

## Open Backend Security Hardening Item Carried Forward
- `src/modules/crm/lead-crm-service.ts:306-317`: Guard `guestEmail` and `guestPhone` search clauses with `if (!isViewerStaff)` when backend changes are authorized.
