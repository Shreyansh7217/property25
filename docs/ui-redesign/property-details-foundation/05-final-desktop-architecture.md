# 05 — Final Production Desktop Architecture (`1024px–1920px`)

**Phase:** Super Master Prompt 16/50
**Final Desktop Evidence:**
- [final-desktop-live-first-viewport.png](./screenshots/final/final-desktop-live-first-viewport.png)
- [final-desktop-demo-first-viewport.png](./screenshots/final/final-desktop-demo-first-viewport.png)
- [final-desktop-demo-full.png](./screenshots/final/final-desktop-demo-full.png)
- [closeup-property-gallery.png](./screenshots/final/closeup-property-gallery.png)
- [closeup-property-overview.png](./screenshots/final/closeup-property-overview.png)
- [closeup-desktop-enquiry-panel.png](./screenshots/final/closeup-desktop-enquiry-panel.png)

---

## 1. Layout Grid & Spatial Proportions

- **Primary Canvas:** Clean White (`bg-surface`), centered container `max-w-[1360px]`, responsive horizontal padding `px-4 sm:px-6 lg:px-8` (`16px` → `24px` → `32px`).
- **Above-the-Fold Structure (`1440×900`):**
  1. **Global Sticky Header:** `68px` (`SiteHeader`).
  2. **Contextual Breadcrumb Row (`PropertyBreadcrumbs`):** Single compact line (`Home > Category > City > Locality > Property Title`) in Slate Blue links and Deep Slate current title.
  3. **Frameless Photography-First Gallery (`PropertyMediaShowcase`):** `lg:h-[364px] xl:h-[382px]`, `rounded-2xl`, `8px` (`gap-2`) gutter, zero outer wrapper box.
     - `>= 3` photos: `lg:col-span-7` (~58–60%) primary photo + `lg:col-span-5` balanced 2-row or 2×2 stack with dark frosted `View All N Photos` pill.
     - `2` photos: `7:5` two-panel showcase.
     - `1` photo: Full-width architectural frame (no duplicate tiles).
     - `requiresPhoneVerification`: Split Slate Blue (`#2F4A64`, 7 cols) + Warm Ivory (`#F8F4EA`, 5 cols) Privacy-Protected Gallery Gate (`261px` tall).
  4. **Two-Column Workspace Immediately Below Gallery (`lg:grid-cols-12`, `gap-8 lg:gap-9 xl:gap-10`):**
     - **Main Information Workspace (`lg:col-span-8`, ~67–68%):**
       - **Property Identity & Price (`PropertyDetailHero`):** Borderless composition with Slate Blue category eyebrow, real status badges (`property25 Verified`, `RERA`, `Featured`, `Ready to Move`), `32px` Manrope ExtraBold Deep Slate H1, Location + Project chip, neutral `Save` / `Share` buttons, `30px` Deep Slate tabular Price (`₹14.85 Cr` / `₹2.45 Cr`) + `₹/sq.ft.` + inline `Estimate EMI ↗` & `Stamp Duty & Buying Cost ↗` pills, metadata strip (`Ref`, `Posted on`, `Add to Compare`, `Report`).
       - **Key Decision Facts Strip (`PropertyHighlightsGrid`):** Warm Ivory Creme (`bg-warm/60`) 4-column grid with left hairline accents, `14px` Slate Blue line icons, and non-truncating Deep Slate bold values.
       - **Compact Sticky Section Navigation (`PropertySectionNavigation`):** Scoped inside the left 8-column rail (`sticky top-[var(--public-header-offset,68px)]`, `bg-surface/95 backdrop-blur-md border-b border-border`), tracking active section via `IntersectionObserver` with a `2px` Burgundy underline. Zero overlap with the sticky right enquiry panel!
       - **Clean Hairline-Divided Sections (`border-t border-border pt-7`):** `Property Overview` (`68ch` prose + expand/collapse + 4-col metadata), `Price & Area Breakdown` (Disclosed INR Summary + Multi-Unit Area Conversions `sq.ft./sq.yd./sq.m.` + calculator bar + optional Brochure), `Detailed Specifications` (2-column hairline label/value rows + grouped dynamic taxonomy), `Amenities & Features` (3-column clean grid, omitted when empty), `Floor Plans & Layouts` (interactive tabs + zoom modal, omitted when empty), `Location & Connectivity` (4-col hierarchy + Project card + `PropertyDetailMap` when coordinates exist + Locality Guide & City Search links), `FAQs & Compliance Disclaimer`.
     - **Supporting Sticky Enquiry Rail (`lg:col-span-4`, ~32–33%, `lg:sticky lg:top-[calc(var(--public-header-offset,68px)+1rem)]`):**
       - Elevated white card (`rounded-2xl border border-border bg-surface shadow-card`): Warm Ivory price header (Deep Slate tabular price) → Advertiser identity + verification badge + real RERA/base/listings rows → Authoritative full-width **Burgundy Prime (`#6B0F29`) `Contact Advertiser`** button → Clean neutral `Request Callback` & `Schedule Site Visit` buttons → Calm Ivory privacy notice → Companion "Have a property to list?" card.
  5. **Full-Width Warm Ivory Similar Properties Band (`bg-warm/35 border-t border-border py-12`):**
     - Responsive `xl:grid-cols-4` (for 4 cards) / `lg:grid-cols-3` (for 3 cards) grid eliminating orphan card rows, streamed progressively via `<React.Suspense>`.

---

## 2. Verified First-Viewport Telemetry (`1440×900`)

| Page Tested | Gallery / Gate Bottom | H1 Title Bottom | Price Bottom | Burgundy `Contact Advertiser` Bottom | All Above 900px Fold? |
|---|---:|---:|---:|---:|---|
| Live Guest PDP (`/property/lodha-world-towers-worli-mumbai`) | 402 px | 510 px | 604 px | **693 px** | **YES (100%)** |
| Multi-Photo Demo PDP (`/property/demo/sample-apartment-gurugram-design-preview`) | 561 px | 762 px | 842 px | **898 px** | **YES (100%)** |
