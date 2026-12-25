# 13 — Commercial Data & ₹25 Offer Validation

## Financial Data Integrity Rules Enforced (Sections 31, 32, 33)
1. **Verified Razorpay Ledger Source:** Queries `ListingOrder` (`src/modules/listing-payments/models.ts`) directly for the selected reporting period (`createdAt >= since`), calculating every INR total from exact integer paise (`totalPaise`) using `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })`.
2. **Strict Separation of Order States:**
   - `CAPTURED` -> counted in `grossCapturedPaise` and split honestly between **Broker Listing Orders** (`accountType === "BROKER"`, ₹25/listing pack) and **Owner Listing Orders** (`accountType === "OWNER"`, ₹99 new / ₹149 renewal).
   - `REFUNDED` / `PARTIALLY_REFUNDED` -> tracked separately in `refundedPaise` and subtracted cleanly for `netCapturedPaise`.
   - `PENDING`, `CREATING`, `FAILED` -> counted exclusively in operational attention/status breakdown; **never** included in captured platform revenue.
3. **Zero Revenue Inflation:** Property listing asking prices (Crores/Lakhs) are strictly restricted to property cards/moderation rows and are **never** aggregated into platform revenue.
4. **Zero Sensitive Credential Exposure:** Recent Verified Transactions (`AdminDataTable`) displays only `razorpayOrderId` (or truncated internal order ref), account type, purchase kind (`New Listing Slot` / `30d Renewal`), property count, INR amount, semantic status pill, IST date, and `Inspect` link to `/admin/payments`. Card numbers, UPI VPAs, Razorpay keys, and payment tokens are never retrieved or rendered.
5. **Strict Financial RBAC:** Entire Row 06 (`Commercial Performance`, `₹25 Early Access Offer`, and `Recent Verified Transactions`) is strictly omitted for unauthorized roles such as `MODERATOR` (verified visually in `screenshots/18-moderator-rbac-view-1440.png` and programmatically in `tests/phase41-super-admin-command-center.test.tsx`).

## ₹25 Early Access Offer Executive Summary Validation (Section 32)
- Inspected actual backend implementation in `src/modules/accounts/early-access.ts` and `src/modules/accounts/models.ts` (`EarlyAccessLead`).
- Confirmed actual business purpose: the ₹25 Early Access campaign is a **launch early-access registration offer** with explicit consent capture (`consentStatus`, `consentTextVersion`, `offerPrice: 25`, `leadStatus: NEW | CONTACTED | INTERESTED | CONVERTED`).
- Executive summary card (`data-testid="admin-25-offer-panel"`) displays real `Total Signups`, `Consent Verified`, `New Leads`, and live `Campaign Open` / `Campaign Closed` badge linking to `/admin/leads/early-access`, explicitly labeled *"Launch early-access registration campaign (distinct from recurring subscriptions)"* — never misrepresenting it as a subscription or unlimited leads package.
- Zero pricing controls or refund mutations were introduced in Phase 41 (detailed financial operations belong to Prompt 45).
