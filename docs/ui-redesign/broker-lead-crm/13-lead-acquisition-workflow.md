# 13 — Lead Acquisition Workflow Assessment (Prompt 30 / Phase 7)

## Actual Production Lead Flow in Property25
1. **Buyer Enquiry Capture (`POST /api/enquiries` → `src/modules/crm/enquiry-service.ts`):**
   - Captures buyer name, validated 10-digit Indian phone, email, intent (`BUY_ENQUIRY`, `RENT_ENQUIRY`, `SITE_VISIT_REQUEST`, `CALLBACK_REQUEST`, `BROCHURE_REQUEST`), preferred contact method, optional WhatsApp opt-in, and mandatory privacy consent (`consentAccepted: true`, `consentVersion`).
2. **Scoped CRM Delivery (`Lead` + Notification):**
   - Creates a scoped `Lead` bound to the listing's `advertiserUserId` and/or `organizationId` (`BROKER_AGENCY`).
   - Sends real-time notification into `GlobalNotificationBell` and `/dashboard/broker/notifications`.
3. **Agency Triage & Assignment (`PATCH /api/broker/leads/[id]` & `POST /api/broker/leads/bulk-assign`):**
   - Agency Owners, Admins, and Managers triage unassigned leads and assign them individually or in bulk to active agency agents (`OWNER`, `ADMIN`, `MANAGER`, `AGENT`), creating an auditable `EnquiryAssignment` + `LeadActivity` + `AuditLog` + agent notification.

## Unsupported Acquisition Flows (Explicitly Not Fabricated)
- Individual per-lead Razorpay purchase / credit unlock checkout.
- Paid exclusive lead auctions or lead credit wallet balances.
- Automated lead auto-charge or forced consent registration.

If Property25 introduces a backend Lead Marketplace & Lead Purchase API in a future backend sprint, the reusable `LeadIdentityCell`, `LockedContactState`, `BrokerStatusBadge`, and `BrokerLeadDetailDrawer` primitives shipped in Prompt 30 are already architecturally prepared to plug into real server-side entitlement checks.
