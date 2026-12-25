# 12 — Consent and Payment Preservation (Phase 24)

## Explicit Consent Preservation
1. **₹25 Early-Access Offer Modal (`LaunchWaitlistGate`):**
   - `contactConsent` checkbox (`I agree to be contacted by Property25 via phone or WhatsApp regarding the ₹25 offer, property listings and registration.`) defaults strictly to `false` (verified by both unit tests and live Playwright inspection).
   - Links directly to `Privacy Policy` and `Terms of Use`.
   - Zero promotional opt-in pre-selection or dark-pattern bundled consent.
2. **Assisted Public Listing Request Form (`PublicListingRequestForm`):**
   - `consentAccepted` checkbox defaults strictly to `false` (`required`), confirming ownership/authorization and contact consent for verification.
3. **Contact Preference in `PropertyPostingWizard` (Step 8):**
   - Preserves seller-controlled enquiry routing: `PLATFORM_ENQUIRY` (default), `CALLBACK_ONLY`, or `BUSINESS_PHONE`.

## Payment & Entitlement Preservation (Zero Business Logic Altered)
All existing Razorpay checkout and entitlement modules were audited and preserved strictly untouched:
- `src/modules/listing-payments/rules.ts` (`32/32` unit tests passing)
- `src/modules/listing-payments/owner-entitlement.ts`
- `src/components/broker/listing-checkout.tsx`
- `src/components/owner/owner-entitlement-panel.tsx`
- `/api/account/properties/[id]/listing-entitlement`
- `/api/listing-batches` and `/api/listing-batches/[id]`

### Verified Submission-to-Checkout Flow (`property-posting-wizard.tsx:769-848`)
- **Self Owner (`OWNER`):** Saves validated draft → checks `/listing-entitlement` → if already paid, submits directly; otherwise creates single-property batch and redirects to `/dashboard/owner/listing-checkout?batch=<id>` (`₹99 / 30 days`).
- **Broker / Agency (`BROKER`, `AGENCY_ADMIN`):** Saves validated draft → checks `/listing-entitlement` → if already paid, submits directly; otherwise appends to open batch (reusing saved `localStorage` batch ID if within `maxProperties`) and redirects to `/dashboard/broker/listing-checkout?batch=<id>` (`₹25 / listing`, min 5 = `₹125`).
- **Super Admin / Authorized Builder:** Submits directly via `POST / PATCH /api/account/properties` (`mode: "SUBMIT"`).
- **Zero Real Payment Triggers During QA:** No Razorpay checkout orders were initiated or paid during verification.
