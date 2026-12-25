# 09 — Live Listing Preview and Final Review (Phase 24)

## Live Property Listing Preview (`src/components/posting/property-listing-preview.tsx`)
Provides immediate visual confidence as sellers build their listing across Steps 1–8:
- **Explicit Draft Labeling:** Header bar clearly reads `"Listing Preview — Draft"` (`Live Marketplace Card`), and card footer states `"Enquiry actions stay disabled until approved & published."` — zero active enquiry buttons or misleading live cues.
- **Cover Photo Synchronization:** Automatically resolves the photo marked `isPrimary: true` (falling back to the first `IMAGE` / `SITE_PLAN`, or a crisp warm placeholder with direct `"Upload photos in Step 7 →"` jump link when no photo is uploaded yet).
- **Live INR Price & Rate Sync:** Displays compact Indian currency notation (`₹ 2.45 Cr` / `₹ 1.25 Lakh / mo`) with `Negotiable` indicator and calculated `₹/sq.ft.` rate.
- **Category-Aware Specification Chips:**
  - Residential: BHK (`0 = 1 RK`), Bath, Carpet/SBA/Built-up Area, Furnishing, Facing, Possession.
  - Commercial: Washrooms, Floor Plate Area, Fit-out Condition, Facing, Possession (no BHK).
  - Plots & Land: Plot Area (`sq.ft.` + live Acres conversion when >= 4,356 sq.ft.) and Facing (no BHK, no Furnishing).
- **RERA & Advertiser Identity:** Renders optional RERA registration ID in monospace chip and public advertiser display name.
- **Desktop & Mobile Access:** Sticky right column (`xl:col-span-3`) on desktop `>= 1280px`; on mobile and tablet (`< 1280px`), sellers tap the `"Preview"` button in the wizard card header to inspect the exact live preview inside an accessible Radix `Dialog` (`MobileListingPreviewDialog`).

## Factual Submission Readiness Checklist (`ListingCompletenessIndicator`)
- Derived strictly from actual wizard inputs (never a fabricated score): tracks `Category & subtype`, `Location & private address`, `Asking price / rent`, `Cover photo uploaded`, and `Headline & description` (`0/5` to `5/5`).
- Each incomplete item provides a direct `"Add"` button jumping straight to the relevant wizard step.

## Comprehensive Step 9 Review (`property-posting-wizard.tsx`)
- Renders full horizontal visual summary (cover photo, transaction badge, category/subtype, headline, public location, formatted INR price, adapted specs, amenities count, advertiser name).
- Renders a 6-card structured review grid (`Purpose & Category`, `Location & Privacy`, `Specifications`, `Pricing & Possession`, `Amenities & Media`, `Headline & Contact`) where **every card has a dedicated `Edit` button** (`aria-label="Edit <Section>"`) that jumps straight back to that exact step without losing any entered form values.
- Displays a role-accurate Checkout, Moderation & Privacy card (Owner `₹99 / 30 days`, Broker `₹25 / listing · min 5`, or Super Admin direct publication) right above the Burgundy Prime submission CTA.
