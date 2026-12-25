# 05 — Billing Workspace Architecture

## 1. Supported Route & Navigation Map

Integrated seamlessly into the existing `BrokerDashboardShell` sidebar under **Business**:

| Route | Component | Purpose |
|---|---|---|
| `/dashboard/broker/payments` | `ListingPaymentHistory` (`src/components/broker/listing-payment-history.tsx`) | Primary commercial hub: header, honest 3-card summary + pricing rules + ₹25 Offer Card, status tabs, enterprise ledger table / mobile cards, slide-over quick drawer, and legal disclosure. |
| `/dashboard/broker/payments/[id]` | `ListingPaymentDetail` (`src/components/broker/listing-payment-detail.tsx`) | Dedicated transaction receipt, Razorpay reconciliation (`Check Payment Status`), paid listing submission (`Submit Paid Listings for Approval`), itemized entitlements, and persisted timeline. |
| `/dashboard/broker/listing-checkout` | `ListingCheckout` (`src/components/broker/listing-checkout.tsx`) | Focused 60/40 Stripe × Razorpay batch & renewal checkout (`?batch=<id>` resume, `?renew=<propertyId>` renewal mode). |
| `/dashboard/broker/payment-success` | `ListingPaymentDetail` (`viewContext="success"`) | Server-verified `CAPTURED` confirmation page (redirects non-captured orders back to `/payments/[id]`). |
| `/dashboard/broker/payment-failed` | `ListingPaymentDetail` (`viewContext="failed"`) | Safe failure recovery page preserving batch/order ID without encouraging duplicate payments. |

- Dedicated App Router `loading.tsx` skeletons added at `payments/loading.tsx`, `payments/[id]/loading.tsx`, and `listing-checkout/loading.tsx`.
- Unsupported destinations (wallet, credit store, rollout-locked `/dashboard/billing`) are deliberately excluded from broker navigation.
