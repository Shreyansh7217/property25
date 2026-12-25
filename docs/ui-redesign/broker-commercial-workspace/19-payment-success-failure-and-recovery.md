# 19 — Payment Success, Failure & Uncertain Recovery

Implemented in `src/components/broker/listing-payment-detail.tsx` and mounted across `/dashboard/broker/payments/[id]`, `/dashboard/broker/payment-success`, and `/dashboard/broker/payment-failed`:

1. **Confirmed Success (`CAPTURED` — `/payment-success` enforces `payment.status === "CAPTURED"` server-side):**
   - Restrained green `CheckCircle2` icon (zero confetti or exaggerated animation), `Payment Confirmed` / `Payment Successful` heading, exact `38px` tabular amount, `Download Payment Acknowledgement` (`/api/payments/[id]/receipt`), and conditional Burgundy Prime **`Submit Paid Listings for Approval`** whenever any `ListingItem` is `PAID` (honestly distinguishing payment confirmation from admin moderation submission!).
2. **Uncertain / Pending / Reconciling (`PENDING` / `CREATING`):**
   - Calm amber clock icon, explicit `DuplicatePaymentGuardBanner` (*"Do not initiate another payment while this transaction is being verified"*), hides `Download Payment Acknowledgement`, highlights **`Check Payment Status`** (`POST /api/payments/[id]`), and offers `Continue Same Payment Order` (`PENDING` only, preserving the exact `batchId`) + `Billing Support`.
3. **Payment Failed (`FAILED`):**
   - Clear destructive `XCircle` icon, safe server `failureReason` callout (never raw provider secrets), primary **`Continue Same Payment Order`** link to `/dashboard/broker/listing-checkout?batch=<batchId>`, **`Check Payment Status`**, and **`Billing Support`** (`/dashboard/broker/support`).
4. **Refunded / Partially Refunded (`REFUNDED` / `PARTIALLY_REFUNDED`):**
   - Neutral slate `RotateCcw` icon, accurate revocation messaging on periods (`Visibility period revoked`) and allocations (`Allocation Revoked (Refunded)`), zero invented bank settlement timelines.
