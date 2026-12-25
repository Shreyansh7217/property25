# 01 — Existing Feature Availability Audit (All 25 Proposed Broker OS Modules)

Every one of the **25** proposed Broker Operating System capabilities was audited directly against the live Property25 codebase (`src/app/dashboard/broker/*`, `src/app/(public)/broker/*`, `src/app/api/broker/*`, `src/modules/whatsapp-ai/rollout-gate.ts`, and Prisma/MongoDB models) prior to writing any navigation or locked-state code.

## Summary Breakdown
- **`AVAILABLE` (1 feature):** Fully operational today — preserved completely unlocked.
- **`PARTIALLY_IMPLEMENTED` (6 features):** Core functionality already works today — preserved completely unlocked on existing routes, with only unavailable advanced enhancements documented in the Upcoming Features Directory and Coming Soon preview modal (`"Live today in your workspace"` + direct workspace link).
- **`COMING_SOON` (18 features):** Genuinely unavailable today — surfaced as interactive locked navigation items (`Lock` icon, subtle muted styling, `Coming soon` tooltip) opening the centralized Coming Soon dialog.

## Authoritative 25-Feature Classification Matrix

| # | Feature ID | Feature Name | Category | Actual Status | Live Route Preserved (If Any) | Sidebar Locked Item? |
|---|---|---|---|---|---|---|
| 1 | `buyer-requirements` | Buyer Requirements | Buyer Intelligence | `COMING_SOON` | — | Yes (`Workspace`) |
| 2 | `smart-property-matching` | Smart Property Matching | Buyer Intelligence | `COMING_SOON` | — | Yes (`Property Management`) |
| 3 | `intelligent-lead-scoring` | Intelligent Lead Scoring | Buyer Intelligence | `COMING_SOON` | — | Yes (`Lead Quality`) |
| 4 | `duplicate-lead-detection` | Duplicate Lead Detection | Lead Quality | `COMING_SOON` | — | Yes (`Lead Quality`) |
| 5 | `lead-verification-quality` | Lead Verification & Quality | Lead Quality | `COMING_SOON` | — | Yes (`Lead Quality`) |
| 6 | `lead-disputes-protection` | Lead Disputes & Protection | Lead Quality | `COMING_SOON` | — | Yes (`Lead Quality`) |
| 7 | `lead-import-export` | Lead Import & Export | Lead Quality | `COMING_SOON` | — | Yes (`Lead Quality`) |
| 8 | `whatsapp-crm` | WhatsApp CRM | Communication | `COMING_SOON` | — (`rollout-gate.ts` locked in prod) | Yes (`Communication`) |
| 9 | `unified-communication-inbox` | Unified Communication Inbox | Communication | `COMING_SOON` | `/dashboard/broker/inbox` shown ONLY if `whatsappInboxEnabled` flag is true | Yes (`Communication`) |
| 10 | `calendar-and-reminders` | Calendar & Reminders | Communication | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/leads` (Sales Calendar & Follow-Ups live) | No (Preserved Live) |
| 11 | `customer-activity-timeline` | Customer Activity Timeline | Communication | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/leads/[id]` (Lead Activity Timeline live) | No (Preserved Live) |
| 12 | `ai-broker-assistant` | AI Broker Assistant | AI & Automation | `COMING_SOON` | — | Yes (`AI & Automation`) |
| 13 | `ai-voice-calling-agent` | AI Voice Calling Agent | AI & Automation | `COMING_SOON` | — | Yes (`AI & Automation`) |
| 14 | `automation-builder` | Automation Builder | AI & Automation | `COMING_SOON` | — | Yes (`AI & Automation`) |
| 15 | `ai-description-generator` | AI Property Description Generator | AI & Automation | `COMING_SOON` | — | Yes (`AI & Automation`) |
| 16 | `bulk-property-upload` | Bulk Property Upload | Property Marketing | `COMING_SOON` | — | Yes (`Property Management`) |
| 17 | `property-brochure-generator` | Property Brochure Generator | Property Marketing | `COMING_SOON` | — | Yes (`Property Management`) |
| 18 | `advanced-property-sharing` | Advanced Property Sharing | Property Marketing | `COMING_SOON` | Single-listing public URLs remain live | Yes (`Property Management`) |
| 19 | `property-expiry-renewal` | Property Expiry & Renewal Management | Property Marketing | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/properties` & `/listing-checkout` (30-day packs & ₹49 renewals live) | No (Preserved Live) |
| 20 | `public-broker-profile` | Public Broker Profile | Property Marketing | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/profile` & `/broker/[publicIdentifier]` live | No (Preserved Live) |
| 21 | `team-management` | Team Management | Team & Collaboration | **`AVAILABLE`** | `/dashboard/broker/agency`, `/agency/team`, `/invitations`, `/assignments` live | No (Preserved Live) |
| 22 | `lead-assignment` | Lead Assignment & Auto-Routing | Team & Collaboration | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/leads` (manual & bulk assign live) | No (Preserved Live) |
| 23 | `broker-network` | Broker Network | Team & Collaboration | `COMING_SOON` | — | Yes (`Broker Network`) |
| 24 | `co-brokerage-shared-deals` | Co-Brokerage & Shared Deals | Team & Collaboration | `COMING_SOON` | — | Yes (`Broker Network`) |
| 25 | `advanced-team-performance` | Advanced Team Performance | Team & Collaboration | `PARTIALLY_IMPLEMENTED` | `/dashboard/broker/analytics` (Agent Lead Conversion & Views live) | No (Preserved Live) |

## Non-Negotiable Preservation Verified
- **Zero existing operational routes were locked, hidden, or duplicated.**
- **`src/modules/features/registry.ts`, `src/modules/features/service.ts`, and `src/modules/whatsapp-ai/rollout-gate.ts` remain untouched.**
- Additionally fixed a production dead-end risk by passing `whatsappInboxEnabled={isWhatsappAiModuleEnabled()}` from [`src/app/dashboard/layout.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/layout.tsx) into `BrokerDashboardShell`, preventing brokers from seeing a 404 `Inbox` link when the rollout gate is locked.
