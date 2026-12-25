# 12 — Site Visit Capability Audit

## Inspected Backend & UI Assets
- `src/modules/crm/enquiry-service.ts` (`submitPropertyEnquiry`, `listBuyerEnquiriesAndVisits`, `cancelBuyerSiteVisit`, `listOwnerEnquiriesEnhanced`, `executeOwnerEnquiryAction`)
- `src/validations/crm.ts` (`SITE_VISIT_STATUSES`, `VISIT_TIME_WINDOWS`, `ownerEnquiryActionSchema`)
- `src/app/api/owner/enquiries/[id]/route.ts`

## Capability Matrix

| Site Visit Capability | Status | Evidence / Rules |
| --- | --- | --- |
| Buyer site visit request submission | **Operational** | `POST /api/enquiries` with `intent: "SITE_VISIT_REQUEST"`, `preferredVisitAt` (enforces `siteVisitMinLeadHours`), `preferredVisitWindow`; creates `SiteVisit` in `REQUESTED` status (`timezone: "Asia/Kolkata"`). |
| Owner visibility of requested/scheduled visits | **Operational** | Returned inside `siteVisits[]` on `listOwnerEnquiriesEnhanced()` (up to 3 most recent visits per enquiry) and surfaced in both Enquiry Detail and the dedicated **Site Visits** tab. |
| Confirm visit (`visitDecision: "CONFIRM"`) | **Operational** | Transitions `SiteVisit.status` → `CONFIRMED`, `Enquiry.status` → `SITE_VISIT_SCHEDULED`, creates `SITE_VISIT_CONFIRMED` activity and buyer in-app `UserNotification`. |
| Propose new time / reschedule (`visitDecision: "RESCHEDULE_REQUEST"`) | **Operational** | Updates `scheduledAt` to `proposedAt`, sets `SiteVisit.status` → `RESCHEDULED` (labelled honestly as **"New Time Proposed"** in UI so buyer acceptance is never fabricated), saves optional `note` to `agentNotes`. |
| Decline visit (`visitDecision: "DECLINE"`) | **Operational** | Sets `SiteVisit.status` → `DECLINED`, notifies buyer in-app, preserves enquiry history. |
| Mark visit completed (`visitDecision: "COMPLETE"`) | **Operational** | Sets `SiteVisit.status` → `COMPLETED`, `completedAt = now`, `Enquiry.status` → `SITE_VISIT_COMPLETED`, without altering property listing status. |
| Owner-initiated standalone appointment creation | **Unavailable** | `ownerEnquiryActionSchema` has no `CREATE_VISIT` action (`brokerSiteVisitCreateSchema` is broker-only). Not fabricated. |
| Backend slot conflict detection / availability blocks | **Unavailable** | No conflict/overlap engine exists in `enquiry-service.ts`. UI never promises slot availability guarantees. |
| External Google/Apple Calendar two-way sync | **Unavailable** | Not implemented; no unauthorized OAuth/sync introduced. |
| SMS / automated WhatsApp visit reminders | **Unavailable / Gated** | `enableWhatsappNotifications` defaults `false` and Meta credentials are unconfigured; no automated reminder delivery is promised. |
