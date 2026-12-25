# 06 — ₹25 Promotional Offer Audit (Phase 09)

## 1. Actual Verified Entitlement in Repository
Inspected `src/lib/config/early-access.ts`, `src/lib/constants/launch-waitlist.ts`, `src/validations/early-access.ts`, `src/app/api/launch-waitlist/route.ts`, `src/modules/accounts/early-access.ts`, and `src/components/auth/launch-waitlist-gate.tsx`:
- **Pricing Configuration:** Admin-configurable `offerPrice` defaulting to `₹25` (`EarlyAccessCampaignSettings`, campaign ID `property25-early-access`).
- **Actual Workflow Scope:** **Interest registration / lead capture ONLY.** Submitting the form records an `EarlyAccessLead` document in MongoDB with timestamped consent (`property25-early-access-v1`) and alerts active admins via notification/CRM email for follow-up via phone or WhatsApp.
- **Payment Status:** **No payment gateway or ₹25 checkout is connected to this offer.** Both the inline `BrokerPromotionalSection` and `LaunchWaitlistGate` explicitly state: *"This is an interest registration only. No payment is being collected now."*
- **Auto-Popup Frequency:** Strictly **once per visitor per campaign** (`localStorage` + `sessionStorage` key `property25-early-access-popup-seen:<campaignId>`). Can always be re-opened manually by clicking `Unlock ₹25 Offer` on the homepage or visiting `/?register=1`.

## 2. Unsupported Claims Audited & Removed
| Location | Legacy Copy | Issue Under Prompt 09 §29–30 | Corrected Production Copy |
|---|---|---|---|
| `launch-waitlist-gate.tsx` Step 1 | `"Aaj hi register karein aur genuine property leads sabse pehle paane ka mauka paayein."` | Implied unsupported **"first access"** (`sabse pehle`) and undefined `"genuine leads"` delivery guarantee | `"Ab sirf ₹25 mein Property25 ke onboarding offer ke liye apna interest register karein. Aaj koi payment collect nahi ki ja rahi hai. Register karne ke baad hamari team aapko phone ya WhatsApp par listing aur offer details share karegi."` |
| `launch-waitlist-gate.tsx` Step 2 CTA | `"Claim My ₹25 Offer"` | Implied immediate purchase/claim rather than interest registration | `"Register Interest — ₹25 Offer"` |
| `launch-waitlist-gate.tsx` Confirmed Step | `"You’re on the List!"` | Ambiguous about whether payment occurred | `"Your Interest Is Registered"` + explicit `"No payment has been collected today"` |
| `seller-cta.tsx` | `"Post Property Free"` | Unverified permanent free-listing pricing claim | `"Post Your Property"` |

## 3. Unresolved Product-Owner Decisions (Explicitly Flagged)
1. **Exact ₹25 Commercial Entitlement:** Define precisely what a broker/owner receives once ₹25 is eventually collected (e.g., number of listing slots, duration, or enquiry-credit pack) before adding checkout.
2. **Default Admin Headline (`DEFAULT_HEADLINE` in `src/lib/config/early-access.ts`):** Still holds `"Hazaaron rupaye kharch kiye, phir bhi genuine property leads nahi mili?"` (preserved untouched to avoid altering admin-configurable campaign settings & existing tests). Product owner should confirm whether to update `"genuine property leads"` to `"relevant property enquiries"` in Admin -> Early Access Campaign Settings.
3. **Future Payment Gateway Integration:** Out of scope for Phase 09; no payment provider was added or modified.
