# 03 — Fintech & Billing Competitor Research

## 1. Platforms & Official Documentation Researched

| Reference Platform | Official Source Inspected | Key Financial UX Patterns Adopted |
|---|---|---|
| **Stripe Billing & Checkout** | `https://stripe.com/`, `https://docs.stripe.com/` | 60/40 split checkout with sticky Order Summary; explicit Subtotal → Tax → Total hierarchy; icon + semantic soft-color status pills (never color alone); slide-over transaction detail drawer (`Sheet`) preserving ledger context; instant disabled processing CTAs preventing double-clicks. |
| **Razorpay India Checkout & Reconciliation** | `https://razorpay.com/`, `https://razorpay.com/docs/` | Dedicated Pending / Late-Auth / Reconciling UX for Indian UPI & NetBanking latency (*"Do not pay again — Check payment status"*); transparent Razorpay hosted modal disclosure (UPI, Cards, Net Banking, Wallets); safe human-readable failure recovery preserving the exact order/batch. |
| **Zoho Billing** | `https://www.zoho.com/billing/` | Master payment ledger with right-aligned tabular INR amounts, copyable transaction/gateway IDs, itemized line-item entitlements, and explicit distinction between Payment Acknowledgements and formal Tax Invoices. |
| **Shopify Admin** | `https://www.shopify.com/` | Compact top summary strip + horizontal status tab bar (`All`, `Captured`, `Pending`, `Reconciling`, `Failed`, `Refunded`, `Partially Refunded`) + chronological persisted event timeline. |
| **Wise & Indian PropTech Benchmarks** | `https://wise.com/`, 99acres, Housing.com, Property Finder, Bayut | Transparent upfront rupee pricing (`₹25.00 / new listing`, `₹49.00 / renewal`), zero hidden charges, zero fake savings or manipulative countdown timers, and clear 30-day listing entitlement disclosures. |
