# 08 — ₹25 Offer Business Rules (Authoritative Audit)

## 1. Exact Commercial Distinction (Zero Ambiguity)

Property25 uses the **₹25** proposition in two clearly documented, non-conflicting commercial contexts — neither of which is a pay-per-lead unlock:

1. **Live Broker Listing Pack Checkout (`/dashboard/broker/listing-checkout`):**
   - **Purpose:** Paid property listing submission pack for Real Estate Brokers & Agencies (`accountType: "BROKER"`, `purchaseKind: "INITIAL"`).
   - **Price:** **`₹25.00` per new property listing** (`2500 paise`).
   - **Minimum Batch:** **`5` new properties per payment (`₹125.00` minimum)**, up to `100` properties per batch.
   - **Entitlement & Duration:** Grants a paid listing slot (`30` days live marketplace visibility from admin publication). Saving drafts is free; listing publication always requires admin moderation approval.
   - **Renewal Pricing:** Separate **`₹49.00` per property** (`4900 paise`, min `1`, max `100`, `30` additional days). New listings and renewals must be paid in separate batches.
   - **Taxes:** Server-configured `taxBasisPoints` (default `0` → `"No additional tax configured"`).

2. **Public ₹25 Early-Access Offer (`src/components/home/broker-promo-section.tsx` & `/post-property`):**
   - **Purpose:** Interest registration campaign for brokers, owners, and builders.
   - **Payment at Registration:** None collected during early-access signup (`post-property-faqs.ts`).
   - **Consent:** Explicit phone/WhatsApp outreach consent required; never preselected or inferred.

---

## 2. Honesty Guardrails Enforced

- `BrokerCommercialOfferCard` and `ListingCheckout` never claim guaranteed lead counts, never claim ₹25 buys a lead contact, never invent fake discounts/strikethrough MRP prices, and never display artificial countdown timers.
