# 20 — Existing Invoices & Payment Acknowledgements (Receipts)

## 1. Honest Document Classification

- **Live Downloadable Payment Acknowledgement (`GET /api/payments/[id]/receipt`):**
  - Available strictly after `order.status === "CAPTURED"` (`409 PAYMENT_NOT_CAPTURED` otherwise; authorized strictly to the owning broker via `getListingPayment(actor, id)`).
  - Downloads `property25-payment-<id>.txt` (`Cache-Control: no-store`) containing: local reference, Razorpay order ID, Razorpay payment ID, exact INR paid amount, property count, captured timestamp, and explicit disclosure: *"This acknowledges the confirmed payment. It is not a tax invoice. Property publication remains subject to admin approval."*
  - Accessible directly from the desktop ledger row icon (`CAPTURED` only), mobile transaction card (`Receipt` button, `CAPTURED` only), slide-over quick transaction drawer (`Acknowledgement`), and transaction detail page (`Download Payment Acknowledgement`).
- **Formal Tax Invoices (Rollout-Locked / Unsupported for Listing Payments):**
  - `/api/billing/invoices/[id]/pdf` belongs exclusively to the rollout-locked `subscriptions_management` module (`rollout-gate.ts`).
  - Both `ListingPaymentHistory` and `ListingPaymentDetail` render `CommercialAcknowledgementNotice` explicitly confirming downloadable documents are **Payment Acknowledgements (not GST tax invoices)** — zero fabricated invoice numbers or fake GSTIN PDFs.
