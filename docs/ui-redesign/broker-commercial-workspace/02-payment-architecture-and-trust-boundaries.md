# 02 — Payment Architecture & Trust Boundaries

## 1. Entity Relationship & Financial Authority

```
Broker Account (Prisma User)
  └── ListingBatch (MongoDB: propertyIds[], brokerId)
        └── ListingOrder (unique batchId, unique renewalKeys, accountType, purchaseKind,
                          unitAmountPaise, subtotalPaise, taxPaise, totalPaise, taxLabel,
                          currency: "INR", status, razorpayOrderId, paymentId, capturedAt)
              ├── ListingItem[] (unique propertyId, feePaise, status: PENDING|PAID|SUBMITTED|REFUNDED)
              ├── ListingPeriod[] (unique [orderId, propertyId], status: READY|ACTIVE|REVOKED, startsAt, expiresAt)
              ├── ListingPayment[] (unique paymentId, status, amountPaise, method, signatureVerified)
              └── ListingSubmission[] (propertyId, paymentItemId, status: PENDING_MODERATION)
```

---

## 2. Non-Negotiable Server Trust Boundaries

1. **Authoritative Pricing (`calculateListingPrice` in `src/modules/listing-payments/rules.ts`):** All prices, taxes (`taxBasisPoints` with BigInt half-up rounding), and totals are computed strictly server-side from integer paise. Frontend never transmits payable totals to `/api/payments/create-order` (only `{ batchId }`).
2. **Authoritative Verification (`verifyListingPayment` + `reconcileListingOrder`):**
   - Verifies `razorpay_signature` via `verifyRazorpayCheckoutSignatureHmac` using server-side `RAZORPAY_KEY_SECRET`.
   - Fetches live order and payment objects from Razorpay API and enforces `assertCapturedPayment` (`order_id`, `amount`, `amount_paid`, `currency === "INR"`, `status === "captured"`, `captured === true`, `amount_refunded === 0`).
   - Browser callbacks, URL query params (`?order=...`), and client state NEVER grant entitlements: `/dashboard/broker/payment-success` re-fetches `getListingPayment(actor, order)` server-side and redirects to `/dashboard/broker/payments/[id]` whenever `payment.status !== "CAPTURED"`.
3. **Entitlement vs. Moderation Separation:** Confirmed payment activates `ListingPeriod` / `ListingItem.status = "PAID"`, allowing submission (`PENDING_MODERATION`), but NEVER bypasses Property25 admin moderation approval.
4. **Cross-Broker Isolation:** Every query scopes strictly by `{ _id: id, brokerId }` via `requireListingCustomer(actor)`.
