# 02 — Visual Design Specification (Phase 09)

## 1. Approved Brand Palette Governance
All sections consume centralized Phase 04–05 semantic tokens (`src/styles/globals.css`, `tailwind.config.ts`) without introducing unrelated brand colors:
- **Burgundy Prime (`#6B0F29`):** Featured Asset Class badge, primary `Post Your Property` CTA, Broker Promotional section surface, `₹25` primary figure & `Unlock ₹25 Offer` CTA, active FAQ chevron, footer top accent hairline.
- **Slate Blue (`#2F4A64` / `text-slate-blue-700`):** Category/city/locality eyebrows, tool card icon containers, locality city labels, secondary `Explore category` & `Help Center` links.
- **Soft Gray (`#D5D9DD`):** Hairline `1px` borders, dividers, subtle structural frames (never used for readable body copy).
- **Ivory Creme (`#F8F4EA` / `bg-warm`):** Category tile metadata footers, City Discovery & Tools & FAQ section canvases, Owner Conversion split panel, nested ₹25 Early Access Offer card inside the Burgundy Broker banner.
- **Deep Slate (`#1E2936` / `bg-inverse`):** Primary Manrope headings, body copy, and public footer surface.

## 2. Evaluated Property Category Concepts (`concepts/category-concepts.html`)
1. **Concept A — Equal-Weight 4-Column Photo Cards:** Clean scannability, rejected for lacking focal hierarchy and feeling identical to generic classified tiles.
2. **Concept B — Minimal Icon-Led Rail on Ivory:** Compact footprint, rejected because removing photography weakened visual differentiation across Villas, Commercial Offices, Retail, and Plots.
3. **Concept C — Selected Production Direction (Editorial Property25 Category Mosaic):** Asymmetric `5/7` architectural mosaic pairing a tall `Featured Asset Class` photography anchor with `PropertyCategoryCard` supporting tiles featuring Slate Blue icons and Ivory Creme metadata panels. Dynamically adapts to `lg:grid-cols-6` (`3+2` split) when 5 supporting categories are returned by PostgreSQL, eliminating orphan grid gaps.

## 3. Card & Section Proportions
- **Category Mosaic:** Lead tile `min-h-[290px]` mobile / `min-h-[396px]` desktop (`lg:col-span-5`); supporting cards `aspect-[16/10]` photos + warm Ivory meta footer (`rounded-2xl`).
- **City Discovery Mosaic:** Lead skyline tile `min-h-[300px]` mobile / `min-h-[416px]` desktop (`lg:col-span-5`) + 6 supporting tiles (`min-h-[196px]`, `rounded-2xl`). Cities lacking photography render a clean White/Slate typographic fallback card with zero dark gradient smear.
- **Locality Discovery Strip:** Horizontal architectural cards (`rounded-2xl`, `p-4`), dynamically switching to `xl:grid-cols-5` when 5 active localities exist so desktop renders a single crisp row with zero orphan cards.
- **Owner & Broker Conversion Cards:** Distinct surface polarity — Light Ivory split card for Owners (`Post Your Property` Burgundy CTA) paired below with Burgundy Prime container for Brokers housing a crisp Ivory `₹25` interest registration card (`12.6:1` contrast, zero Burgundy-on-Burgundy buttons).
- **Promotional Dialog (`LaunchWaitlistGate`):** Max width `640px` desktop, `calc(100vw - 1.25rem)` mobile (`370px` at `390px` viewport), scrollable `max-h-[92dvh]`, respecting `prefers-reduced-motion`.
- **Deep Slate Footer (`SiteFooter`):** `py-10 sm:py-12 lg:py-16`, `border-t-2 border-primary`, 5 columns (`Explore`, `Company`, `Services`, `Help`, `Legal`), concise crawlable `Explore Cities` strip, and bottom copyright/legal bar.
