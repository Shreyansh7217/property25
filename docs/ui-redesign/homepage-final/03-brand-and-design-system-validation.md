# 03 — Brand & Design System Validation (Phase 10)

## 1. Locked Brand Palette Compliance
Verified programmatically by `node scripts/design-system/validate-tokens.mjs` (**30/30 WCAG 2.2 AA contrast pairs PASS**, **0 Tailwind v4 syntax leaks**, **0 forbidden `text-secondary` usages**):
- **Burgundy Prime (`#6B0F29`):** Primary search CTA, active transaction & city filter pills, Featured badge, wishlist active heart, `Post Your Property` CTA, Broker Promotional surface, `₹25` figure & `Unlock ₹25 Offer` CTA, active FAQ chevron, footer top accent rule.
- **Slate Blue (`#2F4A64` / `text-slate-blue-700`):** Category/city/locality eyebrows, spec & tool iconography, classification pills, secondary action labels.
- **Soft Gray (`#D5D9DD`):** Hairline `1px` borders, dividers, loading skeletons only — never used for normal body text on light surfaces.
- **Ivory Creme (`#F8F4EA` / `bg-warm`):** Hero architectural stage, PropertyCard spec boxes & warm footers, Category/City/Calculators/FAQ alternating canvases, Owner split card, nested ₹25 registration card.
- **Deep Slate (`#1E2936` / `bg-inverse`):** Primary Manrope headings, tabular INR property prices (`14.73:1` contrast on white), primary copy, and public footer surface.

## 2. Typography & Spacing Discipline
- **Display & Headings:** `Manrope` (`font-display`), tabular numerals (`tabular-nums`) across all INR figures, areas, counts, and `₹25` offer pricing.
- **Body & UI Controls:** `Inter` (`font-sans`), consistent `40–48px` control heights and `14–16px` body copy.
- **Section Spacing:** `py-10 sm:py-14 lg:py-16` (`40px` mobile / `56px` tablet / `64px` desktop).
- **Container System:** Uniform `<Container width="standard">` (`1280px` content rail) across all 12 homepage sections (`0px` drift measured at `1440px`).
- **Official Brand Asset:** Existing official `public/branding/property25-mark.png` logo preserved unchanged across header, mobile drawer, promotional popup, and Deep Slate footer.

## 3. Remaining Exceptions
- Legacy `.lsf-*` utility classes remain in `src/styles/globals.css` as semantic aliases mapped to Phase 04 tokens to preserve compatibility across non-homepage routes (search results, PDP, dashboards) scheduled for Prompts 11–50.
