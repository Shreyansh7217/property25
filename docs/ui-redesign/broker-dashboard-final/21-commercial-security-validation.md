# 21 — Commercial Security Validation

- **Authoritative Pricing & Integer-Paise Math:** `ListingCheckout`, `ListingPaymentHistory`, `ListingPaymentDetail`, and `BrokerAnalyticsView` rely strictly on server-authoritative `totalPaise` values (`₹25/listing` min 5 initial pack; `₹49/listing` 30-day renewal). Client state cannot override checkout totals.
- **Verified Payment State Discipline:** Only `status === "CAPTURED"` orders are counted in confirmed commercial expenditure or unlock 30-day entitlements; `PENDING`, `CREATING`, and `FAILED` orders are strictly excluded and never misrepresented as paid.
- **Duplicate Purchase & Webhook Integrity:** Covered by `tests/listing-payments-database.test.ts` (`63/63 PASS`): atomic batch reservation prevents concurrent duplicate charges on the same property, invalid signatures are rejected, delayed failures after capture are ignored, and refunded allocations stay blocked.
- **Locked Features Cannot Charge:** Clicking any of the 18 locked Coming Soon features opens an informational modal only — zero checkout calls, zero subscription prompts, and zero API requests.
