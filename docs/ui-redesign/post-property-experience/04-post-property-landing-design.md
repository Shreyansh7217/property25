# 04 — Post Property Landing Design (Phase 24)

## Implemented Production Architecture
- **Route Entry:** `src/app/(public)/post-property/page.tsx`
- **Reusable Landing Components:** `src/components/posting/post-property-landing.tsx`
- **Custom Route Loading Skeleton:** `src/app/(public)/post-property/loading.tsx`

## Section-by-Section Design Specification

### 1. Editorial Hero (`PostPropertyHero`)
- Container width: `max-w-[1280px]`, light architectural white surface (`bg-surface`) with crisp `1px` bottom border.
- **Left Column (`lg:col-span-7`):** Breadcrumb (`Home › Post Property`), Burgundy Prime eyebrow pill, crisp H1, concise marketplace subtitle, asymmetric CTA hierarchy (`Start Listing` primary Burgundy Prime `#6B0F29` button + `Sign In to Your Account` outline button — eliminating the baseline defect of two identical solid Burgundy buttons), and honest assurance row (`Moderation reviewed before going live`, `Street address stays private`, `Draft saving included`).
- **Right Column (`lg:col-span-5`):** High-resolution architectural visual framed inside a realistic Property25 listing card explicitly badged `"Illustrative Preview · Sample Layout"` with INR format preview (`₹1.85 Cr`) — zero fabricated live metrics or active listing claims.
- **Authenticated Seller Mode:** Automatically collapses into a compact workspace header so `PropertyPostingWizard` renders immediately above the fold without vertical bloat.

### 2. Owner & Broker Entry with Transparent Pricing (`ListingRoleSelection`)
- Two balanced comparison cards anchored at `#choose-listing-role`:
  - **Self Property Owner (Burgundy top bar):** `₹99 per 30-day listing` · `₹149 for 30-day renewal` · `1 active or pending property at a time` · CTA links directly to `/register?accountType=OWNER&redirectTo=%2Fpost-property`.
  - **Broker & Agency Partner (Slate Blue top bar):** `₹25 per listing · minimum 5 listings` · `₹125 minimum 30-day checkout batch` · `₹49 per 30-day renewal` · CTA links directly to `/register?accountType=BROKER&redirectTo=%2Fpost-property`.
- Explicit honest checkout notice: `"No upfront charge while drafting: Prepare specifications, upload photographs, and preview your listing before proceeding to checkout."`
- Zero `"Free Listing"` claims anywhere on the page.

### 3. Supported Property Categories (`SupportedPropertyCategoriesStrip`)
- 4-column visual category cards (`Residential Homes`, `Commercial Spaces`, `Plots & Land`, `PG & Co-living`) using local high-resolution architectural imagery from `public/images/categories/`, describing the adapted wizard fields per category.

### 4. How Listing Works (`ListingProcessSteps`)
- 4-step editorial strip (`STEP 01` through `STEP 04`) explaining Purpose/Category → Location/Specs/Pricing → Media/Live Preview → Checkout, Moderation & Dashboard Management.

### 5. Existing ₹25 Early-Access Offer (`Offer25Presentation`)
- Conditionally rendered from live server `getEarlyAccessCampaignConfig()` (`enabled`, `offerPrice`, `headline`, `ctaText`).
- Burgundy Prime outer frame paired with high-contrast Ivory Creme registration card (`No Payment Today`, `Interest registration only`, explicit consent disclosure).
- Clicking the CTA dispatches `LAUNCH_WAITLIST_OPEN_EVENT` to trigger the existing production `LaunchWaitlistGate` modal without duplicating backend logic.

### 6. Property Listing & Verification FAQs
- Renders CMS-managed FAQs when published, falling back gracefully to 5 strictly factual `DEFAULT_POST_PROPERTY_FAQS` covering Owner/Broker pricing, moderation review, private address protection, media security rules, and ₹25 offer terms.
