# 31 — Complete Future Property Owner Feature Gap Audit & Recommendations

**Phase:** Super Master Prompt 39 of 50 (Section 90 Mandate)  
**Compliance Statement:** None of the unavailable capabilities below have been implemented, added to database schemas, wired to new providers, or injected into the owner sidebar. All 18 locked Broker OS features remain untouched. These recommendations are structured for explicit Product Owner review before any optional future roadmap or locked Coming Soon bonus prompt.

---

## 1. Property Intelligence (7 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **AI Property Valuation (AVM)** | No (`/market-intelligence/valuation` hard-locked `notFound()`) | Data-backed price guidance before listing | Valuation model service, locality comps ingestion, confidence intervals | Circle-rate registries, transaction datasets / ML inference | `OWNER` (owned property read) | Low (property specs only; redact exact flat no.) | Inference + data licensing cost; potential premium tier | High | P1 | Property Intelligence | Yes (with explicit non-appraisal disclaimer) |
| **Local Market Intelligence** | No (hard-locked) | Locality supply/demand & price-per-sqft trends | Locality aggregation pipeline + historical index snapshots | Municipal / market feeds | `OWNER` | Low (aggregated city/locality stats only) | Data pipeline maintenance | Medium | P1 | Property Intelligence | Yes |
| **Comparable Property Analysis** | No | Compare asking price against similar live/recent listings | Similarity search query over active/closed listings by locality, BHK, area | None (internal inventory) | `OWNER` | Low (public active listings; anonymize closed prices) | Low infra cost | Medium | P1 | Property Intelligence | Yes |
| **Smart Pricing Recommendations** | No | Detect overpriced/underpriced listings hurting enquiries | Comp percentile engine + view-to-enquiry benchmark model | Optional market data | `OWNER` | Low | Low | Medium | P2 | Property Intelligence | Yes |
| **AI Listing Description Generator** | No | Draft clear, accurate property descriptions faster | Prompted LLM draft endpoint + anti-hallucination spec guard | LLM API provider (Gemini) | `OWNER` (`property:write`) | Medium (never send owner PII to LLM) | Per-token inference cost | Low | P2 | Listing Tools | Yes |
| **AI Photo Enhancement** | No | Brighten/straighten property photos without misleading edits | Async media pipeline + watermark/disclosure flag | Image enhancement API + S3/R2 storage | `OWNER` (`media:upload`) | Low (strip EXIF/GPS metadata) | Per-image processing cost | Medium | P3 | Listing Tools | Conditional (must forbid deceptive staging) |
| **Property Performance Recommendations** | **Partially** (factual `Listings Requiring Attention` & `Performance Observations` live in Phase 39) | Actionable tips to boost listing completeness & renewals | Cohort benchmarking for deeper comparative tips | None | `OWNER` | Low | Zero | Low | P1 (Expand) | Listing Performance | Already partially live (no lock needed) |

---

## 2. Rental Management (7 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Tenant Management** | No (`BE-12` hard-locked) | Centralize active tenant records & lease dates | `Tenant`, `Lease` Prisma models + RBAC (`owner:rentals`) | None | `OWNER` + Tenant consent | **High** (tenant PII, IDs, lease terms — DPDP compliance) | Optional SaaS/landlord plan | High | P1 (Landlords) | Rental Management | Yes |
| **Rent Collection** | No (`BE-12` hard-locked) | Automated monthly UPI/auto-debit rent collection & receipts | Escrow/split payout ledger, settlement reconciliation, webhooks | Razorpay Route / UPI AutoPay / KYC | `OWNER` + verified bank KYC | **High** (bank accounts, PAN/KYC, payment history) | Payment gateway MDR + settlement compliance | Very High | P2 | Rental Management | Yes |
| **Rental Income Tracker** | No | Honest ledger of recorded rent receipts vs. expected rent | Rent ledger entries tied strictly to confirmed payments | Optional bank/Razorpay sync | `OWNER` | High (personal income records) | Low | Medium | P2 | Rental Management | Yes |
| **Rent Reminders** | No | Automated WhatsApp/email due-date nudges | Scheduled reminder worker + tenant opt-in logs | WhatsApp Business API / Email / SMS | `OWNER` + Tenant opt-in | High (communication consent) | Per-message notification cost | Medium | P2 | Rental Management | Yes |
| **Rental Agreement Generator** | No | State-compliant leave-and-license / rent agreement drafts | Jurisdiction template engine + PDF generator | e-Stamp / e-Sign partner (Leegality / NSDL) | `OWNER` + Tenant | **High** (Aadhaar/PAN/address PII) | Per-agreement e-stamp fee revenue opportunity | High | P1 (Landlords) | Documents & Legal | Yes |
| **Tenant Verification** | No | Police/ID/background screening before handover | Consent-based verification workflow + audit log | Verified KYC/background screening APIs | `OWNER` + explicit Tenant consent | **Critical** (Aadhaar/ID/background data — strict retention TTL) | Pay-per-verification commercial add-on | High | P2 | Rental Management | Yes |
| **Security Deposit Management** | No | Track deposit held, deductions, and refund receipts transparently | Deposit ledger + itemized deduction documentation | Optional escrow/payout gateway | `OWNER` + Tenant | High (financial dispute records) | Dispute/compliance overhead | Medium | P3 | Rental Management | Yes |

