# 01 — Existing Property Owner Capability Audit

**Phase:** Super Master Prompt 39 of 50 (Phase 8 — Property Owner Dashboard)  
**Scope:** Deep technical inventory of all real, operational Property Owner analytics, commercial, renewal, payment, and property utility capabilities in the Property25 codebase prior to and following Phase 39.

---

## 1. Existing Owner Analytics Routes & APIs Audited

| Capability | Actual Code Source | Status Before Phase 39 | Status After Phase 39 |
| --- | --- | --- | --- |
| Portfolio analytics service | `src/modules/properties/analytics-service.ts` (`getOwnerAnalyticsOverview`) | Live backend API (`7`/`30`/`90` day UTC buckets) | Wired to dedicated `/dashboard/owner/analytics` workspace (`OwnerPerformanceWorkspace`) |
| Portfolio analytics REST API | `src/app/api/owner/analytics/route.ts` (`GET ?rangeDays=7\|30\|90`) | Live, session-authenticated | Consumed dynamically by timeframe switcher & property scope reset |
| Single-property analytics service | `src/modules/properties/analytics-service.ts` (`getOwnerPropertyAnalytics`) | Live backend API (includes `siteVisitCount`) | Exposed completely in both `/dashboard/owner/analytics` and `/dashboard/owner/properties/[id]/analytics` |
| Single-property analytics REST API | `src/app/api/owner/properties/[id]/analytics/route.ts` | Live, enforces strict ownership (`assertCanAccessProperty`) | Consumed by property selector and single-property report view |
| Single-property analytics page | `src/app/dashboard/owner/properties/[id]/analytics/page.tsx` | Basic 4-card view missing `siteVisitCount`, mislabeled `"Real-time"` | Upgraded `OwnerPropertyAnalyticsView` with 5 KPIs, honest UTC deduplication disclosure, interactive chart, CSV export |
| Portfolio performance route | `src/app/dashboard/owner/analytics/page.tsx` | **Missing** (analytics only partially embedded on overview) | **Created** full portfolio performance & multi-property comparison workspace |
| Owner overview summary card | `src/components/owner/owner-overview-view.tsx` | Embedded `OwnerAnalyticsChart`, no link to full report | Upgraded interactive chart + direct `"Full Report"` link to `/dashboard/owner/analytics` |

---

## 2. Existing Owner Commercial, Payment & Renewal Capabilities Audited

| Capability | Actual Code Source | Verified Authoritative Rule |
| --- | --- | --- |
| Self-Owner new 30-day listing fee | `src/modules/listing-payments/rules.ts:133` (`LISTING_FEES.OWNER.initial`) | **`₹99.00` (`9900` paise)** per property; `LISTING_DAYS = 30`; max `1` draft per owner order |
| Self-Owner 30-day renewal fee | `src/modules/listing-payments/rules.ts:133` (`LISTING_FEES.OWNER.renewal`) | **`₹149.00` (`14900` paise)** per property; extends active/paused/expired listing by 30 days |
| Broker ₹25 Offer | `src/modules/listing-payments/rules.ts:133` (`LISTING_FEES.BROKER`) | Strictly `BROKER` (`₹25.00` × min 5 = `₹125.00`; renewal `₹49.00`). Never exposed to owners |
| Owner payments ledger page | `src/app/dashboard/owner/payments/page.tsx` | Uses `ListingPaymentHistory workspace="owner"` + server-fetched `expiringProperties` |
| Owner checkout & renewal page | `src/app/dashboard/owner/listing-checkout/page.tsx` | Uses `ListingCheckout workspace="owner"` (`?batch=` and `?renew=`) |
| Payment detail, success & failure | `src/app/dashboard/owner/payments/[id]/page.tsx`, `payment-success/page.tsx`, `payment-failed/page.tsx` | Server-verified Razorpay HMAC/order lookup; downloadable non-GST Payment Acknowledgement (`/api/payments/[id]/receipt`) |
| Owner property tools hub | `src/app/dashboard/owner/tools/page.tsx` | **Created** curated hub linking to all 6 verified Prompt 23 public calculators with property prefill |

---

## 3. Baseline Production Defects Discovered & Fixed in Phase 39

1. **Hardcoded Broker Renewal Price Leakage (`src/components/broker/listing-checkout.tsx:696`):** Displayed `"Choose Properties to Renew (₹49.00 each)"` even when `workspace === "owner"` (correct self-owner renewal fee is `₹149.00`). Fixed cleanly via `workspace === "owner"` branching.
2. **Broker Ledger Copy Leakage (`src/components/broker/listing-payment-history.tsx:251`):** Hardcoded `"Authoritative broker ledger"` inside the owner payments summary card. Fixed to `"Authoritative owner ledger"` when `workspace === "owner"`.
3. **Wrong Shell Scope on Owner Transaction Drawer (`src/components/broker/listing-payment-history.tsx:739`):** Transaction quick-inspection `SheetContent` applied `property25-broker-shell` for owners. Fixed to `property25-owner-shell`.
4. **Misleading `"Real-time"` Label (`src/components/owner/owner-property-analytics-view.tsx`):** Previously labeled daily UTC deduplicated buckets as `"Real-time"`. Replaced with honest `"Daily buckets in UTC · 15-minute visitor deduplication · Excludes owner previews & bots"`.
5. **Missing `viewContext` on Payment Outcome Routes:** `payment-success/page.tsx` and `payment-failed/page.tsx` omitted `viewContext="success"` / `"failed"` on `<ListingPaymentDetail />`. Fixed.

---

## 4. Confirmed Unsupported / Hard-Locked Capabilities (Disclosed Honestly)

- **Paid Featured Listings, Boosts & Promotions (`BE-09`):** `advertisement_management`, `subscriptions_management`, and `payments_and_checkout` are hard-locked (`IN_DEVELOPMENT`) in `src/modules/billing/rollout-gate.ts`. Disclosed honestly on `/dashboard/owner/payments` with zero fake purchase cards.
- **Automated Property Valuation (AVM):** `/market-intelligence/valuation` is gated behind `isMarketIntelligenceModuleEnabled()` (`notFound()`). Disclosed honestly on `/dashboard/owner/tools`.
- **Owner Wallet / Platform Credits:** Not implemented in schema or services. Zero fake wallet UI added.
- **Rental Management / Rent Collection (`BE-12`):** Hard-locked; excluded from owner navigation and analytics.
- **Owner Revenue / Rental Income Tracking:** Property25 does not record owner rent receipts or closed sale proceeds; asking prices are never presented as earned revenue.
