# 25 — Functional Test Results

**Verification Date:** 2026-12-16  
**Status:** All Phase 33 UI & financial tests, Razorpay backend integration suites, static checks, production build, and live production authorization guards **PASSED** (1 pre-existing unrelated date-window test failure transparently disclosed below).

---

## 1. Phase 33 Automated Suite (`tests/phase33-broker-commercial-workspace.test.tsx` — 8/8 PASS)

1. Exact integer-paise Indian currency formatting (`₹25.00`, `₹125.00`, `₹1,250.00`, `₹12,500.00`, `₹1,25,000.00`, `₹25.99`, `-₹49.00`, `USD 50.00`) cross-checked with authoritative `calculateListingPrice(5, 2500, 1800) → ₹147.50`.
2. Authoritative 6-state payment status mapping (`CAPTURED`, `PENDING`, `CREATING`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`), purchase kind labels (`₹25`/`₹49`/`₹99`/`₹149`), payment methods (`UPI`, `Net Banking`, fallback), and entitlement item states.
3. `ListingPaymentHistory` billing overview, transparent `₹25.00` offer card, exact ledger amounts, receipt download strictly gated to `CAPTURED`, and Stripe-style slide-over quick transaction drawer (`Inspect`).
4. Honest paginated summary labeling (`Captured (This Page)` when `total > 20`), status tab filtering (`Failed`), recoverable error alert, and `Retry` recovery.
5. `ListingCheckout` minimum-5 broker pack enforcement, authoritative server quote (`₹125.00`), incomplete property validation callout (`Complete listing` link), and disabled `Pay` button while any property is invalid.
6. `ListingCheckout` active verification banner (`VERIFYING_PAYMENT`) and `DuplicatePaymentGuardBanner` + `Open Existing Payment Order` link when an order already exists for the batch.
7. `ListingPaymentDetail` `CAPTURED` confirmation screen, `UPI` payment method, `Recorded Payment Timeline`, explicit non-tax-invoice disclosure, `Download Payment Acknowledgement` link, and `Submit Paid Listings for Approval` flow.
8. `ListingPaymentDetail` uncertain `PENDING` duplicate-payment guard (hides acknowledgement download, executes `Check Payment Status`), `FAILED` safe retry link, and `REFUNDED` revocation display (`Visibility period revoked`, `Allocation Revoked (Refunded)`).

---

## 2. Backend Payment Sandbox / Integration & Full Repository Verification

| Verification Gate | Scope / Command | Result |
|---|---|---|
| TypeScript Check | `npm run typecheck` | **PASS** (`0` errors) |
| ESLint Check | `npm run lint` (`--max-warnings=0`) | **PASS** (`0` errors, `0` warnings) |
| Production Build | `npm run build` | **PASS** (`✓ Compiled successfully in 98s`, `40/40` static pages) |
| Razorpay Pricing & Capture Rules | `tests/listing-payments-rules.test.ts` | **PASS** (`32/32` tests) |
| Razorpay MongoDB Integration, HMAC, Webhooks, Idempotency & Refunds | `tests/listing-payments-database.test.ts` | **PASS** (`63/63` tests — isolated sandbox/mock gateway; zero real charges) |
| Phase 33 + Phase 24 + UI Readiness Suite | 5 test files | **PASS** (`118/118` tests) |
| Full Repository Test Sweep | `npm test` + targeted rerun | **`911 / 912` runnable tests PASS** (`123/124` runnable files passed, `3` skipped) |
| Live Production Route & API Guards | `next start -p 3097` | `/dashboard/broker/payments` → `307`, `/dashboard/broker/listing-checkout` → `307`, `/dashboard/broker/payments/ord_1` → `307`, `/api/payments/history` → `401`, `/dashboard/billing` → `307` (locked `404` when authed), `/design-system/showroom/broker-commercial-workspace` → `404` |

---

## 3. Transparent Disclosure — Pre-Existing Unrelated Failure & Sandbox Boundary

- `tests/broker-agency.test.ts:884` (`periodViews` expects `12`, gets `0`): Pre-existing unrelated test with hardcoded `2026-11-15` seed date (31 days before `2026-12-16`). Untouched outside Phase 33 scope.
- Live Razorpay hosted checkout testing against real credentials was deliberately avoided per Section 103 (no real charges/cards/UPI); all order creation, HMAC verification, webhook idempotency, capture validation, and refund revocation flows were verified through Property25's isolated test suite (`listing-payments-database.test.ts`, `63/63` PASS).
