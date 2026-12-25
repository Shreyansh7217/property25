# 04 — About Us Design & Content Implementation

**Route:** `/about` (plus shared corporate CMS routes `/how-it-works`, `/for-buyers`, `/for-owners`, `/for-brokers`, `/for-builders`, `/careers`)  
**Files Modified:**
- `src/components/cms/cms-sections.tsx`
- `src/components/website/editorial-primitives.tsx`
- `src/app/(public)/[slug]/page.tsx`

## 1. Visual & Structural Architecture

1. **Top Split Hero (`SPLIT_HERO`):** Warm Ivory Creme hero with Burgundy Prime eyebrow badge (`PROPERTY25`), single Deep Slate `<h1>` (`Structured Real Estate Discovery & Workflows Across India`), value proposition copy, 3 verified capability chips (`Structured Taxonomy`, `Privacy-First Contact`, `Multi-Role Portals`), Burgundy primary `Explore Properties` CTA, clean secondary `Post a Property` CTA, and framed architectural photography.
2. **Purpose-Built Overview (`RICH_TEXT_MEDIA`):** Editorial 2-column split pairing architectural interior imagery with factual Indian real estate workflow disclosures (RERA carpet/built-up/super built-up separation, consent-gated communication, role-specific portals).
3. **Mission & Vision + Multi-Role Ecosystem (`FEATURE_GRID`, `TRUST_GRID`):** Clean 3-column architectural cards covering Buyers, Tenants & Co-Living, Property Owners, Brokers & Agencies, and Builders & Developers — each linking directly to its active public route.
4. **Governance & Team Honesty Disclosure (`DISCLOSURE_BOX`):** Preserves the explicit governance box noting that no fictional founder profiles or unverified team headcount statistics are displayed.
5. **Platform Ecosystem Navigation Grid (`ABOUT_CAPABILITIES`):** Positioned directly above the closing dark CTA banner (Pass 2 visual refinement) so visitors can jump to Property Search, City Discovery, New Projects, Categories, Calculators, or Support before reaching the final Deep Slate `Start Exploring or Listing on property25` CTA banner.

## 2. Anti-Fabrication Compliance

- Zero invented founding year, CIN/registration numbers, executive bios, office addresses, transaction GMV claims, or awards.
- All missing corporate profile items are logged in `22-content-approval-requirements.md`.

## 3. Verification Evidence

- Desktop before/after: `screenshots/before-after/baseline-about-1440.png` -> `screenshots/before-after/after-about-1440.png` (`screenshots/desktop/about.png`)
- Mobile: `screenshots/mobile/about-390.png` (`0px` overflow)
- Tablet: `screenshots/tablet/about-768.png` (`0px` overflow)
- Automated test: `tests/phase25-public-website.test.tsx` & `tests/website-prompt15-ui.test.tsx`.
