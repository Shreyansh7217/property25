# Contact & Support Ticket Management Workflow

## 1. Public & Authenticated Ticket Submission
- Routes: `/contact`, `/support`, `/report-listing`, and `POST /api/support/tickets`.
- Validates input with `supportTicketCreateSchema` (requiring `consentAccepted: true` and stripping unsafe HTML tags).
- Generates a human-readable reference code (`BHM-SUP-YYYYMMDD-XXXXXX`), assigns `HIGH` priority automatically to `REPORT_LISTING` and `TECHNICAL_SUPPORT`, creates an in-app notification for authenticated users, queues an acknowledgement email in `NotificationOutbox`, and writes an `AuditLog` entry.

## 2. Customer Ticket Tracker (`/dashboard/support`)
- Authenticated users can view their own tickets (`ticket.userId === actor.userId`) and post follow-up replies (`POST /api/support/tickets/[id]`).
- Cross-account access attempts return `403 FORBIDDEN`.
- Server-side queries filter replies with `where: { visibility: "PUBLIC_THREAD" }`, ensuring `INTERNAL_ADMIN_NOTE` entries are never exposed to customers.

## 3. Admin Support Operations (`/admin/support/tickets`)
- Protected by the `support:access_tickets` permission (`SUPER_ADMIN`, `ADMIN`, `SUPPORT_STAFF`).
- Allows filtering by status (`OPEN`, `IN_PROGRESS`, `WAITING_FOR_CUSTOMER`, `RESOLVED`, `CLOSED`), category, priority, and keyword, updating ticket status/priority, and posting either `PUBLIC_THREAD` replies or `INTERNAL_ADMIN_NOTE` moderation notes.
