# 09 — Offer Registration & Consent

## 1. Preserved Public Offer & Broker Onboarding Flow

- The public ₹25 Early-Access Offer popup and homepage registration card (`src/components/home/broker-promo-section.tsx` and `/post-property`) remain intact and consistent with Property25's locked palette (`#6B0F29`, `#F8F4EA`, `#1E2936`).
- **Explicit Consent Preservation:**
  - Opening an offer modal or clicking a navigation CTA never implies consent or initiates a payment.
  - Marketing/WhatsApp outreach consent remains strictly optional and un-preselected.
  - On live checkout (`ListingCheckout`), users must intentionally select eligible drafts, explicitly click **Save Batch & Review Server Price** to lock the server-calculated quote, and explicitly click **Pay ₹X.XX via Razorpay** while accepting linked **Terms** (`/terms-and-conditions`) and **Refund Policy** (`/refund-policy`).
- **No Duplicate Popups / No Artificial Scarcity:** Broker dashboard commercial surfaces use calm, inline `BrokerCommercialOfferCard` blocks with zero popup spam and zero fake countdown timers.
