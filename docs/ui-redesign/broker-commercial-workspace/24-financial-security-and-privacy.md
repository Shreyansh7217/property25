# 24 — Financial Security & Privacy

## 1. Live Production Authorization Guards Verified (`next start`)

| Target Route / Endpoint | Unauthenticated Production Response | Enforcement |
|---|---|---|
| `/dashboard/broker/payments` | `307` (Redirect to sign-in) | `requireListingBroker()` |
| `/dashboard/broker/listing-checkout` | `307` (Redirect to sign-in) | `requireListingBroker()` |
| `/dashboard/broker/payments/ord_1` | `307` (Redirect to sign-in) | `requireListingBroker()` |
| `/api/payments/history` | `401 Unauthorized` | `listingRoute` + `requireListingCustomer()` |
| `/dashboard/billing` | `307` (Redirect to sign-in; `404` once authenticated via `rollout-gate.ts`) | Middleware auth guard + `rollout-gate.ts` hard production lockout preserved |
| `/design-system/showroom/broker-commercial-workspace` | `404 Not Found` | Strict `NODE_ENV !== "development"` `notFound()` guard |

---

## 2. Core Financial Security Invariants Preserved

- **Zero Client Price Trust:** `/api/payments/create-order` accepts only `{ batchId }` and computes exact integer paise totals server-side from `LISTING_FEES` & `ListingPricing`.
- **Zero Secret Leakage:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` stay strictly server-side; `ListingPayment` responses strip internal `signatureVerified` flags (`select("-signatureVerified")`); UI never logs or stores card numbers, CVV, or UPI PINs.
- **Cross-Broker Isolation:** Every MongoDB query filters strictly by `brokerId === actor.userId!`; `GET /api/payments/[id]/receipt` enforces `Cache-Control: no-store` and owner check (`404` for other brokers).
- **Zero Rollout Bypass:** `src/modules/billing/rollout-gate.ts` untouched; no production subscriptions/invoices bypass exists.
