# 01 — Existing Lead Capability Audit (Prompt 30 / Phase 7)

## Ground-Truth Capability Inventory
Every lead management capability in `/Users/sumitthakur/Desktop/99 Acres Replica` was audited directly from production route handlers, Prisma services, Zod schemas, and existing automated test suites prior to implementation.

| Capability | Exists in Backend? | Verified Route / Endpoint / Service | Permission & Behavior |
| :--- | :---: | :--- | :--- |
| Broker Leads Console (Table + Kanban + Follow-Ups) | **YES** | `/dashboard/broker/leads` → `GET /api/broker/leads?view=crm` (`listBrokerCrmLeads`) | Auth + `advanced_crm_modules` + broker/agency role; scoped by `resolveBrokerScopeWhere`; paginated (`max 50/page`), sorted `lastActivityAt desc` |
| Lead Detail Page & Slide-Over API | **YES** | `/dashboard/broker/leads/[id]` → `GET /api/broker/leads/[id]` (`getBrokerLeadDetail`) | Multi-tenant agency membership check (`requireLeadAccess`); redacts phone/email for `STAFF` |
| Lead Status Transitions | **YES** | `PATCH /api/broker/leads/[id]` (`action: "STATUS"`, `updateLeadStatus`) | Enforces `ALLOWED_LEAD_STATUS_TRANSITIONS`, `isCloseReasonRequired`, optimistic concurrency `expectedVersion`, writes `LeadActivity` & `AuditLog` |
| Lead Priority (`HOT`/`WARM`/`COLD`) | **YES** | `PATCH /api/broker/leads/[id]` (`action: "PRIORITY"`, `updateLeadPriority`) | Broker/Manager/Assigned Agent write access (`canEdit`) |
| Customer Requirement / Qualification Editing | **YES** | `PATCH /api/broker/leads/[id]` (`action: "QUALIFICATION"`, `updateLeadQualification`) | Persists `budgetNote`, `preferredLocality`, `timelineNote`, `financingStatus`, `qualificationNote` |
| Single & Bulk Agent Assignment | **YES** | `PATCH /api/broker/leads/[id]` (`action: "ASSIGN"`) & `POST /api/broker/leads/bulk-assign` (`bulkAssignBrokerLeads`) | Agency `OWNER` / `ADMIN` / `MANAGER` only (`canManageAgency`); serializable Prisma transaction; rejects out-of-scope leads |
| Lead Search & Filtering | **YES** | `GET /api/broker/leads?view=crm` (`brokerLeadFilterSchema`) | Real params: `q`, `status`, `priority`, `propertyId`, `city`, `assignedToUserId`, `source`, `followUpFilter`, `dateFrom`, `dateTo`, `page`, `pageSize` |
| Internal Agency Notes | **YES** | `POST` / `PATCH /api/broker/leads/[id]/notes` (`addLeadNote`, `editOwnLeadNote`) | Private brokerage notes (`isInternal: true`); author-only editing |
| Follow-Up Queue & Reminders | **YES** | `GET /api/broker/follow-ups`, `POST /api/broker/leads/[id]/follow-ups`, `PATCH .../follow-ups/[followUpId]` | IST day bounds (`Asia/Kolkata`) stored in UTC; reminder scheduler integration |
| Site Visit Scheduling & Responses | **YES** | `POST /api/broker/leads/[id]/site-visits`, `PATCH /api/broker/site-visits/[visitId]` | `CONFIRM`, `RESCHEDULE`, `DECLINE`, `COMPLETE`, `NO_SHOW` |
| Protected Contact Access (`STAFF` Redaction) | **YES** | `listBrokerCrmLeads` & `getBrokerLeadDetail` | Returns `contactPhone: null, contactEmail: null` for `STAFF`; full contact for authorized broker/manager/agent |
| Shared WhatsApp Inbox | **YES** | `/dashboard/broker/inbox` (`listAuthorizedInboxConversations`) | Gated by `isWhatsappAiModuleEnabled()` |
| Available Leads Marketplace / Paid Lead Purchase | **NO** | None in backend | Property25 monetizes via ₹25/listing batch pack (`/dashboard/broker/listing-checkout`), NOT per-lead credit sales. Not fabricated. |
| Manual Lead Creation (`POST /api/broker/leads`) | **NO** | None in backend | Leads originate strictly from buyer property/project enquiries with consent (`consentAccepted`, `consentVersion`). No fake "Add Lead" CTA shown. |
| Lead CSV / Excel Export | **NO** | None in backend | Not fabricated; no fake export button shown. |
| Multi-Column Server Sorting | **NO** | Fixed `orderBy: [{ lastActivityAt: "desc" }]` | Displayed honestly as `"Sorted by Latest Activity"`. |
| Server-Side Budget Min/Max Filter | **NO** | Not in `brokerLeadFilterSchema` | Property asking price & qualification budget displayed cleanly without fake budget filter. |
| Persistent Saved Views DB Table | **NO** | None in backend | Implemented cleanly via one-click server-backed filter presets (Summary KPI cards + Stage Tabs). |
