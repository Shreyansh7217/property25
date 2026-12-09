# Lead Status Workflow & Transitions

## Canonical Status Values (`EnquiryStatus` / `Lead.status`)
- `NEW`
- `CONTACTED`
- `QUALIFIED`
- `INTERESTED`
- `SITE_VISIT_SCHEDULED`
- `SITE_VISIT_COMPLETED`
- `NEGOTIATION`
- `CLOSED_WON`
- `CLOSED_LOST`
- `NOT_INTERESTED`
- `SPAM`

## Server-Enforced Transition Graph (`ALLOWED_LEAD_STATUS_TRANSITIONS`)
State transitions are enforced server-side inside [`updateLeadStatus`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/lead-crm-service.ts) and [`leadStatusUpdateSchema`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/crm.ts):
- `NEW` -> `CONTACTED`, `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NOT_INTERESTED`, `CLOSED_LOST`, `SPAM`
- `CONTACTED` -> `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `NOT_INTERESTED`, `CLOSED_LOST`, `SPAM`
- `QUALIFIED` -> `CONTACTED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `CLOSED_LOST`, `NOT_INTERESTED`
- `INTERESTED` -> `QUALIFIED`, `SITE_VISIT_SCHEDULED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`
- `SITE_VISIT_SCHEDULED` -> `CONTACTED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`
- `SITE_VISIT_COMPLETED` -> `INTERESTED`, `NEGOTIATION`, `SITE_VISIT_SCHEDULED`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`
- `NEGOTIATION` -> `SITE_VISIT_COMPLETED`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`
- `CLOSED_WON` -> terminal (`[]`)
- `CLOSED_LOST` -> `NEW`, `CONTACTED`
- `NOT_INTERESTED` -> `CONTACTED`
- `SPAM` -> `NEW`

## Mandatory Close Reason & Concurrency
- Transitions into `CLOSED_LOST`, `NOT_INTERESTED`, or `SPAM` require a non-empty `reason` (>= 3 chars), recorded on `Lead.closeReason` and `LeadActivity`.
- `expectedVersion` optimistic locking prevents stale UI tabs from overwriting concurrent agent updates (`PropertyConflictError` -> HTTP `409`).
- Every transition synchronizes `Enquiry.status` and buyer-safe `Enquiry.buyerStatusSummary`.
