# 07 — Property Owner Portfolio Overview Specification

## 1. Visual Section Order (`src/components/owner/owner-overview-view.tsx`)

1. **Calm Architectural Page Introduction:** Single `<h1>` (`My property dashboard` / `cmsConfig.welcomeHeading`), personalized owner greeting (`Welcome back, <Display Name>`), primary Burgundy `Post Property` CTA (`h-12 w-full sm:h-11 sm:w-auto`), and secondary `All Properties` link when listings exist.
2. **Recoverable Error Banner (Conditional):** Displayed with `role="alert"` and a live `Retry` button whenever an overview refresh fails — preserving last confirmed portfolio data and never disguising failure as an empty portfolio.
3. **Self-Owner 30-Day Listing Plan Strip (`OwnerEntitlementPanel` / `OwnerListingPlanBanner`):** Transparent `₹99` new 30-day listing / `₹149` renewal summary, active allocated property status, live visibility expiry date, and direct `Renew for ₹149` / `Payment History` links.
4. **Needs Your Attention Center (Conditional):** Rendered **only** when `isVerificationPending` is true or `pendingActionProperties.length > 0` (`DRAFT`, `CHANGES_REQUESTED`, `PENDING_MODERATION`, pending revision, or `mediaCount === 0`), with calm amber/ivory surfaces and direct `Resume Editing` + `View Details` actions.
5. **Compact 4-Card Portfolio Summary (`grid-cols-2 lg:grid-cols-4`, `tabular-nums`):**
   - `Total Properties` (drafts & sold/rented subtext)
   - `Active Listings` (paused subtext)
   - `Pending Review` (`pendingModerationListings + pendingRevisionListings`, changes requested subtext)
   - `Buyer Enquiries` (`totalViews` & `totalFavorites` subtext)
6. **Adaptive Portfolio Presentation:**
   - **0 Properties (First-Time Owner):** Welcoming onboarding card preserving CMS `onboardingTitle` & `onboardingCtaLabel`, honest 3-step listing guide (`01 Add property details`, `02 Upload clear photos`, `03 Submit for review`), primary CTA, and living-room imagery — zero fake cards or guaranteed-sale promises.
   - **1 Property (Single-Property Owner):** Full-width horizontal `<OwnerPropertyCard variant="spotlight" />` eliminating awkward empty 3-column gaps.
   - **2+ Properties (Multiple-Property Owner):** `"My Properties Preview"` responsive photography grid (`1 col` mobile, `2 cols` tablet/laptop, `3 cols` wide desktop up to 6 recent properties) with `Manage All Properties` link.
7. **Lower Workspace (`12-col` desktop split):** `7 cols` 30-Day Listing Performance + Property Performance Summary paired with `5 cols` Recent Buyer Enquiries + Recent Notifications.
8. **Calm Owner Guidance Strip:** 2-column CMS Quick Actions (with `Need Help?` link to `/dashboard/support`) and Owner Tips + collapsible FAQs.
