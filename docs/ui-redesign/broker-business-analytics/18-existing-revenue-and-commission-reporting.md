# 18 — Existing Revenue and Commission Reporting

## 1. Repository & Database Verification
Full inspection of Prisma models (`prisma/schema.prisma`), MongoDB models (`src/modules/listing-payments/model.ts`), and all `/api/broker/*` route handlers confirmed:
- **Zero Brokerage Revenue Table:** There is no realized broker revenue ledger, deal settlement value field, or brokerage invoice table in the database.
- **Zero Commission Ledger:** There is no commission rate (`%`), commission split, or commission payout model for agency brokers or sub-agents.
- **Property Asking Prices Are NOT Revenue:** `Property.price` represents an owner/seller asking price or monthly rent ask — never realized brokerage income or commission earned.

## 2. Strict Financial Honesty Implementation
- Zero fake "Estimated Revenue", "Projected Commission", or "Pipeline Deal Value (₹ Cr)" widgets exist anywhere in `/dashboard/broker/analytics`.
- The **Commercial Listing Expenditure** section renders a permanent, high-clarity **Accounting Scope** boundary banner:
  > *"Accounting Scope: Property25 records verified listing fees paid on the platform. Realized brokerage commissions, deal revenue, and paid ad-impression ROI are not tracked in this release—property asking prices are never counted as broker revenue."*
- Verified by automated tests in [`tests/phase34-broker-business-analytics.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/phase34-broker-business-analytics.test.tsx).
