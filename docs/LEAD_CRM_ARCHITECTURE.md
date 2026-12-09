# Lead & CRM Architecture (Prompt 13)

## Data Model Relationships
- **`Enquiry` -> `Lead` (1:1)**: Every inbound buyer enquiry creates one canonical `Lead` record with pipeline `status`, `priority` (`HOT` | `WARM` | `COLD`), `version` (optimistic concurrency), qualification fields (`budgetNote`, `preferredLocality`, `timelineNote`, `financingStatus`, `qualificationNote`), and `nextFollowUpAt`.
- **Child Entities**:
  - `LeadActivity`: Chronological system and user audit stream (`ENQUIRY_CREATED`, `STATUS_CHANGED`, `PRIORITY_CHANGED`, `QUALIFICATION_UPDATED`, `ASSIGNED`, `NOTE_ADDED`, `NOTE_EDITED`, `FOLLOW_UP_SCHEDULED`, `FOLLOW_UP_COMPLETED`, `SITE_VISIT_REQUESTED`, `SITE_VISIT_CONFIRMED`, etc.).
  - `LeadNote`: Internal agency notes restricted strictly to agency members/broker owner and never exposed in buyer or simplified owner views.
  - `LeadFollowUp`: UTC-stored scheduled reminders (`timezone = "Asia/Kolkata"`, `reminderSentAt` for atomic idempotent cron dispatch).
  - `SiteVisit`: Coordinated visits linked to `Enquiry`, `Lead`, and `Property`.

## Portal Separation
- **Buyer Portal (`/dashboard/buyer/enquiries`)**: Shows `BUYER_SAFE_STATUS_LABELS` and site visit coordination states only. Zero internal agency notes, scores, or close reasons leave the server.
- **Owner Portal (`/dashboard/owner/enquiries`)**: Simplified owner workspace supporting status progression (`CONTACTED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`), optional follow-up reminders (`allowOwnerFollowUps`), and site visit confirmations/reschedules/completions.
- **Broker & Agency CRM (`/dashboard/broker/leads` & `/dashboard/broker/leads/[id]`)**: Full CRM hub featuring **Table & Kanban Pipeline** views, **Follow-Ups Queue** (`Overdue`, `Due Today IST`, `Upcoming`, `Completed`), server pagination, agency assignment, notes, qualification, and **CRM Funnel Analytics** (`/dashboard/broker/analytics`).
- **Super Admin CRM (`/admin/enquiries`, `/admin/leads`, `/admin/site-visits`, `/admin/crm/settings`)**: Platform oversight with masked contacts by default (`Reveal` requires `SUPER_ADMIN` + `AuditLog`), outbox inspection/retry, and policy settings.
