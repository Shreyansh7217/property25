# 26 — Owner Analytics & Payments Handoff (Prompt 39 Blueprint) & Future Owner Communication Feature Audit

## 1. Read-Only Audit for Prompt 39 (Owner Analytics, Payments & Listing Tools)

Audited directly from existing routes and services (no redesign initiated in Phase 38):

| Layer | Existing Production Asset | Current Capabilities | Prompt 39 Redesign Scope |
| --- | --- | --- | --- |
| Property Analytics Route | `src/app/dashboard/owner/properties/[id]/analytics/page.tsx` & `src/components/owner/owner-property-analytics-view.tsx` | Authenticated owner-scoped 7d / 30d / 90d timeframe toggle (`GET /api/owner/properties/[id]/analytics?rangeDays=`), totals (`viewsTotal`, `uniqueViewsTotal`, `periodViews`, `periodUniqueViews`, `enquiryCount`, `favoriteCount`, `siteVisitCount`), daily `series` chart via `OwnerAnalyticsChart`. | Elevate into an approachable owner performance report with property selector/comparison, clear plain-language funnel clarity (Views → Saved → Enquiries → Site Visits), privacy-safe disclaimers, and zero asking-price-as-income confusion. |
| Account Analytics Service | `getOwnerAccountAnalyticsOverview()` (`src/modules/properties/analytics-service.ts`) | Portfolio-wide 7d / 30d / 90d totals, daily `series`, and `topProperties` list already powering Owner Overview. | Reuse directly for portfolio-level owner insights; preserve strict non-owner view filtering. |
| Owner Payments History | `src/app/dashboard/owner/payments/page.tsx` & `[id]/page.tsx` | Renders shared `ListingPaymentHistory workspace="owner"` backed by `listingPaymentHistory(actor)` (`requireListingCustomer`). | Refine owner-tailored billing & receipt presentation without exposing broker lead-pack or agency wallet concepts. |
| 30-Day Listing & Renewal Checkout | `src/app/dashboard/owner/listing-checkout/page.tsx`, `payment-success/page.tsx`, `payment-failed/page.tsx` | Renders `ListingCheckout workspace="owner"` backed by `getListingPricing("OWNER")` (Self-Owner 30-day listing / ₹149 renewal flow; **NOT** the broker ₹25 lead offer!). | Polish owner checkout, renewal selection (`?renew=<propertyId>`), invoice/receipt clarity, and honest Razorpay / test-mode states. |
| Public Financial Tools | `/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/rental-yield-calculator`, `/resources/area-converter`, `/resources/stamp-duty-calculator` | Complete Phase 23 client calculators already built and live. | Link contextually as helpful owner utilities where relevant without duplicating calculator code or fabricating automated property valuations. |

### Critical Guardrails for Prompt 39
- **Never classify property asking prices as earned income** and **never invent rental income / rent-collection tracking** (BE-12 rental module remains hard-locked).
- **Never apply the broker ₹25 lead offer to property owners**; preserve `getListingPricing("OWNER")` and existing `OwnerListingPlanBanner` rules.
- **Missing Backend Dependencies to Respect Honestly:** Automated property valuation model (AVM), standalone featured-boost upsell SKUs (unless configured in DB), and contact-click conversion breakdown per channel are unavailable and must not be fabricated.

---

## 2. Future Owner Communication Feature Gap Audit (Section 86 — Product Owner Approval Required Before Prompt 40)

None of the following were implemented, added to the sidebar, or exposed as fake placeholders during Phase 38:

| Candidate Feature | Existing Repo Status | Owner Benefit | Required Backend / Permissions / Consent | Privacy & Commercial Implications | Complexity |
| --- | --- | --- | --- | --- | --- |
| **In-App Real-Time Messaging / Unified Inbox** | Unavailable | Keep buyer chats inside Property25 without sharing personal mobile numbers | Thread/message tables, WebSocket/SSE or polling API, abuse reporting, retention policy | High privacy win (masked chat); requires moderation & DPDP deletion hooks | High |
| **WhatsApp Business Cloud Integration** | Outbox scaffold exists; `enableWhatsappNotifications=false`, credentials unconfigured | Instant owner alerts & verified visit confirmations | Meta Business verification, approved templates, explicit opt-in (`whatsappOptIn`) enforcement | Per-conversation Meta fees; strict opt-out compliance | Medium–High |
| **Automatic Follow-Up Reminders (Push/Email/SMS)** | Private reminders persist; automated reminder dispatch cron unavailable | Prevents forgotten callbacks | Cron/queue worker + owner notification preferences + delivery logs | Requires explicit reminder opt-in; no marketing cross-use | Medium |
| **Buyer Appointment Booking Links & Calendar Sync** | Unavailable | Let buyers pick pre-approved weekend slots & sync to Google/Apple Calendar | Owner availability schema, slot-locking conflict engine, OAuth calendar tokens | Privacy-safe `.ics` / OAuth token encryption | High |
| **Smart Reply Suggestions / AI Enquiry Assistant** | Unavailable | Faster answers to repetitive buyer questions | Authorized LLM gateway + strict anti-hallucination guardrails (never invent RERA/carpet/price) | Must never auto-send without explicit human click | Medium–High |
| **Automated Voice Calling Agent** | Unavailable | Automated first-level qualification | Telecom/TRAI DLT compliance, explicit recorded call consent | High regulatory & spam risk for individual homeowners | Very High |
| **Video Appointment Scheduling / Virtual Tours** | Unavailable | Remote walkthroughs for NRI/relocating buyers | Video room provider or verified meeting link storage + visit type enum | Link expiry & recording consent | Medium |
| **Site Visit Check-In & Buyer Feedback Collection** | Unavailable | Verify visit attendance & collect structured buyer feedback | Post-visit buyer feedback form + owner visibility rules | Must protect buyer identity & prevent coercive rating pressure | Medium |
| **Enquiry Response Analytics** | Unavailable (`respondedAt` exists, no SLA aggregates) | Show owner median response time | Server-side aggregate query over `createdAt` vs `respondedAt` | Must never penalize owners with unverified scores | Low–Medium |
| **Buyer Requirement Matching & Professional Sharing Links** | Unavailable | Match owners with verified active seekers; share clean WhatsApp property cards | Opt-in buyer requirement profiles + privacy-stripped share tokens | High consent sensitivity for outbound seeker matching | Medium |
