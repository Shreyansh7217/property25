# 20 — Payment Acknowledgement, Invoice & Refund Experience

**Endpoints & Components:** `/api/payments/[id]/receipt`, `CommercialAcknowledgementNotice`, `ListingPaymentDetail`, `ListingPaymentHistory`.

## 1. Honest Legal Distinction (Payment Acknowledgement vs. GST Tax Invoice)

- Property25's `/api/payments/[id]/receipt` endpoint generates verified **Payment Acknowledgements** strictly for `CAPTURED` orders owned by the authenticated session.
- Every payment ledger, quick-inspection drawer, and payment detail page displays `CommercialAcknowledgementNotice`:
  > *"Payments are processed and verified through Razorpay. Downloadable documents on this workspace are **Payment Acknowledgements** (not GST tax invoices). Property publication remains subject to Property25 admin moderation approval."*
- Pending, failed, or reconciling orders NEVER show a downloadable receipt button, eliminating broken links or misleading receipts.

## 2. Refund Visibility & Honesty

- Self-service instant refund cancellation is NOT implemented server-side, so zero fake "Cancel & Refund Now" buttons are rendered.
- When an administrator or Razorpay webhook records a `REFUNDED` or `PARTIALLY_REFUNDED` settlement, `ListingPaymentHistory` exposes dedicated `Refunded` and `Partially Refunded` filter tabs and `ListingPaymentDetail` renders the persisted refund status badge, updated entitlement status, and chronological timeline entry.
- Direct links to `/refund-policy` and `/dashboard/support` remain visible across checkout and payment detail screens.