---

## 3. Property Operations (6 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Maintenance Management** | No | Track tenant/property repair tickets and resolution status | Maintenance ticket schema + photo attachments | Notification gateway | `OWNER` (+ optional Tenant) | Medium (home interior photos, access times) | Low | Medium | P2 | Property Operations | Yes |
| **Property Expense Tracker** | No | Record society dues, repairs, insurance, and tax outflows | Expense entries + category aggregation + receipt upload | S3/R2 object storage | `OWNER` | Medium (personal financial receipts) | Low | Low | P2 | Property Operations | Yes |
| **Property Tax Reminders** | No | Avoid municipal tax late penalties with annual alerts | Scheduled reminder engine + city municipal calendar | Email/WhatsApp notifications | `OWNER` | Low | Low | Low | P3 | Property Operations | Yes |
| **Property Inspection Management** | No | Move-in / move-out condition checklists with timestamped photos | Checklist schema + immutable PDF report + media storage | S3/R2 storage | `OWNER` + Tenant | Medium (property photos) | Low | Medium | P3 | Property Operations | Yes |
| **Service Provider Marketplace** | No | Hire verified painters, packers, legal/home-inspection pros | Vendor catalog, booking, reviews, partner payout APIs | Partner marketplace / payment gateway | `OWNER` | Medium (home address sharing on booking) | Lead/referral commission revenue | High | P3 | Property Operations | Conditional (only when vetted vendors exist) |
| **Property Maintenance History** | No | Lifetime service log improving resale buyer trust | Immutable event log linked to `Property` | Object storage for invoices | `OWNER` | Low | Low | Low | P3 | Property Operations | Yes |

---

## 4. Documents & Marketing (6 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Property Document Vault** | No (only public listing brochures exist) | Encrypted private storage for sale deeds, NOC, tax receipts | Encrypted private S3/R2 bucket + signed short-lived URLs + audit logs | KMS encryption + virus scanning | `OWNER` (strict owner-only ACL) | **Critical** (ownership deeds, identity docs) | Object storage cost | High | P1 | Documents & Legal | Yes |
| **Digital Document Signing** | No | Sign agreements & brokerage mandates digitally | Signing envelope workflow + webhook status tracking | Aadhaar eSign / Leegality / DocuSign | `OWNER` + Counterparty | **Critical** (legal PII & eSign audit trail) | Per-envelope transaction fee | High | P2 | Documents & Legal | Yes |
| **Professional Brochure Generator** | No | One-click shareable PDF flyer from live listing data | Server-side PDF renderer using verified listing specs & photos | Headless PDF generator (`playwright`/React-PDF) | `OWNER` | Low (public listing data only) | Minimal compute cost | Low | P1 | Marketing & Sharing | Yes |
| **Virtual Property Tours** | **Partially** (existing media/video fields supported on listings; 360° Matterport studio not built) | Immersive remote walkthrough reducing unqualified visits | 360° tour embed validation or hosted panorama viewer | Matterport / Kuula / 360° viewer | `OWNER` (`media:upload`) | Low (public interior views) | Partner/hosting fee | Medium | P2 | Marketing & Sharing | Yes |
| **Property Sharing Microsite** | **Partially** (public SEO property detail page `/properties/[slug]` exists; custom owner mini-site does not) | Clean shareable short-link page for WhatsApp/family circles | Custom share slug + optional lead-attribution tag | None | `OWNER` | Low | Negligible | Low | P2 | Marketing & Sharing | Yes |
| **Social Media Marketing Studio** | No | Generate Instagram/WhatsApp status cards for active listings | Canvas/OG image template renderer from listing metadata | Optional Meta sharing intents | `OWNER` | Low | Low | Medium | P3 | Marketing & Sharing | Yes |

---

