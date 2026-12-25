# 01 — Existing Sales Capability Audit (Prompt 31 / Phase 7)

## Scope & Methodology
Audited all production broker sales routes, API route handlers, CRM services (`src/modules/crm/lead-crm-service.ts`), validation schemas (`src/validations/crm.ts`), reminder schedulers (`src/modules/notifications/scheduler.ts`), and WhatsApp inbox modules (`src/components/whatsapp-ai/shared-inbox-client.tsx`).

## Capability Inventory Matrix

| Capability | Exists? | Frontend Route | API Endpoint / Data Source | Permissions & Persistence |
| :--- | :---: | :--- | :--- | :--- |
| **Lead Lifecycle & Pipeline Stages** | **YES** | `/dashboard/broker/leads`, `/dashboard/broker/leads/[id]` | `GET /api/broker/leads?view=crm`, `PATCH /api/broker/leads/[id]` (`action: "STATUS"`) | Verified broker/agency scope (`resolveBrokerScopeWhere`); `STAFF` read-only; optimistic concurrency (`expectedVersion`); `ALLOWED_LEAD_STATUS_TRANSITIONS` + mandatory `reason` (`>= 3` chars) for `CLOSED_LOST`, `NOT_INTERESTED`, `SPAM`. |
| **Kanban Sales Pipeline View** | **YES (Upgraded)** | `/dashboard/broker/leads` (`viewMode = "kanban"`) | Uses real `listBrokerCrmLeads` + `PATCH /api/broker/leads/[id]` | Upgraded from static preview to interactive drag-and-drop + keyboard stage menu + close-reason modal + rollback on error/409. |
| **Follow-Up Scheduling & Queue** | **YES** | `/dashboard/broker/leads` (`Follow-Ups` tab) & `/leads/[id]` | `GET /api/broker/follow-ups`, `POST /api/broker/leads/[id]/follow-ups`, `PATCH /api/broker/leads/[id]/follow-ups/[followUpId]` (`COMPLETE`, `RESCHEDULE`, `CANCEL`) | Stored in UTC with `timezone: "Asia/Kolkata"`; auto-queues/cancels `ScheduledReminder` (`FOLLOW_UP_DUE`). |
| **Calendar Projection** | **Frontend Projection (Authorized)** | `/dashboard/broker/leads` (`Calendar` tab) | Projects real `LeadFollowUp[]` + `SiteVisit[]` timestamps in IST | Zero fake events; zero external Google/Outlook sync claims; Month, Week, and Agenda views. |
| **Site Visit Scheduling & Coordination** | **YES** | `/dashboard/broker/leads/[id]` & Lead Detail Drawer `Schedule` tab | `POST /api/broker/leads/[id]/site-visits`, `PATCH /api/broker/site-visits/[visitId]` (`CONFIRM`, `RESCHEDULE`, `DECLINE`, `COMPLETE`, `CANCEL`, `NO_SHOW`) | Enforces explicit `buyerConfirmed` confirmation note (`>= 5` chars) before creating a pre-confirmed visit; auto-schedules 24h & 2h IST reminders. |
| **Customer Activity Timeline** | **YES** | Lead Detail Drawer & `/dashboard/broker/leads/[id]` | `LeadActivity[]` (latest 60 events from `getBrokerLeadDetail`) | Real recorded events (`STATUS_CHANGED`, `NOTE_ADDED`, `FOLLOW_UP_*`, `SITE_VISIT_*`, `AGENT_*`, `PRIORITY_CHANGED`). |
| **Internal Agency Notes** | **YES** | Lead Detail Drawer & `/dashboard/broker/leads/[id]` | `POST /api/broker/leads/[id]/notes`, `PATCH /api/broker/leads/[id]/notes` | Always `isInternal: true`; author-only edit; never exposed to buyers or other agencies. |
| **Authorized Call & Email Actions** | **YES (Links)** | `AuthorizedContactActions` (Drawer & Detail page) | `tel:` & `mailto:` links + clipboard copy | Hidden/replaced with `LockedContactState` for `STAFF`. No native VoIP dialer or call recording backend. |
| **WhatsApp Deep Link & Shared Inbox** | **YES** | `AuthorizedContactActions` (`wa.me` gated by `whatsappOptIn`) + `/dashboard/broker/inbox` | `/api/whatsapp/inbox`, `/api/whatsapp/inbox/[conversationId]` | Inbox gated by `isWhatsappAiModuleEnabled()`; explicitly marked `LIVE DISPATCH LOCKED · SIMULATION MODE`; honors 24h window & `isOptedOut`. |
| **Standalone Tasks Backend** | **NO** | N/A | None (`LeadFollowUp` is the operational action queue) | Honestly omitted; no fake task backend created. |
| **Deal Values / Weighted Forecast / Call Recordings / Manual Call Log / Email Composer / External Calendar Sync** | **NO** | N/A | None | Honestly omitted; property asking prices are never misrepresented as realized broker revenue. |
