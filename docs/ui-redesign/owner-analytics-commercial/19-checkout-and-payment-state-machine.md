# 19 — Checkout & Payment State Machine

**Components:** `src/components/broker/listing-checkout.tsx` (`workspace="owner"`), `src/components/broker/listing-payment-detail.tsx` (`workspace="owner"`).

## 1. Checkout Lifecycle Phases (`CheckoutFlowPhase`)

1. **`READY`:** Owner selects 1 eligible draft (`₹99.00 · 30 days`) or 1 active/expired listing to renew (`₹149.00 · 30 days`).
2. **`SAVING_BATCH`:** Calls `POST /api/listing-batches` (or `PATCH`), validates property completeness server-side, locks an authoritative server quote (`unitAmountPaise`, `subtotalPaise`, `taxPaise`, `totalPaise`), and persists batch reference to `property25-listing-batch:owner`.
3. **`CREATING_ORDER`:** Calls `POST /api/payments/orders` to create/resume an idempotent Razorpay order (`submittingRef` prevents double-click duplicate submissions).
4. **`OPENING_GATEWAY`:** Opens Razorpay's hosted Checkout modal (`https://checkout.razorpay.com/v1/checkout.js`). Property25 never renders custom card/CVV/UPI PIN inputs.
5. **`VERIFYING_PAYMENT`:** Submits Razorpay callback (`razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`) to server HMAC verification before transitioning to `/dashboard/owner/payment-success?order=[id]`.

## 2. Authoritative Order Status States Verified Visually

| Order Status | UI Treatment | User Actions | Screenshot Evidence |
| --- | --- | --- | --- |
| `CAPTURED` (`viewContext="success"`) | Emerald `Captured · Paid`, `"Payment Confirmed"`, exact breakdown, related property entitlement & 30-day expiry, chronological payment timeline | `Download Payment Acknowledgement`, `Check Payment Status`, `My Properties` (or `Submit Paid Listings` if unsubmitted) | `14-owner-payment-success-1440.png` |
| `PENDING` / `CREATING` | Amber `Pending Payment`, `"Awaiting Payment Confirmation"`, explicit `DuplicatePaymentGuardBanner` warning owner NOT to pay twice | `Check Payment Status` (live server reconciliation via `POST /api/payments/[id]`), `Continue Same Payment Order`, `My Properties` | `15-owner-payment-pending-1440.png` |
| `FAILED` (`viewContext="failed"`) | Destructive `Payment Failed`, exact persisted `failureReason` displayed honestly, drafts preserved | `Check Payment Status`, `Continue Same Payment Order`, `My Properties`, `Billing Support` | `16-owner-payment-failed-1440.png` |
| `REFUNDED` / `PARTIALLY_REFUNDED` | Neutral/slate refund badge, timeline entry confirming entitlement/period update | Inspect order, `My Properties`, `Billing Support` | Verified via `tests/phase33-broker-commercial-workspace.test.tsx` |
