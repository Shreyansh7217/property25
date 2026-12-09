# Enquiry Architecture (Prompt 13)

## Overview
BhumiSetu implements a canonical, PostgreSQL-backed real estate enquiry intake pipeline connecting public `/property/[slug]` pages directly to Owner and Brokerage CRM workspaces without fabricated leads or mock states.

## Public Intake Flow
1. **UI Trigger**: [`PropertyAdvertiserSidebar`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/detail/property-advertiser-sidebar.tsx) opens [`PropertyContactModal`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/detail/property-contact-modal.tsx) with tabs for:
   - `Send Enquiry` (`BUY_ENQUIRY`, `RENT_ENQUIRY`, `BROCHURE_REQUEST`)
   - `Request Callback` (`CALLBACK_REQUEST`)
   - `Request Site Visit` (`SITE_VISIT_REQUEST`, includes `Asia/Kolkata` date and time window)
   - `View Authorized Phone Desk` (`POST /api/properties/[id]/contact-reveal`)
2. **Server Validation (`POST /api/enquiries`)**:
   - Validates payload with strict Zod schema [`publicEnquiryCreateSchema`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/crm.ts) including Indian phone normalization (`+91...`).
   - Enforces [`CrmPlatformSettings`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/prisma/schema.prisma) policies (`allowGuestEnquiries`, `allowGuestSiteVisits`, `supportedEnquiryTypes`, `maxEnquiriesPerHourPerIp`, `duplicateWindowMinutes`, `siteVisitMinLeadHours`).
   - Rejects demo previews (`isDemoPreview`), inactive/draft/rejected/archived/suspended listings (`status !== "ACTIVE"`), suspended organizations, and self-enquiries (`actor.userId === ownerId || listedById`).
3. **Deduplication & Idempotency**:
   - Client-generated `idempotencyKey` replays return HTTP `200` with `{ deduplicated: true }` without creating duplicate records.
   - Repeated submissions matching hashed `dedupeFingerprint` within `duplicateWindowMinutes` return HTTP `409 Conflict`.
4. **Atomic Persistence (`submitPropertyEnquiry`)**:
   - Creates canonical `Enquiry`, `Lead` (1:1), initial `LeadActivity`, explicit `ContactConsentRecord` entries (`ENQUIRY_CONTACT` and optional `WHATSAPP_TRANSACTIONAL`), `EnquiryAssignment` (if an active `PropertyAssignment` exists), optional `SiteVisit` (`REQUESTED`), in-app `Notification`, durable `NotificationOutboxEvent` rows, and immutable `AuditLog`.
