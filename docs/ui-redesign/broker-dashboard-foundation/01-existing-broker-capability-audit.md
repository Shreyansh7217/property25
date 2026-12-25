# 01 — Existing Broker Capability Audit (Prompt 29 / Phase 7)

## Audit Scope & Ground Truth Method
Before designing or implementing any Phase 7 broker dashboard architecture, we audited every existing broker route, layout, API endpoint, service module, validation schema, payment contract, and automated test across `/Users/sumitthakur/Desktop/99 Acres Replica`.

## Verified Production Broker Modules

| Capability Area | Verified Production Files | Status |
| :--- | :--- | :--- |
| Broker Layout & Shell | `src/app/dashboard/layout.tsx`, `src/app/dashboard/broker/layout.tsx`, `src/components/dashboard/dashboard-frame.tsx` | Active — upgraded with `BrokerDashboardShell` for `/dashboard/broker*` |
| Business Overview | `src/app/dashboard/broker/page.tsx`, `src/components/broker/broker-overview-view.tsx`, `src/modules/broker/service.ts` (`getBrokerDashboardOverview`) | Active — rebuilt into architectural SaaS overview |
| Portfolio & Properties | `/dashboard/broker/properties`, `/properties/new`, `/properties/[id]`, `/edit`, `/preview`, `/analytics`, `/pending-approvals`, `/views` | Active — preserved (full console redesign scheduled for Prompt 31) |
| Leads & CRM | `/dashboard/broker/leads`, `/leads/[id]`, `/inbox`, `src/components/broker/broker-leads-console.tsx`, `listBrokerLeads`, `assignBrokerEnquiry` | Active — preserved (full CRM workspace redesign scheduled for Prompt 30) |
| Analytics Engine | `/dashboard/broker/analytics`, `/api/broker/analytics?rangeDays=7\|30\|90`, `getBrokerAnalyticsOverview` | Active — integrated directly into Overview 7D/30D/90D interactive chart |
| Agency & Team | `/dashboard/broker/agency`, `/team`, `/invitations`, `/assignments`, `src/modules/agency/service.ts` | Active — preserved with role-scoped permissions (`OWNER`, `ADMIN`, `MANAGER`, `AGENT`, `STAFF`) |
| ₹25 Listing Pack & Payments | `/dashboard/broker/listing-checkout`, `/payments`, `/payments/[id]`, `/payment-success`, `/payment-failed`, `src/modules/listing-payments/service.ts`, `rules.ts` | Active — integrated into Overview offer & recent orders card |
| Verification & Account | `/dashboard/broker/profile`, `/verification`, `/notifications`, `/settings`, `/support` | Active — wired cleanly into sidebar, header bell, and account menu |

## Verified Unsupported Capabilities (Explicitly Excluded — Zero Fabrication)
- Broker wallet balance / prepaid credit ledger (not implemented in backend).
- Recurring SaaS subscriptions or auto-billing (Property25 uses per-batch ₹25/listing and ₹49 renewal Razorpay orders).
- Downloadable PDF invoices (only authenticated payment detail pages at `/dashboard/broker/payments/[id]` exist).
- Automated broker commission/revenue calculation or GCI tracking.
- Period-over-period percentage growth deltas (`+12% vs last month`) — backend returns current period totals (`7d/30d/90d`) without prior-period comparison endpoints, so zero synthetic percentages are shown.

## Baseline Defects Identified & Resolved
1. **Heavy dark gradient header banner** (`from-[#6B1D2F] via-[#541524] to-[#110D10]` with `#E6CC80` gold text) replaced with a light architectural `DashboardPageHeader`.
2. **Non-collapsible legacy card sidebar** inside `DashboardFrame` replaced for `/dashboard/broker*` with full-height collapsible `BrokerDashboardShell` (`252px` ↔ `72px`) with `localStorage` persistence and Radix tooltips.
3. **Bolted-on duplicate unstyled blocks** in `src/app/dashboard/broker/page.tsx` (`Recently added properties` and raw `Recent payments`) consolidated into `BrokerOverviewView`, eliminating a redundant `listManagedProperties` DB query and unifying visual hierarchy.
4. **Static SVG chart** upgraded to interactive `BrokerPortfolioChart` with real `7D / 30D / 90D` range switching via `/api/broker/analytics`, keyboard/mouse focus inspection, and honest empty/error states.
5. **Legacy dev copy leak** (`"Prompt 13"` in default CMS CRM empty description) sanitized safely at render time without mutating backend validation defaults tested by `tests/broker-agency.test.ts`.
