# 18 — Duplicate Payment Prevention

## 1. Multi-Layer Server & UI Safeguards

| Threat Vector | Server-Side Protection (Authoritative) | Frontend UX Guard (`ListingCheckout` / `ListingPaymentDetail`) |
|---|---|---|
| **Rapid Double-Click on Pay / Save** | MongoDB unique `ListingOrder.batchId` index + `ListingItem.propertyId` unique index (`409 PROPERTY_ALREADY_ALLOCATED`) | Synchronous `submittingRef.current` mutex + immediate `busy` state disabling `Pay` and `Save Batch` buttons |
| **Page Refresh / Reopen Existing Batch** | `saveListingBatch()` blocks modifying a batch that already owns a `ListingOrder` (`409`); `createListingOrder` returns existing order (`CAPTURED` / `PENDING`) instead of creating a second Razorpay order | Resumes `?batch=<id>` from URL / `localStorage`, locks selection checkboxes when `batch.order` exists, renders `DuplicatePaymentGuardBanner` + `Open Existing Payment Order` |
| **Network Drop During Order Creation (`CREATING`)** | Local order persists with `receipt: localId` before calling Razorpay; `checkoutOrder()` throws `409 ORDER_RECONCILIATION_REQUIRED` rather than blindly recreating | Shows amber `Reconciling Order` status + *"Do not initiate another payment while this transaction is being verified"* + `Check Payment Status` |
| **Repeated Renewals** | Unique partial index on `ListingOrder.renewalKeys` (`propertyId:previousOrderId`) | Separate renewal batch rules enforced clearly in checkout UI |
| **Duplicate Webhook Deliveries** | `ListingWebhookEvent` `_id` deduplication + idempotent status guards (`!["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(current.status)`) | Re-fetches authoritative server state on reconciliation |
