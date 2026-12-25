# 01 — Existing Property Owner Capability Audit

**Phase:** Bonus Super Master Prompt 39.1  
**Scope:** Pre-implementation audit of all 38 proposed Property Owner ecosystem capabilities against the actual Property25 codebase before assigning any Coming Soon lock status.

---

## 1. Classification Summary Across All 38 Proposed Capabilities

| Status | Count | Definition | Treatment in Owner Sidebar |
| --- | ---: | --- | --- |
| **`available`** | **0** | Full proposed capability already operational end-to-end | All operational owner routes (`Overview`, `My Properties`, `Post Property`, `Buyer Enquiries`, `Listing Performance`, `Listing Plan & Payments`, `Property Tools`, `Notifications`, `Owner Profile`, `Account Settings`, `Help & Support`) stay 100% live and unlocked at the top of the sidebar |
| **`coming-soon`** | **30** | Proposed capability is genuinely unavailable / unbuilt / hard-locked | Listed as clickable locked entry under its collapsible category inside `EXPLORE UPCOMING TOOLS`; opens feature-specific Coming Soon dialog |
| **`partial`** | **8** | Core workflow already exists, while proposed advanced extension is unavailable | Existing operational route stays live & unlocked; ONLY the genuinely unavailable advanced extension appears under `EXPLORE UPCOMING TOOLS`, and its Coming Soon dialog displays an emerald **"Available today in your workspace"** card with a direct link to the live route |
| **`restricted`** | **0** | Operational feature gated only by role/commercial entitlement | None of the 38 proposed entries are permission-restricted live modules |
| **Total Registered** | **38** | Complete typed registry (`src/lib/owner/owner-feature-registry.ts`) | **38** clickable locked entries across **6** collapsed-by-default categories |

---

## 2. The 8 Partially Available Capabilities (Live Workflow Preserved + Direct Link)

| # | Capability ID | Live Operational Functionality Preserved Today | Unavailable Extension Marked Upcoming |
| --- | --- | --- | --- |
| 24 | `property-sharing-microsite` | Public `/property/[slug]` pages & owner previews (`/dashboard/owner/properties`) | Custom branded standalone sharing microsites & custom short links |
| 28 | `whatsapp-business-automation` | Manual click-to-WhatsApp for consenting buyers (`/dashboard/owner/enquiries`) | Automated WhatsApp Business API templates & delivery webhooks |
| 29 | `unified-communication-inbox` | Direct web Buyer Enquiries & Site Visit messages (`/dashboard/owner/enquiries`) | Omnichannel WhatsApp/SMS/email inbox synchronization |
| 31 | `online-appointment-booking` | Buyer site visit requests & owner confirmations (`/dashboard/owner/enquiries?tab=visits`) | Self-serve owner availability slot calendars & automated booking |
| 33 | `property-portfolio-tracker` | Live listing portfolio summary & comparison (`/dashboard/owner/analytics`) | Private purchase-cost, equity, and asset value tracking |
| 35 | `property-roi-calculator` | 6 verified calculators (Rental Yield, EMI, Buying Cost, Stamp Duty, Affordability, Area Converter) at `/dashboard/owner/tools` | Dedicated multi-year Property ROI & Appreciation Scenario Calculator |
| 37 | `financial-reports` | Verified Razorpay Payment Acknowledgements & non-PII traffic CSV (`/dashboard/owner/payments`) | Consolidated property income, expense, and year-end financial statements |
| 38 | `multi-property-management` | Multi-property listing creation, editing, filtering & comparison (`/dashboard/owner/properties`) | Portfolio-wide operations, co-owner delegates, and cross-property workflows |

---

## 3. Zero Existing Features Locked & Zero Broker Regressions

- Zero existing operational owner routes were locked, moved, or replaced.
- All 18 locked Broker OS capabilities in `src/lib/broker/broker-feature-registry.ts` remain 100% untouched.
- Backend rollout gates (`BE-09`, `BE-12`, `/market-intelligence/valuation`) remain strictly enforced server-side.
