# 17 — Payment Verification & Reconciliation

## 1. Dual Server-Authoritative Verification

1. **Checkout Callback Verification (`POST /api/payments/verify` → `verifyListingPayment()`):**
   - Validates `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature` via strict Zod regexes (`verifyListingPaymentSchema`).
   - Confirms ownership (`ListingOrder.findOne({ brokerId, razorpayOrderId })`).
   - Validates HMAC SHA-256 signature via `verifyRazorpayCheckoutSignatureHmac` (`INVALID_PAYMENT_SIGNATURE` 400 on mismatch).
   - Executes `reconcileListingOrder(order._id, paymentId, true)` which queries Razorpay `orders.fetch` and `payments.fetch` and asserts `assertCapturedPayment` (matching `order_id`, exact `totalPaise`, `currency === "INR"`, `status === "captured"`, `captured === true`, `amount_refunded === 0`).
   - Only after `CAPTURED` is committed inside `withMongoTransaction` does it trigger `submitPaidListings` (preserving paid items if any draft needs correction!).
2. **Webhook Verification (`processListingWebhook()`):**
   - Validates `X-Razorpay-Signature` HMAC SHA-256 against `RAZORPAY_WEBHOOK_SECRET`.
   - Handles `payment.captured`, `payment.failed`, `order.paid`, and `refund.processed` idempotently via `ListingWebhookEvent._id`.
3. **Broker-Triggered Manual Reconciliation (`POST /api/payments/[id]`):**
   - Surfaced directly in `ListingPaymentDetail` as **Check Payment Status**, querying Razorpay live and refreshing UI status cleanly.
