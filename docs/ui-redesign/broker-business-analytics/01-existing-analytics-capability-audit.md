# 01 — Existing Broker Analytics Capability Audit

## 1. Audited Routes, Services, and API Endpoints

| Surface / Endpoint | File Path | Status | Exact Current Behavior |
|---|---|---|---|
| Broker Business Analytics Page | [`src/app/dashboard/broker/analytics/page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/analytics/page.tsx) | **Supported & Upgraded** | Authenticated SSR route guarded by `requireVerifiedBrokerOrOnboardingUser(actor)`. Loads `getBrokerAnalyticsOverview(actor, 30)`, `getBrokerCrmAnalytics(actor, 30)`, and optional authorized MongoDB `ListingOrder` expenditure (`7D/30D/90D`). |
| Property Views Alias Route | [`src/app/dashboard/broker/views/page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/views/page.tsx) | **Supported & Upgraded** | Direct re-export of `/dashboard/broker/analytics/page.tsx` (`export { default, dynamic }`), automatically inheriting the upgraded workspace and new `loading.tsx`. |
| Broker Analytics API | [`src/app/api/broker/analytics/route.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/broker/analytics/route.ts) | **Supported (Preserved)** | `GET ?rangeDays=7|30|90`, validated strictly via `ownerAnalyticsQuerySchema`. Returns `totals`, daily `series[]`, `topProperties[]`, and `byAgentSummary[]`. |
| Broker CRM Analytics API | [`src/app/api/broker/crm-analytics/route.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/broker/crm-analytics/route.ts) | **Supported (Preserved)** | `GET ?days=7|30|90`. Returns `summary`, `byStatus[]`, `bySource[]`, and `byAgent[]`. |
| Broker Overview Service | [`src/modules/broker/service.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/broker/service.ts) | **Supported (Preserved)** | `getBrokerAnalyticsOverview()` aggregates Prisma `PropertyAnalyticsDaily` and `Property` records strictly inside `resolveBrokerPropertyScope(actor)`. |
| CRM Analytics Service | [`src/modules/crm/lead-crm-service.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/lead-crm-service.ts) | **Supported (Preserved)** | `getBrokerCrmAnalytics()` aggregates up to 2,000 recent `Lead` records plus `LeadSiteVisit` and `LeadFollowUp` records within authorized brokerage scope. |
| Listing Order Commercial Store | [`src/modules/listing-payments/model.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/listing-payments/model.ts) | **Supported (Read-Only Reuse)** | MongoDB `ListingOrder` ledger tracks Razorpay-verified listing packs (`₹25/listing`, `INITIAL`) and 30-day renewals (`₹49/listing`, `RENEWAL`) with exact integer `totalPaise`. |
| Per-Property Analytics Route | `/dashboard/broker/properties/[id]/analytics` | **Supported (Linked)** | Linked from every row/card in Top Performing Properties (`Inspect ↗`). |

## 2. Pre-Redesign Gaps Identified
1. **Unrendered Real Data:** `crmData.bySource[]` was returned by `/api/broker/crm-analytics` on every request but never rendered in the UI.
2. **Primitive Bar Visual:** Legacy `OwnerAnalyticsChart` rendered raw unlabelled CSS bar columns without hover/keyboard inspection, series toggles, or WCAG data tables.
3. **Unlabeled Time-Scope Mismatch:** Point-in-time `Active Listings` sat beside `30D` period KPIs with no scope pill clarifying why switching `7D/30D/90D` did not alter active inventory.
4. **No Commercial Spend Visibility:** Verified Razorpay `ListingOrder` expenditure was isolated in `/dashboard/broker/payments` with no synchronized `7D/30D/90D` summary inside Business Analytics.
5. **Missing Route Skeletons:** Neither `/dashboard/broker/analytics` nor `/dashboard/broker/views` had `loading.tsx`.

## 3. Confirmed Unsupported Capabilities (Explicitly Not Fabricated)
- Realized broker revenue or commission ledger (property asking prices are NEVER treated as broker revenue).
- Listing search impressions or click-through rate (CTR).
- Custom arbitrary date-range picker or dedicated server prior-period comparison endpoint.
- Historical lead stage-transition cohort table (only current `Lead.status` snapshot exists).
- First-response-time SLA timestamps, lost-lead reason taxonomy, property-category/location breakdown endpoints, paid CPL attribution, CSV/PDF analytics export APIs, saved reports, and scheduled email reports.
