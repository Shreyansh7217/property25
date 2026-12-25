# 28 — Performance Report

## 1. Production Bundle Footprint (`next build` — Next.js 15.5.29)

All Phase 33 commercial routes compiled cleanly with **0 new npm dependencies** and **103 kB** shared First Load JS:

| Route | Route Size | First Load JS | Notes |
|---|---|---|---|
| `/dashboard/broker/listing-checkout` | `3.44 kB` | `139 kB` | Razorpay SDK (`checkout.js`) lazy-loaded strictly on Pay click; `0 B` loaded on unrelated routes |
| `/dashboard/broker/payments` | `2.56 kB` | `152 kB` | Ledger + Offer Card + Slide-Over Quick Drawer + Zero-Duplicate Mobile Cards |
| `/dashboard/broker/payments/[id]` | `3.46 kB` | `144 kB` | Transaction Detail + Reconciliation + Itemized Entitlements + Persisted Timeline |
| `/dashboard/broker/payment-success` | `3.46 kB` | `144 kB` | Reuses shared `ListingPaymentDetail` chunk |
| `/dashboard/broker/payment-failed` | `3.46 kB` | `144 kB` | Reuses shared `ListingPaymentDetail` chunk |
| `/dashboard/owner/listing-checkout` & `/payments*` | `2.56–3.46 kB` | `139–152 kB` | Shared components preserve full owner ₹99/₹149 workspace compatibility |

---

## 2. Runtime Responsiveness & Network Efficiency

- **On-Demand Payment SDK Loading:** `https://checkout.razorpay.com/v1/checkout.js` is injected once lazily inside `loadCheckout()` only after the user intentionally initiates payment (`pay()`), keeping initial page load fast and clean across the entire broker dashboard.
- **Zero-Duplicate Mobile DOM:** `ListingPaymentHistory` uses `window.matchMedia("(max-width: 767px)")` to unmount the desktop table on mobile rather than rendering hidden duplicate rows.
- **Race-Safe Filtering (`AbortController` + Sequence Counter):** Prevents stale status-filter or pagination responses from overwriting newer ledger views.
- **Immediate Route Skeletons (`loading.tsx`):** `CommercialPaymentsSkeleton`, `CommercialPaymentDetailSkeleton`, and `CommercialCheckoutSkeleton` match final dimensions to eliminate layout shift (CLS) without displaying fake `₹0.00` balances.
