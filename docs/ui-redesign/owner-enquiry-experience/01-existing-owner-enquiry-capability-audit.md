# 01 — Existing Owner Enquiry Capability Audit

## Executive Summary
A full source-level audit of Property25's owner enquiry backend (`src/modules/crm/enquiry-service.ts`, `src/modules/owner/service.ts`, `src/validations/crm.ts`, `src/validations/owner-dashboard.ts`), API handlers (`src/app/api/owner/enquiries/route.ts`, `src/app/api/owner/enquiries/[id]/route.ts`), and UI routes (`src/app/dashboard/owner/enquiries/page.tsx`, `src/components/owner/owner-enquiries-console.tsx`) was performed prior to redesign.

## Capability Matrix

| Capability | Classification | Evidence / Source Files | Implementation Notes |
| --- | --- | --- | --- |
| Owner enquiries listing (`GET /api/owner/enquiries`) | **Operational** | `src/app/api/owner/enquiries/route.ts`, `listOwnerEnquiriesEnhanced()` | Owner-scoped Prisma query (`recipientUserId` OR owned/listed property), filters `propertyId`, `status`, pagination (`page`, `pageSize` max 50). |
| Owner enquiry detail (`GET /api/owner/enquiries/[id]`) | **Operational** | `src/app/api/owner/enquiries/[id]/route.ts`, `getOwnerEnquiryDetail()` | Strict owner scope; returns `404` when absent or cross-owner. |
| Buyer enquiry submission (`POST /api/enquiries`) | **Operational** | `submitPropertyEnquiry()` in `src/modules/crm/enquiry-service.ts` | Supports `BUY_ENQUIRY`, `RENT_ENQUIRY`, `CALLBACK_REQUEST`, `SITE_VISIT_REQUEST`, `BROCHURE_REQUEST`; creates `Enquiry`, `Lead`, `ContactConsentRecord`, `LeadActivity`, optional `SiteVisit`, and `UserNotification`. |
| Property-specific filtering (`propertyId`) | **Operational** | `ownerEnquiryListQuerySchema`, `src/app/dashboard/owner/enquiries/page.tsx` | Upgraded in Phase 38 to read `?propertyId=` URL params and receive full property thumbnails, locality, price, and counts from `listManagedProperties`. |
| Enquiry status transitions (`UPDATE_STATUS`) | **Operational** | `ownerEnquiryActionSchema`, `executeOwnerEnquiryAction()` | Supports `CONTACTED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`; requires `closeReason` (`>= 3` chars) on `CLOSED_LOST` / `NOT_INTERESTED`. |
| Owner follow-up reminders (`SCHEDULE_FOLLOW_UP`) | **Operational** | `executeOwnerEnquiryAction()` (`allowOwnerFollowUps`) | Creates private `LeadFollowUp` (`timezone: "Asia/Kolkata"`, `isBuyerVisible: false`) and updates `lead.nextFollowUpAt`. |
| Site visit response actions (`RESPOND_VISIT`) | **Operational** | `executeOwnerEnquiryAction()` | Supports `CONFIRM`, `RESCHEDULE_REQUEST` (with `proposedAt`), `DECLINE`, `COMPLETE`, plus optional `note` (`agentNotes`) and in-app buyer `UserNotification`. |
| Authorized buyer contact display & device links | **Operational** | `OwnerEnquiryWorkspaceItem` (`senderPhone`, `senderEmail`, `senderContactSummary`) | User-triggered `tel:`, reviewable `wa.me`, `mailto:`, and clipboard copy; zero automatic triggering or delivery fabrication. |
| Client search & sort within loaded page | **Partially Implemented** | `OwnerEnquiriesConsole` | `GET /api/owner/enquiries` has no server `q` or `sort` param; UI operates across all items on single-page inboxes and explicitly discloses current-page scope when `totalPages > 1`. |
| Persistent enquiry read/unread state (`readAt`) | **Unavailable** | `Enquiry` Prisma model | No `readAt` field exists on `Enquiry` (`UserNotification` has `readAt`, `Enquiry` tracks `status === "NEW"` and `respondedAt`). UI does not fabricate read persistence. |
| In-app real-time buyer/owner chat messaging | **Unavailable** | Schema & API audit | Single initial buyer message only; no thread table or message-send endpoint exists. No fake chat composer rendered. |
| Standalone owner notes CRUD (add/edit/delete) | **Unavailable** | `ownerEnquiryActionSchema` | Only follow-up reminder `note` and site visit `note` (`agentNotes`) are supported; broker `/api/broker/leads/[id]/notes` is broker-scoped. |
| Owner-initiated site visit creation | **Unavailable** | `ownerEnquiryActionSchema` | Owners respond to buyer-requested site visits; no owner `CREATE_VISIT` endpoint exists. |
| Scheduling conflict detection & availability rules | **Unavailable** | `enquiry-service.ts` | Backend does not compute slot conflicts; UI never claims guaranteed slot availability. |
| Broker ₹25 lead acquisition / wallet unlock | **Not Applicable** | `src/modules/crm/enquiry-service.ts` | Owners receive direct property enquiries without broker lead packs. |
