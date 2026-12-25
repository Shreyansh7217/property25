# 10 — Existing Messaging and Interaction History

## In-App Messaging Audit Result: Unavailable
Direct inspection of Prisma schemas (`Enquiry`, `Lead`, `LeadActivity`, `SiteVisit`) and API routes (`src/app/api/owner/enquiries/*`) confirms:
- **In-app real-time owner–buyer chat does not exist** in the backend. Buyers submit a single initial enquiry message (`Enquiry.message`), and owners communicate via authorized phone, WhatsApp, or email channels and update enquiry/site visit statuses.
- **No Fake Chat UI:** Per Section 31, zero fake chat bubbles, zero nonfunctional message composers, zero typing indicators, zero online dots, and zero fake delivery/read receipts were built.
- **Standalone Owner Notes Audit Result: Unavailable:** Unlike brokers (`/api/broker/leads/[id]/notes`), owners do not have a standalone CRUD notes endpoint. Owners can record private notes inside **Private Follow-Up Reminders** (`SCHEDULE_FOLLOW_UP.note`, persisted to `LeadFollowUp` with `isBuyerVisible: false`) and visit coordination notes inside **Site Visit Responses** (`RESPOND_VISIT.note`, persisted to `SiteVisit.agentNotes`).

## Recorded Interaction History (`buildOwnerEnquiryTimeline`)
The **Recorded Activity** timeline inside `OwnerEnquiryDetailPanel` strictly renders actual persisted events on the enquiry record, sorted newest-first in IST:
1. **Enquiry received** — `createdAt`, intent label (`Site visit request`, `Purchase enquiry`, etc.), sender display name, and enquiry source (`Property25 Listing Page`).
2. **Enquiry status updated by owner** — Rendered ONLY when `respondedAt` is non-null, showing actual `respondedAt` and current status label.
3. **Private follow-up reminder scheduled** — Rendered ONLY when `nextFollowUpAt` is non-null.
4. **Site visit events** — One entry per recorded `SiteVisit` (`scheduledAt`, status label, `requestedWindow`, and `agentNotes` when present).

If only the original enquiry exists (`respondedAt === null`, `nextFollowUpAt === null`, `siteVisits === []`), the timeline cleanly displays the single enquiry-received event without inventing history.
