# 05 — Conversion Workflows (Owner, Broker & Promotional) (Phase 09)

## 1. Property Owner Conversion (`SellerCTA` / `OwnerConversionSection`)
- **Primary Route:** `/post-property` (`Post Your Property` in standard unlocked marketplace mode; `Submit Property Details` in `publicLaunchMode`).
- **Secondary Route:** `/register?accountType=OWNER` (`Create Seller Account`, hidden automatically in `publicLaunchMode`, replaced with `/contact`).
- **Claims Audited:** Replaced legacy `"Post Property Free"` default copy with `"Post Your Property"` so no unverified free-forever pricing commitment is implied. Communicates verified platform capabilities: structured specs, direct account enquiries, and moderation review prior to publishing.

## 2. Broker Acquisition (`BrokerPromotionalSection`)
- **Primary Offer Trigger:** Clicking `Unlock ₹25 Offer` dispatches `LAUNCH_WAITLIST_OPEN_EVENT` (`property25:open-launch-waitlist`), opening `LaunchWaitlistGate` immediately without waiting for any auto-timer.
- **Direct Onboarding Route:** `/broker/onboarding` (`Broker Onboarding`, hidden in `publicLaunchMode`) and `/for-brokers` (`Explore Broker Tools`).
- **Verified Capabilities Communicated:** Broker account onboarding & portfolio management, direct buyer/tenant enquiry inbox, and structured multi-city/category placement. No fabricated lead volumes, broker counts, or conversion guarantees.

## 3. Registration & Consent Preservation
- **Endpoint:** `POST /api/launch-waitlist` (`src/app/api/launch-waitlist/route.ts`) — untouched.
- **Validation:** `earlyAccessRegistrationSchema` (`src/validations/early-access.ts`) — 10-digit Indian mobile (`^[6-9]\d{9}$`, `+91`), full name (`2–100` chars), `propertiesCount` enum (`1–5 Properties`..`100+ Properties`), optional `profession` & `city`, mandatory `contactConsent: true`, honeypot `website` field, IP + phone rate limits.
- **Consent Capture:** Checkbox is unchecked by default, mandatory, displays `getEarlyAccessConsentText(config.offerPrice)` with clickable links to `/privacy-policy` and `/terms-and-conditions`, and records `consentStatus`, `consentAt`, `consentTextVersion`, and `consentText` in MongoDB (`EarlyAccessLead`).
- **Analytics:** Preserves `POST /api/launch-waitlist/analytics` across all 8 funnel events without transmitting phone numbers or personal data.
