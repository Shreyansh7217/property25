# 20 — Visual Refinement Report (Phase 28)

## Three-Pass Visual QA Process (22 Real Browser Screenshots Audited)

### Pass 1 — Initial Desktop, Tablet, Mobile & Interactive Audit
- **Verified Strengths:**
  - Unified `.property25-theme` brought Overview, Saved Properties, My Enquiries, Notification Center, and the Header Notification Bell into complete visual harmony with Prompt 26 (Auth) and Prompt 27 (Account Settings).
  - All 50 viewport checks (`1920px–320px` across 5 routes) passed with `0px` horizontal overflow.
  - All 5 production auth guards redirected guests cleanly to `/login?redirectTo=%2Fdashboard`, and `/design-system/showroom/customer-account` returned HTTP `404` in production.
- **Concrete Issues Caught by Direct Inspection & Browser Logs:**
  1. **Minute-Boundary Timestamp Hydration Warning:** In Pass 1, `NotificationCenterWorkspace` logged a React hydration mismatch (`08:51 pm` vs `08:52 pm`) because the preview fixture generated `Date.now()` timestamps across a minute tick during SSR→client hydration.
  2. **Mobile Preferred-Contact Icon Wrapping (`buyer-enquiries-mobile.png`):** On `390px` mobile, the `PhoneCall` icon inside `Your Enquiry Message` wrapped onto its own line above `"Preferred Contact: PHONE · Callback Window: ..."`.
  3. **Missing Interactive Heart Toggle on Overview Shortlist Preview (`customer-overview-desktop.png`):** Overview `PropertyCard`s lacked `onToggleSave`, so the filled Burgundy heart icon appeared on `/dashboard/buyer/saved-properties` but not on Overview preview cards.

### Pass 2 — Production Refinements Implemented
1. Replaced dynamic `Date.now()` fixture timestamps with deterministic ISO timestamps and added `suppressHydrationWarning` on formatted IST timestamp elements in `NotificationCenterWorkspace` and `BuyerEnquiriesView`.
2. Updated the preferred-contact row in `BuyerEnquiriesView` from `inline-flex flex-wrap items-center` to `flex items-start gap-1.5` with `mt-0.5 shrink-0` on `PhoneCall`.
3. Wired live shortlist removal (`DELETE /api/account/saved-properties/[id]` with optimistic update + automatic rollback + live count update) into `CustomerAccountOverview`'s `PropertyCard` preview grid.

### Pass 3 — Final Verification & Sign-Off
- Re-captured desktop overview, desktop notifications, and all four mobile `390px` views + verified `320px` overflow.
- Result: **`errors: []`, `overflows: []`** (`0` hydration mismatches, `0` console errors, `0` page errors, `0px` overflow). Direct PNG audit confirmed filled Burgundy hearts on Overview cards, aligned mobile preferred-contact icon, solid white dialogs, and crisp empty states.
