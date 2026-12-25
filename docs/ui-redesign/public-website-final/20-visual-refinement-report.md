# 20 — Visual Refinement Report (3-Pass QA Cycle)

**Methodology:** Executed three complete visual inspection and refinement cycles comparing actual browser-rendered screenshots (`before-after/`, `desktop/`, `tablet/`, `mobile/`, `interaction-states/`) against Property25's commercial design standard.

## Pass 1 — Baseline Diagnosis & Core Phase 25 Implementation

- **Baseline Captured:** 11 screenshots under `screenshots/before-after/baseline-*.png`.
- **Defects Resolved in Pass 1:**
  1. Eliminated duplicate `<h1>` and unstyled white box above `/privacy-policy` hero while preserving all 5 supplemental paragraphs verbatim inside `CmsDynamicPageRenderer`.
  2. Replaced Burgundy `text-primary` heading/input bleed with Deep Slate `text-foreground` (`#1E2936`) across About, Contact, Help, FAQ, Blog, Guides, Article Detail, and Legal templates.
  3. Unified page containers from `max-w-[1440px]` to `max-w-[1280px]`.
  4. Added contextual Lucide line icons to Help Center category cards and honest `Featured Insight` / `Latest Insight` logic to Blog spotlight cards.
  5. Built single-DOM accessible mobile footer accordions (`FooterColumnsNav`) and rebuilt branded `404` & `error.tsx` pages with `.property25-theme` + `SiteFooter`.

## Pass 2 — Cross-Site Screenshot Inspection & Structural Polish

- **Issues Found During Pass 1 Screenshot Inspection & Metrics:**
  1. `/resources/emi-calculator` reported `h1Count: 2` due to a hidden print-only `<h1>` inside `CalculatorPageShell`.
  2. `/about` placed the `Built for Transparent Property Discovery` 6-card ecosystem grid *below* the closing dark `Start Exploring or Listing on property25` CTA banner.
  3. Editorial, CMS, and calculator routes emitted duplicate `| property25 | property25` document titles due to `layout.tsx`'s `title.template`.
  4. Isolated Playwright mobile footer element screenshots caught the sticky header mid-tile.
- **Refinements Applied in Pass 2:**
  - Converted print-only `<h1>` to `<p>` in `src/components/calculators/calculator-primitives.tsx`.
  - Moved trailing `CTA` / `CONTACT_SUPPORT_CTA` below `ABOUT_CAPABILITIES` in `src/components/cms/cms-sections.tsx` so `/about` closes cleanly with its dark CTA banner right above the Deep Slate footer (`screenshots/desktop/about.png`).
  - Deduplicated `| property25` titles across 12 editorial/CMS/calculator routes.
  - Updated Playwright QA helper to decode lazy images cleanly and capture clean mobile footer crops (`screenshots/mobile/footer-collapsed-390.png`, `screenshots/mobile/footer-expanded-390.png`).

## Pass 3 — Final Cross-Site SEO & Visual Verification

- **Issues Caught in Pass 2 QA JSON:**
  1. Four remaining marketplace routes (`/projects`, `/cities`, `/cities/[citySlug]`, `/post-property`) still appended duplicate `| property25`.
  2. Bottom-of-homepage lazy image (`/images/hero/luxury-living-interior.jpg` in `SellerCta`) hadn't finished decoding before Pass 2's fast scroll snapshot.
- **Refinements & Final Verification in Pass 3:**
  - Switched all 4 routes to `{ absolute: ... }` titles and rebuilt cleanly (`0` TS/ESLint/build errors).
  - Verified `/`, `/projects`, `/cities`, `/cities/gurugram`, `/post-property`, and `/resources/emi-calculator` all report `dupBrand: false`, `h1Count: 1`, `brokenImages: []`, and `overflowPx: 0`.
  - Visually inspected final `desktop/homepage.png` confirming every photograph—including all 7 cities and the owner conversion sunlit interior—renders crisply.
