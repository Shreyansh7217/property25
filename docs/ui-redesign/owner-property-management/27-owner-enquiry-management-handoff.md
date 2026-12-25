# 27 — Owner Enquiry Management Handoff (Prompt 38 Blueprint) & Future Owner Feature Gap Audit

## 1. Handoff Inventory for Prompt 38 (Owner Buyer Enquiry Management)

Audited read-only from `src/app/dashboard/owner/enquiries/page.tsx`, `src/components/owner/owner-enquiries-console.tsx`, `src/app/api/owner/enquiries/*`, and `src/modules/crm/enquiry-service.ts`:

| Layer | Existing Production Asset | Current Capabilities | Prompt 38 Redesign Scope |
| --- | --- | --- | --- |
| Route | `/dashboard/owner/enquiries` | Authenticated owner-scoped server page (`listOwnerEnquiriesEnhanced()`, `listManagedProperties()`) | Keep inside `OwnerDashboardShell`; add URL query support (`?propertyId=...`) so property cards & cockpit open pre-filtered enquiries cleanly |
| APIs | `GET /api/owner/enquiries`, `GET/PATCH /api/owner/enquiries/[id]` | Property filter, status filter (`NEW`, `CONTACTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `SPAM`), status update, follow-up scheduling, site visit response/proposal | Preserve 100% of API contracts, CSRF, and ownership scoping |
| UI Component | `OwnerEnquiriesConsole` (`611` lines) | Split list + detail panel, status select, follow-up form, site visit proposal form | Redesign into an approachable Airbnb-Inbox-style Owner Enquiry Hub with property badges, plain-language statuses (`New`, `Responded`, `Visit Scheduled`), clear privacy-respecting contact display, IST site-visit cards, mobile bottom-sheet/detail flow, and zero broker CRM jargon |

### Key Differences: Owner Direct Enquiries vs. Broker Leads
1. **No Lead Acquisition Pricing or Marketplace:** Owners receive direct enquiries on their own listed properties — never show broker `₹25` lead packs, sub-agent assignment, or Kanban pipelines.
2. **Direct Homeowner Tone:** Use **"Buyer & Tenant Enquiries"**, **"Site Visit Request"**, and **"Reply / Mark Responded"** rather than CRM terminology ("Pipeline Stage", "Lead Score", "Agency Assignment").
3. **Reusable Foundations Ready Now:** `OwnerDashboardShell`, `OwnerRecentEnquiriesCard` formatting helpers, `OwnerRouteSkeleton`, and `AlertDialog` / `Sheet` patterns.

---

## 2. Future Owner Feature Gap Evaluation (Section 96 — For Product Owner Approval Before Prompt 40)

None of the following were implemented or added to the sidebar during Phase 37:

| Candidate Feature | Existing Repo Status | Owner Benefit | Missing Backend / Governance Requirements | Complexity / Risk |
| --- | --- | --- | --- | --- |
| **Property Document Vault** | Hard-locked (`isPrivateKycDocumentUploadEnabled = false`) | Store title deeds, tax receipts, NOCs safely | Encrypted private bucket, malware scanning, DPDP retention policy | High (Sensitive PII/Legal) |
| **Tenant, Rental Agreement, Rent Collection & Reminders** | BE-12 module exists but hard-locked (`isRentalManagementModuleEnabled = false`, `isLiveRentCollectionEnabled = false`) | End-to-end landlord operations | E-stamp legal review, RBI/payment settlement compliance, automated reminders | High (Legal/Financial) |
| **Maintenance Management & Property Expense Tracking** | Unavailable / locked | Track repair tickets & net rental yield | Tenant ticket pairing + accounting ledger schema | Medium |
| **Property Valuation & Tax Reminders** | Unavailable | Pricing confidence & annual compliance | Verified locality price index + municipal tax calendars | Medium (Accuracy disclaimers) |
| **AI Property Description Generator** | Unavailable | Faster listing drafting | Authorized LLM integration + anti-hallucination guardrails (no fake RERA/area) | Medium |
| **Professional Brochure Generator & Advanced Sharing** | Unavailable | Shareable WhatsApp/PDF property cards | Server PDF pipeline + privacy-stripped share tokens | Low–Medium |
| **Property Inspection Scheduling** | Site visit scheduling exists per enquiry; standalone inspection calendar unavailable | Batch weekend open-house slots | Slot availability schema & conflict prevention | Medium |
