# 11 — ₹25 Early-Access Offer Audit & Integration (Phase 24)

## Verified Existing ₹25 Campaign Architecture
Audited across:
- `src/lib/config/early-access.ts` (`getEarlyAccessCampaignConfig`)
- `src/components/auth/launch-waitlist-gate.tsx` (`LaunchWaitlistGate`)
- `src/app/api/early-access-leads/route.ts`
- `src/components/home/broker-promo-section.tsx`

### Exact Verified Business Rules (Preserved 100%)
1. **Dynamic Admin/Env Configuration:** Driven by `EarlyAccessCampaignSettings` in MongoDB with environment fallback (`offerPrice: 25`, `enabled`, `campaignId`, `headline`, `ctaText`, `startsAt`, `endsAt`, `repeatFrequencyDays: 0`).
2. **Offer Scope:** Interest registration only — **no payment is collected during registration**.
3. **Popup Frequency:** Automatic popup displays once per campaign (`property25-early-access-popup-seen:<campaignId>`), while explicit user clicks on any `Unlock ₹25 Offer` CTA reliably open the modal via `LAUNCH_WAITLIST_OPEN_EVENT`.
4. **Captured Fields:** `fullName` (required), 10-digit Indian `phone` (required), `propertiesCount` range (required), optional `profession`, optional `city`, and explicit `contactConsent` checkbox (required, strictly unchecked by default).
5. **Distinction from Live Checkout Plans:**
   - Self Property Owner live checkout: `₹99 / 30-day listing` (`₹149` renewal, 1 active/pending listing).
   - Broker / Agency live checkout: `₹25 / listing` (minimum 5 listings = `₹125` batch, `₹49` renewal).
   - Early-Access ₹25 offer section explicitly notes both `"No payment is collected during interest registration"` AND `"Standard Owner (₹99) & Broker (₹25 × min 5) plans apply on live checkout."`

## Phase 24 Post Property Integration (`Offer25Presentation`)
- Added to `src/app/(public)/post-property/page.tsx` via server-fetched `getEarlyAccessCampaignConfig()`.
- Styled with Burgundy Prime outer architectural card and high-contrast Ivory Creme inner registration panel.
- Zero fake countdown timers, zero fake scarcity ("only 3 slots left"), zero guaranteed-lead claims, and zero duplicate form endpoints — dispatches `LAUNCH_WAITLIST_OPEN_EVENT` directly to `LaunchWaitlistGate`.
