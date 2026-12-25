# Property25 — Post-Launch Future Feature Backlog

> **Last Verified:** 17 December 2026
> **Governance Policy:** All unimplemented capabilities listed below are explicitly locked via centralized registries and display honest **Coming Soon** previews. Zero fake functional workflows are exposed. Every registry count matches the exact TypeScript source of truth.

---

## 1. Locked & Partial Registry Totals Summary

| Registry Source | Total Registered | Live (`AVAILABLE`) | Partial (`PARTIAL`) | Locked (`COMING_SOON`) |
|---|---:|---:|---:|---:|
| **Platform Feature Flags** (`src/modules/features/registry.ts`) | `27` | `12` core + role flags | — | `5` AI/Automation flags (plus monetization/registration governed by env/admin toggles) |
| **Broker OS Future Registry** (`src/lib/broker/broker-feature-registry.ts`) | `25` | `1` (`team-management`) | `6` | `18` |
| **Owner Future Registry** (`src/lib/owner/owner-feature-registry.ts`) | `38` | `0` | `8` | `30` |
| **Super Admin Complete Registry** (`src/lib/admin/super-admin-feature-registry.ts`) | `174` | `48` | `25` | `101` |

---

## 2. Prioritized Post-Launch Backlog by Product Area

### A. Broker OS Capabilities (`18` Locked Coming Soon · `6` Partial Enhancements)
- **Buyer Intelligence (Locked):** Buyer Requirements Matching (`buyer-requirements`), Smart Property Matching (`smart-property-matching`), Intelligent Lead Scoring (`intelligent-lead-scoring`).
  - *Dependencies:* Structured buyer preference schema + matching scoring engine.
- **Lead Quality & Protection (Locked):** Duplicate Lead Detection (`duplicate-lead-detection`), Lead Verification & Quality (`lead-verification-quality`), Lead Disputes & Protection (`lead-disputes-protection`), Lead Import/Export (`lead-import-export`).
  - *Dependencies:* Refund/credit dispute policy approval + bulk CSV validation queue.
- **Broker Communications (Locked / Partial):** WhatsApp CRM (`whatsapp-crm`), Unified Communication Inbox (`unified-communication-inbox`); Partial upgrades: Calendar & Reminders (`calendar-and-reminders`), Customer Activity Timeline (`customer-activity-timeline`).
  - *Dependencies:* Approved Meta WhatsApp Cloud API business account + opt-in templates.
- **AI & Broker Automation (Locked):** AI Broker Assistant (`ai-broker-assistant`), AI Voice Calling Agent (`ai-voice-calling-agent`), Automation Builder (`automation-builder`), AI Description Generator (`ai-description-generator`).
  - *Dependencies:* LLM/telephony vendor selection, TRAI DLT compliance, and usage billing policy.
- **Property Marketing & Co-Brokerage (Locked / Partial):** Bulk Property Upload (`bulk-property-upload`), Property Brochure Generator (`property-brochure-generator`), Advanced Property Sharing (`advanced-property-sharing`), Broker Network (`broker-network`), Co-Brokerage Shared Deals (`co-brokerage-shared-deals`); Partial upgrades: Property Expiry & Renewal (`property-expiry-renewal`), Public Broker Profile (`public-broker-profile`), Lead Assignment (`lead-assignment`), Advanced Team Performance (`advanced-team-performance`).

### B. Property Owner Ecosystem (`30` Locked Coming Soon · `8` Partial Enhancements)
- **AI Property Intelligence (6 Locked):** AI Property Valuation, AI Listing Description, AI Photo Enhancement, Smart Pricing Recommendations, Local Market Intelligence, Comparable Property Analysis.
- **Rental & Tenant Lifecycle (7 Locked):** Tenant Management, Online Rent Collection, Rental Income Tracker, Rent Reminders, Rental Agreement Generator, Tenant Verification, Security Deposit Management.
  - *Dependencies:* Payment escrow/payout licensing, KYC vendor integration, e-Stamp/legal template review.
- **Property Operations (6 Locked):** Maintenance Management, Property Expense Tracker, Property Tax Reminders, Property Inspections, Service Provider Marketplace, Maintenance History.
- **Documents & Marketing (5 Locked / 1 Partial):** Property Document Vault, Digital Document Signing, Professional Brochure Generator, 360° Virtual Tours, Social Media Marketing Studio; Partial: Property Sharing Microsite.
- **Communication Automation (4 Locked / 3 Partial):** AI Enquiry Assistant, Automated Voice Calling Agent, Automated Follow-Ups, Calendar Synchronization; Partial: WhatsApp Business Automation, Unified Communication Inbox, Online Appointment Booking.
- **Portfolio Finance (2 Locked / 4 Partial):** Advanced Investment Analytics, Property Loan Management; Partial: Property Portfolio Tracker, Property ROI Calculator, Financial Reports, Multi-Property Management.

### C. Super Admin Enterprise Panels (`101` Locked Coming Soon · `25` Partial Enhancements)
- **Core Category Expansions (`11` Locked / `18` Partial):** Advanced property moderation automation (`1` locked), billing/invoicing/reconciliation expansions (`3` locked), deep BI reports (`4` locked), advanced moderation/dispute queues (`3` locked), plus partial refinements across Lead CRM, Projects, Locations, CMS, and Security.
- **12 Enterprise Expansion Suites (`90` Locked / `7` Partial):**
  1. AI Command Center (`8` locked)
  2. Marketing & Growth Engine (`10` locked)
  3. Communication Center (`6` locked, `1` partial)
  4. Advanced CRM Automation (`7` locked, `1` partial)
  5. Financial Operations & Accounting (`8` locked)
  6. Trust, Safety & RERA Compliance (`8` locked, `1` partial)
  7. SEO & Growth Intelligence (`6` locked, `2` partial)
  8. Advertising & Sponsored Slots (`6` locked)
  9. Platform Infrastructure & DevOps (`8` locked, `1` partial, `1` available)
  10. Business Operations (`8` locked)
  11. Property Services Ecosystem (`7` locked, `1` partial)
  12. Product Intelligence & Experimentation (`8` locked)

### D. Technical & Platform Debt Backlog (Recommended Engineering Milestones)
1. **Immediate Pre-Launch / Sprint 1:**
   - Apply non-breaking `mongodb` dependency patch (`GHSA-c5cf-gf4q-92vj`).
   - Populate curated cover photograph for the `Industrial` category card on `/categories`.
   - Enable `CSP_ENFORCE="true"` after 24–72h clean production CSP report telemetry.
   - Install Firefox & WebKit Playwright engines in CI for automated cross-browser gating.
   - Align `scripts/verify-deployment-env.mjs` `PUBLIC_LAUNCH_MODE` assertion with the owner's chosen launch strategy (`false` vs `true`).
2. **Post-Launch Scale Milestones (Sprint 2–4):**
   - Evaluate major-version upgrades to `next@16` (clears nested `postcss` audit advisory) and `zod@4` (clears `zod` audit advisory) in dedicated migration branches.
   - Transition `mongoose-adapter.ts` full-collection snapshots to indexed MongoDB aggregation queries before surpassing `10,000+` live property listings.
   - Execute formal third-party WCAG 2.2 AA accessibility audit and automated MongoDB Atlas PITR restore drill.
