# 23 — Component Source Registry

**New npm Dependencies Added in Phase 33:** `0` (zero). Existing Razorpay checkout SDK (`https://checkout.razorpay.com/v1/checkout.js`, lazy-loaded on demand) and MIT-licensed Radix UI primitives are reused exclusively.

| Component / Pattern | Production File | Adopted Source Reference URL | License |
|---|---|---|---|
| Data Table / Financial Ledger | `src/components/broker/listing-payment-history.tsx` | https://ui.shadcn.com/docs/components/data-table | MIT |
| Slide-Over Transaction Drawer (`Sheet`) | `src/components/ui/sheet.tsx` | https://ui.shadcn.com/docs/components/sheet | MIT |
| Status & Entitlement Badges | `src/components/broker/broker-commercial-primitives.tsx` | https://ui.shadcn.com/docs/components/badge | MIT |
| Financial Formatters, Offer Card & Skeletons | `src/components/broker/broker-commercial-primitives.tsx` | Custom Property25 architecture | Internal |
| Focused 60/40 Razorpay Checkout | `src/components/broker/listing-checkout.tsx` | Custom Property25 architecture + Razorpay Checkout SDK | Internal / Razorpay |
| Transaction Detail, Reconciliation & Timeline | `src/components/broker/listing-payment-detail.tsx` | Custom Property25 architecture | Internal |
| Route Loading Boundaries | `payments/loading.tsx`, `payments/[id]/loading.tsx`, `listing-checkout/loading.tsx` | Next.js 15 App Router convention | MIT |
