# 16 — Commercial Expenditure Reporting

## 1. Real Verified Payment Integration
`src/app/dashboard/broker/analytics/page.tsx` reads authorized `ListingOrder` records for the signed-in broker via `loadOptionalBrokerExpenditureByRange(actor.userId)` (MongoDB read-only projection wrapped cleanly in `try/catch` so deployments without MongoDB degrade cleanly without crashing SSR).

## 2. Exact Integer-Paise Aggregation (`computeCommercialExpenditureSummary`)
Implemented in [`src/lib/analytics/broker-metric-dictionary.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/analytics/broker-metric-dictionary.ts):
- **Confirmed Spend (`grossCapturedPaise`):** Strictly sums `totalPaise` for orders with `status === "CAPTURED"` within the active `7D | 30D | 90D` window (`capturedAt ?? createdAt`).
- **Breakdown by Commercial Product:**
  - `₹25 New Listing Packs` (`purchaseKind === "INITIAL"` — `capturedInitialPaise` + order count)
  - `₹49 Listing Renewals` (`purchaseKind === "RENEWAL"` — `capturedRenewalPaise` + order count)
- **Refunded (`refundedPaise`):** Separately sums `status === "REFUNDED"` orders in the active window alongside `allTimeCapturedPaise` for full audit transparency.
- **Excluded Statuses:** `PENDING`, `FAILED`, `CREATING`, and `CANCELLED` attempts are **strictly excluded** from confirmed expenditure (verified by unit tests in `tests/phase34-broker-business-analytics.test.tsx`).

## 3. UI & Cross-Navigation
- Synchronizes automatically when switching `7D | 30D | 90D`.
- Links directly to `/dashboard/broker/payments` (`Open Payments & Billing ↗`) for invoice details, Razorpay reference lookup, and listing checkout (`₹25`).
- Includes an explicit `Accounting Scope` callout clarifying that Property25 tracks verified platform listing fees only.
