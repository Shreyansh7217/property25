# Prompt 13 CRM Security, Authorization & End-to-End Tests

## Verified Test Suites
1. **Service & API Security Tests ([`tests/crm-enquiry.test.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/crm-enquiry.test.ts)) — 7 Test Scenarios**:
   - Buyer Enquiry creation, Indian `+91` phone normalization, explicit consent & WhatsApp opt-in capture, Demo/Draft/Suspended rejection (`404`), and Owner self-enquiry rejection (`400`).
   - Idempotency key replay (`200 { deduplicated: true }`) & time-windowed duplicate suppression (`409`).
   - Consent-gated phone desk reveal enforcing `Property.contactPreference` (`BUSINESS_PHONE` vs `IN_APP_ONLY`) and logging `ContactRevealLog`.
   - Owner enquiry isolation (`executeOwnerEnquiryAction` returns `403` across owners) and zero leakage of internal agency notes.
   - Broker Agency CRM pipeline validation (`CLOSED_LOST`/`NOT_INTERESTED`/`SPAM` mandatory reason), `STAFF` read-only `403` enforcement, and cross-agency assignment blocking (`400`).
   - Idempotent `dispatchDueFollowUpReminders()` claim and Site Visit confirmation/buyer cancellation isolation (`403` cross-buyer).
   - Meta WhatsApp `NOT_CONFIGURED` honesty when unconfigured + fail-closed HMAC-SHA256 webhook verification.
   - Admin CRM masked contact defaults, `SUPER_ADMIN` audited contact reveal (`admin.crm.contact_revealed`), guest blocking (`401`), and Zod validation for `CONTACT_ADVERTISER_CONFIG` / `CRM_PORTALS_CONFIG`.
2. **React Component & UI Tests ([`tests/crm-ui.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/crm-ui.test.tsx)) — 5 Test Suites**:
   - `PropertyAdvertiserSidebar` + `PropertyContactModal` demo guard, `BuyerEnquiriesView` buyer-safe tags + visit cancellation, `OwnerEnquiriesConsole` confirm action, `BrokerLeadsConsole` Table/Kanban/Follow-Ups switching + `BrokerLeadDetailWorkspace`, `AdminCrmWorkspace` + `AdminCrmSettingsConsole` + `CrmCmsEditor`.
3. **Real PostgreSQL Live E2E Verification**:
   - Executed complete 7-phase live PostgreSQL lifecycle (`bhumisetu_dev`): Buyer enquiry -> Duplicate conflict check -> Authorized phone desk reveal -> Broker Agency Site Visit request -> Agency agent assignment -> Note create/edit -> Follow-up reminder dedupe -> Visit confirm -> Cross-owner isolation -> Buyer visit cancel -> Super Admin audited reveal -> Complete cleanup (`PROPERTY: 0`, `ENQUIRY: 0`, `LEAD: 0`, `VISIT: 0`).
