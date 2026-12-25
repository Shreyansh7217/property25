# 15 — Existing Site Visit Management (Prompt 31 / Phase 7)

## Production Components (`SiteVisitCard` & `ProposeSiteVisitForm` in `broker-activity-and-visits.tsx`)
- **Explicit Status Distinction:** Uses `BrokerStatusBadge` to clearly distinguish all backend `SITE_VISIT_STATUSES`: `REQUESTED`, `PENDING_CONFIRMATION`, `CONFIRMED`, `RESCHEDULED`, `RESCHEDULE_REQUESTED`, `COMPLETED`, `CANCELLED`, `DECLINED`, and `NO_SHOW`.
- **Property Imagery Discipline:** Displays the actual associated property's `coverImageUrl` (`unoptimized` safe `Image`) or a restrained architectural `Building2` placeholder — zero stock photos.
- **Buyer Confirmation Guard (`ProposeSiteVisitForm`):**
  - Default submission creates `PENDING_CONFIRMATION` (never auto-confirming a buyer visit).
  - Enforces `brokerSiteVisitCreateSchema`'s Phase 20 rule directly in UI: checking `"Buyer has already explicitly confirmed this slot"` dynamically reveals and requires a `>= 5` character `confirmationNote` before enabling `Record Confirmed Visit`.
  - Exposes real `VISIT_TIME_WINDOWS` (`Morning 10:00 AM–12:30 PM IST`, `Afternoon 12:30 PM–4:00 PM IST`, `Evening 4:00 PM–7:00 PM IST`) and explicit IST Date/Time inputs.
- **Supported Visit Actions (`PATCH /api/broker/site-visits/[visitId]`):** `Confirm Visit`, `Reschedule` (explicit IST parsing via `parseIstDatetimeLocalToIso`), `Mark Completed`, `No-Show`, and `Decline` — integrated in BOTH `/dashboard/broker/leads/[id]` and `BrokerLeadDetailDrawer` (`Schedule` tab).
- **Reminder Transparency:** Confirmed/rescheduled visit cards display `"24h & 2h IST reminders scheduled automatically"`.