## 5. Communication & Automation (7 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **AI Enquiry Assistant** | No | Suggest polite replies & answer basic property FAQ automatically | Guarded LLM reply assistant using strictly verified listing fields | LLM API (Gemini) | `OWNER` | Medium (buyer enquiry messages must not train third-party models) | Inference cost | Medium | P2 | Communication | Yes |
| **Automated Voice Calling Agent** | No | Pre-qualify incoming calls when owner is busy | Telephony webhook + call consent & DND compliance engine | Exotel / Twilio / Voice AI | `OWNER` + Buyer consent | **Critical** (call recording consent, TRAI DND laws) | Per-minute voice & AI cost | Very High | P3 | Communication | Conditional (heavy TRAI compliance) |
| **WhatsApp Business Automation** | **Partially** (manual click-to-WhatsApp live in Phase 38; automated WABA templates not active) | Instant automated enquiry & visit confirmations on WhatsApp | WABA template sync + delivery webhooks + opt-in ledger | Meta WhatsApp Business API / Gupshup / Interakt | `OWNER` + Buyer opt-in | High (phone numbers & chat logs) | Per-conversation WABA fee | High | P1 | Communication | Yes |
| **Unified Communication Inbox** | **Partially** (direct Buyer Enquiries & Site Visits workspace live in Phase 38; omnichannel SMS/WhatsApp sync not built) | View web enquiries, WhatsApp, and email replies in one thread | Multi-channel message ingestion + threading schema | WABA + Email inbound webhooks | `OWNER` | High (private buyer messages) | Messaging infra cost | High | P2 | Buyer Enquiries | Yes |
| **Automated Follow-ups** | No (manual follow-up reminders & visit scheduling exist in Phase 38) | Gentle post-visit feedback & buyer check-ins | Delayed job scheduler + opt-out controls | Email / WABA | `OWNER` | Medium (anti-spam compliance) | Low | Medium | P2 | Buyer Enquiries | Yes |
| **Online Appointment Booking** | **Partially** (Site Visit Request & Confirmation workflow live in Phase 38; self-serve owner availability slots not built) | Let buyers pick pre-approved visit slots without back-and-forth | Owner availability rules (`OwnerVisitSlot`) + conflict locking | Optional calendar ICS | `OWNER` + Buyer | Low (visit times only; protect exact address until confirmed) | Zero | Medium | P1 | Buyer Enquiries | Yes |
| **Calendar Synchronization** | No (single-visit `.ics` export exists; two-way OAuth sync not built) | Auto-sync confirmed site visits with Google/Apple Calendar | OAuth token vault + two-way event webhook sync | Google Calendar API / Microsoft Graph | `OWNER` (OAuth scope) | Medium (encrypted OAuth refresh tokens) | Low | Medium | P2 | Account & Tools | Yes |

---

## 6. Portfolio & Finance (6 Capabilities Evaluated)

| Capability | Exists Today? | Owner Benefit | Required Backend | Third-Party Integrations | Required Permissions | Privacy Implications | Financial Implications | Complexity | Priority | Recommended Sidebar Category | Suitable for Locked Coming Soon? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Property Portfolio Tracker** | **Partially** (listing portfolio overview & performance comparison live in Phases 36–39; purchase-cost equity tracker not built) | Track purchase price, equity, and multi-property holdings over time | Private `OwnerAssetHolding` model (never exposed publicly) | Optional valuation index | `OWNER` | High (net-worth / acquisition cost data) | Low | Medium | P2 | Portfolio & Finance | Yes |
| **Advanced Investment Analytics** | No | IRR, cash-on-cash return, and capital appreciation projections | Financial modeling engine backed by verified user inputs | None | `OWNER` | High (financial holdings) | Low | Medium | P3 | Portfolio & Finance | Yes |
| **Property ROI Calculator** | **Partially** (Rental Yield, EMI, Buying Cost, Stamp Duty live via Phase 39 Property Tools Hub; dedicated multi-year ROI calculator not separate) | Evaluate 5–10 year total return including appreciation & financing | Client/shared financial formula module (same Prompt 23 pattern) | None | Public / `OWNER` | None (ephemeral calculation) | Zero | Low | P1 | Property Tools | No — quick win to implement cleanly when scheduled |
| **Property Loan Management** | No | Track existing home loan EMI dates, interest rate resets, prepayment impact | Private `OwnerLoanSchedule` model + reminder worker | Optional Account Aggregator (AA) | `OWNER` | **Critical** (banking/loan PII) | Low | High | P3 | Portfolio & Finance | Yes |
| **Financial Reports** | **Partially** (verified Razorpay Payment Acknowledgements & non-PII traffic CSV live in Phase 39; annual tax/P&L packs not built) | Year-end downloadable summary of property expenses & rent | Aggregation + PDF/CSV export over verified owner records | None | `OWNER` | High (personal tax records) | Low | Medium | P2 | Portfolio & Finance | Yes |
| **Multi-Property Management** | **Partially** (multi-property listing inventory, bulk filter, and comparison live in Phases 37–39; co-owner / family delegate roles not built) | Invite spouse/caretaker/family member to co-manage listings | `PropertyCollaborator` RBAC table + invite flow | Email invite notifications | `OWNER` (grant/revoke delegate) | Medium (scoped audit trail) | Low | Medium | P2 | Account & Settings | Yes |

---

## 7. Prioritized Recommendation Summary for Product Owner Approval

- **Immediate P1 High-Impact Roadmap Candidates:** (1) Self-serve Owner Site Visit Availability Slots, (2) One-Click Listing PDF Brochure Generator, (3) Comparable Property Price Benchmark (using internal live listings), (4) Property Document Vault (encrypted private storage), (5) Automated WhatsApp Business Enquiry Alerts, (6) Dedicated Property ROI Calculator in Property Tools.
- **Keep Strictly Locked / Deferred Until Legal & Payment Readiness:** Automated Voice Calling Agent (TRAI DND), Rent Collection & Escrow Payouts (Razorpay Route KYC), Automated AVM (until verified transaction dataset is licensed).
- **Next Step:** Do NOT add locked sidebar entries automatically; await Product Owner approval for any optional future owner roadmap or Coming Soon bonus prompt.
