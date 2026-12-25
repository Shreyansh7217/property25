# 02 — Owner vs. Broker Enquiry Architecture

## Intentional Product Differentiation
Property25 separates individual **Property Owner direct enquiries** from the **Broker Lead CRM** at both the domain and interface levels:

| Dimension | Broker Workspace (`/dashboard/broker/leads`) | Property Owner Workspace (`/dashboard/owner/enquiries`) |
| --- | --- | --- |
| Primary Audience | Real estate agencies, sub-agents, brokerage managers | Individual homeowners and landlords |
| Record Semantics | Commercial agency leads (`Lead` pipeline + assignment) | Direct buyer/tenant property enquiries (`Enquiry` + linked `SiteVisit`) |
| Monetization / Entitlements | Broker lead acquisition, agency memberships, ₹25 offers | Direct property inquiries — **zero** broker ₹25 lead-pack gating or wallet lock |
| Workflow Model | Multi-column Kanban pipeline, bulk agent assignment, lead priority (`HOT`/`WARM`/`COLD`), broker follow-up queues | Calm 2-panel **Buyer Enquiries Inbox** + chronological **Site Visits & IST Schedule** workspace |
| Tone & Terminology | "Lead Pipeline", "Qualified", "Closed Won", "Assign Agent" | "Buyer enquiries", "Responded", "Visit Scheduled", "In Discussion", "Closed", "Not Proceeding" |
| Contact & Privacy Rules | Agency STAFF redaction + broker entitlement rules | Direct owner scoping (`recipientUserId` / owned listing) + restricted contact fallback when phone/email absent |
| Route & Module Isolation | Loads broker CRM components & locked 18 Broker OS roadmap items | Zero broker CRM imports (`4.95 kB` page / `198 kB` First Load JS); zero broker locked items in owner sidebar |

## Shared Foundations Reused Safely
- Deterministic IST date/calendar math (`src/lib/crm/ist-calendar.ts`) — zero business-logic coupling to broker commercial rules.
- Approved Property25 brand design system (`.property25-theme.property25-owner-shell`, Ivory Creme `#F8F4EA`, Burgundy Prime `#6B0F29`, Slate Blue `#2F4A64` via `text-slate-blue-700`, Deep Slate `#1E2936`, Soft Gray `#D5D9DD`).
- Accessible Radix UI primitives (`Dialog`, `AlertDialog`, `Sheet`, `Popover`, `Badge`, `Button`).
