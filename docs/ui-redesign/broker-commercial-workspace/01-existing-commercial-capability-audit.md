# 01 — Existing Commercial Capability Audit

**Phase:** Super Master Prompt 33/50 — Broker Commercial Workspace  
**Audited Date:** 2026-12-16  
**Scope:** Complete ground-truth inventory of every live, rollout-locked, and absent monetization capability in Property25.

---

## 1. Live Production Commercial Capabilities (MongoDB + Razorpay)

| Capability | Status | Route / API | Authoritative Backing Service |
|---|---|---|---|
| **Broker ₹25 New Listing Pack** | **Live** | `/dashboard/broker/listing-checkout`, `POST/PATCH /api/listing-batches`, `POST /api/payments/create-order` | `src/modules/listing-payments/service.ts` (`LISTING_FEES.BROKER.initial = 2500` paise, min `5` properties = `₹125.00`, max `100`, `30` days live after approval) |
| **Broker ₹49 Listing Renewal** | **Live** | `/dashboard/broker/listing-checkout?renew=<id>` | `LISTING_FEES.BROKER.renewal = 4900` paise, min `1`, max `100`, `30`-day visibility extension |
| **Self Owner ₹99 / ₹149 Listing Checkout** | **Live (Shared Components)** | `/dashboard/owner/listing-checkout` (`workspace="owner"`) | `LISTING_FEES.OWNER.initial = 9900`, `renewal = 14900`, exactly `1` property |
| **Payment History Ledger** | **Live** | `/dashboard/broker/payments`, `GET /api/payments/history?status=&page=` | `listingPaymentHistory()` (`ListingOrder`, sorted `createdAt: -1`, `pageSize: 20`, 6 authoritative statuses) |
| **Transaction Detail, Reconciliation & Submission** | **Live** | `/dashboard/broker/payments/[id]`, `GET/POST /api/payments/[id]`, `POST /api/payments/[id]/submit` | `getListingPayment()`, `reconcileListingOrder()` (queries Razorpay API), `submitPaidListings()` |
| **Payment Outcome Routes** | **Live** | `/dashboard/broker/payment-success?order=`, `/dashboard/broker/payment-failed?order=` | Enforces `CAPTURED` on success (redirects non-captured to `/payments/[id]`) |
| **Downloadable Payment Acknowledgement** | **Live** | `GET /api/payments/[id]/receipt` | Plain-text `property25-payment-<id>.txt` (`409` if not `CAPTURED`); explicitly discloses it is **not a GST tax invoice** |
| **Razorpay Verification & Webhooks** | **Live** | `POST /api/payments/verify`, webhook handler `processListingWebhook()` | HMAC SHA-256 signature verification + `assertCapturedPayment` + `ListingWebhookEvent` idempotency |
| **Public ₹25 Early-Access Offer** | **Live (Lead Capture)** | Homepage & `/post-property` popup (`src/components/home/broker-promo-section.tsx`) | Interest registration only (no payment collected; explicit phone/WhatsApp consent) |

---

## 2. Rollout-Locked Commercial Module (Preserved Untouched)

- `src/modules/billing/` (`/dashboard/billing`, `/api/billing/plans`, `/api/billing/checkout`, `/api/billing/subscriptions/[id]/cancel`, `/api/billing/invoices/[id]/pdf`, `/api/billing/promotions`): Strictly locked in production via `src/modules/billing/rollout-gate.ts` (`isMonetizationFeatureEnabled()` returns `false` when `NODE_ENV === "production"` or `PUBLIC_LAUNCH_MODE=true` → `/dashboard/billing` returns **`404`**). Untouched per governance rules.

---

## 3. Confirmed Unsupported Capabilities (Honestly Omitted)

- Stored-value Wallet & Wallet Top-Up ledger
- Platform Credit balance & Credit Pack purchases
- Direct Pay-Per-Lead purchase / paid contact unlock checkout (buyer enquiries arrive organically to brokers for published properties)
- Paid Featured / Spotlight listing promotions (rollout-locked)
- Self-serve Broker Refund initiation API (refunds are issued via Razorpay / Admin and synced via webhook/reconciliation)
- GST Tax Invoice PDF generation for listing payments
- Coupon / discount code API, saved cards / billing GSTIN profile CRUD, or CSV transaction export
