# 10 — Lead Purchase Experience (Honest Scope Audit)

## 1. Ground-Truth Finding: No Direct Pay-Per-Lead Checkout Exists

An exhaustive inspection of Prisma schemas, MongoDB `listing-payments` models, `/api/payments/*`, `/api/crm/*`, and `/api/broker/*` confirms:
- **Property25 does NOT sell individual buyer leads or paid contact unlocks.**
- Instead, brokers purchase **property listing packs (`₹25.00/listing`, min 5)** and **30-day listing renewals (`₹49.00/listing`)**, and receive buyer enquiries organically on their published properties inside `/dashboard/broker/leads` (Phase 30 & Phase 31 Lead CRM & Sales Pipeline).

---

## 2. Safeguards Preserved

- No fabricated "Buy Lead for ₹25" modal, fake lead checkout, or paid contact-unlock button was invented.
- Protected buyer contact privacy rules (e.g., `STAFF` contact masking enforced in Phase 30/31) remain 100% intact and unbypassed.
- Every ₹25 transaction in `ListingPaymentHistory` and `ListingPaymentDetail` is accurately classified as **`Broker Listing Pack (₹25/listing · 30d)`** — never misclassified as a lead purchase.
