# Notification & Email Template Guide

## 1. The 20 Default Email Templates + Companion SMS/WhatsApp Templates

Seeded automatically by `ensureDefaultNotificationTemplatesSeeded()` (`src/modules/notifications/admin-service.ts`):
1. `welcome_email` — Welcome to BhumiSetu
2. `email_verification` — Email Verification
3. `password_reset` — Password Reset
4. `property_submitted` — Property Submitted for Review
5. `property_approved` — Property Approved & Published
6. `property_rejected` — Property Rejected
7. `property_changes_requested` — Moderation Changes Requested
8. `new_enquiry_received` — New Property Enquiry Received
9. `enquiry_acknowledgement` — Enquiry Acknowledgement (Buyer)
10. `new_lead_assignment` — New Lead Assignment (Broker/Agent)
11. `agency_invitation` — Agency Team Invitation
12. `site_visit_requested` — Site Visit Requested
13. `site_visit_confirmed` — Site Visit Confirmed (`EMAIL` + `WHATSAPP`)
14. `site_visit_rescheduled` — Site Visit Rescheduled
15. `site_visit_reminder` — Site Visit Reminder (`EMAIL` + `SMS` DLT)
16. `followup_reminder` — Lead Follow-Up Reminder
17. `saved_search_digest` — Saved-Search Property Alert Digest
18. `support_ticket_ack` — Support Ticket Acknowledgement
19. `support_ticket_reply` — Support Ticket Response
20. `security_alert` — Important Account Security Alert

## 2. Strict Variable Registry (`ALLOWED_TEMPLATE_VARIABLES`)

Templates may only interpolate variables from the approved allowlist:
- `{{recipientName}}`, `{{propertyTitle}}`, `{{propertyReference}}`, `{{propertyLocation}}`
- `{{leadReference}}`, `{{enquirySenderName}}`, `{{agencyName}}`, `{{roleLabel}}`
- `{{siteVisitDate}}`, `{{siteVisitTime}}`, `{{followUpDueDate}}`
- `{{supportTicketRef}}`, `{{savedSearchName}}`, `{{matchCount}}`, `{{moderationReason}}`, `{{actionUrl}}`

Any unknown placeholder (e.g. `{{passwordHash}}`) is stripped by `interpolateTemplateSafe()`, and all HTML output is escaped via `escapeHtmlSafe()`. Authentication tokens are generated exclusively by the authentication service and are never stored in delivery logs.
