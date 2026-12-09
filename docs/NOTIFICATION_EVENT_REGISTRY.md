# Notification Event Registry (`NOTIFICATION_EVENT_REGISTRY`)

## 1. Strongly Typed Event Catalog

Defined in `src/modules/notifications/event-registry.ts` and validated by `src/validations/notifications.ts`. Arbitrary browser-submitted event names are never accepted.

| Event Key | Source Module | Category | Priority | Default Template Key | Supported Channels | Essential Security? |
| --- | --- | --- | --- | --- | --- | --- |
| `ACCOUNT_WELCOME` | `AUTH` | `ACCOUNT` | `NORMAL` | `welcome_email` | `IN_APP`, `EMAIL` | Yes |
| `EMAIL_VERIFICATION_SENT` | `AUTH` | `ACCOUNT` | `HIGH` | `email_verification` | `EMAIL` | Yes |
| `PASSWORD_RESET_REQUESTED` | `AUTH` | `ACCOUNT` | `CRITICAL` | `password_reset` | `EMAIL` | Yes |
| `SECURITY_ALERT` | `AUTH` | `ACCOUNT` | `CRITICAL` | `security_alert` | `IN_APP`, `EMAIL`, `SMS` | Yes |
| `PROPERTY_SUBMITTED` | `PROPERTIES` | `PROPERTIES` | `NORMAL` | `property_submitted` | `IN_APP`, `EMAIL` | No |
| `PROPERTY_APPROVED` | `PROPERTIES` | `PROPERTIES` | `HIGH` | `property_approved` | `IN_APP`, `EMAIL`, `SMS`, `WHATSAPP` | No |
| `PROPERTY_PUBLISHED` | `PROPERTIES` | `PROPERTIES` | `NORMAL` | `property_approved` | `IN_APP`, `EMAIL` | No |
| `PROPERTY_CHANGES_REQUESTED` | `PROPERTIES` | `PROPERTIES` | `HIGH` | `property_changes_requested` | `IN_APP`, `EMAIL` | No |
| `PROPERTY_REJECTED` | `PROPERTIES` | `PROPERTIES` | `HIGH` | `property_rejected` | `IN_APP`, `EMAIL` | No |
| `PROPERTY_SUSPENDED` | `PROPERTIES` | `PROPERTIES` | `HIGH` | `property_rejected` | `IN_APP`, `EMAIL` | No |
| `ENQUIRY_RECEIVED` | `ENQUIRIES` | `ENQUIRIES` | `HIGH` | `new_enquiry_received` | `IN_APP`, `EMAIL`, `SMS`, `WHATSAPP` | No |
| `ENQUIRY_ACKNOWLEDGED` | `ENQUIRIES` | `ENQUIRIES` | `NORMAL` | `enquiry_acknowledgement` | `IN_APP`, `EMAIL`, `WHATSAPP` | No |
| `CALLBACK_REQUESTED` | `ENQUIRIES` | `ENQUIRIES` | `HIGH` | `new_enquiry_received` | `IN_APP`, `EMAIL`, `SMS` | No |
| `LEAD_ASSIGNED` | `CRM` | `LEADS` | `HIGH` | `new_lead_assignment` | `IN_APP`, `EMAIL`, `WHATSAPP` | No |
| `LEAD_REASSIGNED` | `CRM` | `LEADS` | `NORMAL` | `new_lead_assignment` | `IN_APP`, `EMAIL` | No |
| `PROPERTY_ASSIGNED` | `AGENCY` | `AGENCY` | `NORMAL` | `property_submitted` | `IN_APP`, `EMAIL` | No |
| `AGENCY_INVITATION` | `AGENCY` | `AGENCY` | `HIGH` | `agency_invitation` | `IN_APP`, `EMAIL` | No |
| `AGENCY_MEMBERSHIP_ACCEPTED` | `AGENCY` | `AGENCY` | `NORMAL` | `agency_invitation` | `IN_APP`, `EMAIL` | No |
| `AGENCY_ROLE_CHANGED` | `AGENCY` | `AGENCY` | `NORMAL` | `agency_invitation` | `IN_APP`, `EMAIL` | No |
| `SITE_VISIT_REQUESTED` | `SITE_VISITS` | `SITE_VISITS` | `HIGH` | `site_visit_requested` | `IN_APP`, `EMAIL`, `WHATSAPP` | No |
| `SITE_VISIT_CONFIRMED` | `SITE_VISITS` | `SITE_VISITS` | `HIGH` | `site_visit_confirmed` | `IN_APP`, `EMAIL`, `SMS`, `WHATSAPP` | No |
| `SITE_VISIT_RESCHEDULED` | `SITE_VISITS` | `SITE_VISITS` | `HIGH` | `site_visit_rescheduled` | `IN_APP`, `EMAIL`, `SMS`, `WHATSAPP` | No |
| `SITE_VISIT_CANCELLED` | `SITE_VISITS` | `SITE_VISITS` | `NORMAL` | `site_visit_rescheduled` | `IN_APP`, `EMAIL` | No |
| `SITE_VISIT_REMINDER` | `SITE_VISITS` | `SITE_VISITS` | `HIGH` | `site_visit_reminder` | `IN_APP`, `EMAIL`, `SMS`, `WHATSAPP` | No |
| `FOLLOW_UP_DUE` | `CRM` | `FOLLOW_UPS` | `HIGH` | `followup_reminder` | `IN_APP`, `EMAIL` | No |
| `FOLLOW_UP_OVERDUE` | `CRM` | `FOLLOW_UPS` | `HIGH` | `followup_reminder` | `IN_APP`, `EMAIL` | No |
| `SAVED_SEARCH_DIGEST` | `SAVED_SEARCH` | `SAVED_SEARCHES` | `NORMAL` | `saved_search_digest` | `IN_APP`, `EMAIL` | No |
| `SUPPORT_TICKET_CREATED` | `SUPPORT` | `SUPPORT` | `NORMAL` | `support_ticket_ack` | `IN_APP`, `EMAIL` | No |
| `SUPPORT_TICKET_REPLY` | `SUPPORT` | `SUPPORT` | `HIGH` | `support_ticket_reply` | `IN_APP`, `EMAIL` | No |
| `VERIFICATION_APPROVED` | `VERIFICATION` | `ACCOUNT` | `HIGH` | `property_approved` | `IN_APP`, `EMAIL` | No |
| `VERIFICATION_CHANGES_REQUESTED` | `VERIFICATION` | `ACCOUNT` | `HIGH` | `property_changes_requested` | `IN_APP`, `EMAIL` | No |
