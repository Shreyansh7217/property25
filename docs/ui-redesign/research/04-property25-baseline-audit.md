# 04 — Property25 Baseline Architecture & Visual Audit

**Target Audited:** Live deployed application (`https://property25-new-476a7f.vercel.app/`) and local repository (`/Users/sumitthakur/Desktop/99 Acres Replica`)  
**Audit Date:** 2026-12-13  
**Viewports Inspected Visually:** `1280×800`, `1440×900`, `1920×1080`, `768×1024`, `360×800`, `390×844`, `430×932`  
**Routes Inspected Visually:** `/`, `/search`, `/properties`, `/property/dlf-the-camellias-sector-42-golf-course-road-gurgaon`, `/cities`, `/projects`, `/post-property`, `/resources/emi-calculator`, `/compare`, `/login` (→ `/?register=1`), `/broker/onboarding` (→ `/?register=1`)

---

## 1. Existing Frontend & Application Architecture

| Layer | Verified Implementation in Repo |
|---|---|
| **Framework** | Next.js `15.5.29` (App Router, `force-dynamic` on public/search/detail layouts), React `19.0.0`, TypeScript `5.7.3` |
| **Styling & Tokens** | Tailwind CSS `3.4.17` (`tailwind.config.ts`) + `src/lib/constants/design-tokens.ts` + `src/styles/globals.css` (`tailwindcss-animate`, `class-variance-authority`, `clsx`, `tailwind-merge`) |
| **Component Primitives** | 15 `@radix-ui/react-*` packages + shadcn/ui style setup (`components.json`, `src/components/ui/`, `lucide-react` `0.475.0`, `motion` `12.4.7`) |
| **Typography** | Local variable fonts loaded via `next/font/local` in `src/app/layout.tsx`: `Inter-Variable.ttf` (`--font-sans`, 400–700) and `Manrope-Variable.ttf` (`--font-display`, 500–800) |
| **Maps & Geospatial** | `leaflet` `1.9.4` + `supercluster` `9.1.0` (`src/components/search/search-map-view.tsx`, `src/components/locality/locality-interactive-map.tsx`) |
| **Database & Backend** | MongoDB + Mongoose `9.12.3` (166 total models: 98 Prisma-adapted + 68 native Mongoose), Razorpay `2.9.8`, Firebase Web Auth `13.4.0`, Brevo/Twilio SMS OTP |
| **Testing Tooling** | Vitest `3.0.6` (`tests/`), Playwright `1.65.1` (`e2e/`, `playwright.config.ts`), Hercules QA cases (`.hercules/cases/`) |
| **Live Environment State** | Deployed Vercel site currently operates in `PUBLIC_WAITLIST_MODE=true` (gating `/login`, `/register`, `/broker/onboarding`, `/post-property`, contact buttons, and wishlist saves with lock indicators + `Claim Your ₹25 Offer` waitlist funnel) |

---

## 2. Measured Baseline DOM & Layout Telemetry (Homepage `/`)

| Viewport | HTTP | Horiz. Overflow | Header Height | Hero Height | Total Page Height | H1 Computed Size | Body Computed Background | Small Touch Targets (`<36px`) |
|---|---|---|---|---|---|---|---|---|
| `1280×800` | 200 | No | `77px` | **`795px`** (99.4% of viewport!) | `7,466px` | `51.84px` Manrope | `rgb(248, 244, 234)` (`#F8F4EA`) | 25+ |
| `1440×900` | 200 | No | `77px` | **`799px`** (88.8% + 77px header = **97.3%**) | `7,383px` | `55.28px` Manrope | `rgb(248, 244, 234)` | 25+ |
| `1920×1080` | 200 | No | `77px` | **`800px`** | `7,388px` | `56.00px` Manrope | `rgb(248, 244, 234)` | 25+ |
| `768×1024` | 200 | No | `73px` | **`931px`** (stacked desktop card!) | `10,534px` | `40.83px` Manrope | `rgb(248, 244, 234)` | 25+ |
| `360×800` | 200 | No | `65px` | `558px` | `13,839px` | `32.06px` Manrope | `rgb(248, 244, 234)` | 25+ |
| `390×844` | 200 | No | `65px` | `533px` | `13,813px` | `32.71px` Manrope | `rgb(248, 244, 234)` | 25+ |
| `430×932` | 200 | No | `65px` | `531px` | `13,945px` | `33.57px` Manrope | `rgb(248, 244, 234)` | 25+ |

---

## 3. Concrete Observed Visual, UX, Responsive & Asset Defects (Severity-Ranked)

### Severity 1 — Critical Credibility & Usability Defects

1. **Mobile Brand Wordmark Truncated Mid-Word on 360px and 390px Viewports**
   - **Visual Evidence:** `home-mobile-390x844-fold.png`, `home-mobile-360x800-fold.png`, `properties-workspace-mobile-390x844.png`, `search-mobile-390x844.png`
   - **Observed Behavior:** At `390px` (standard iPhone 14/15), the header logo clips to **`property2!`**. At `360px` (standard Android), it clips to **`propert`** — cutting off the core brand identity itself!
   - **Root Cause (`src/components/navigation/responsive-navigation.tsx:122`):** Five controls compete inside the `65px` mobile bar (`Menu button` + `BrandIdentity` with `shrink overflow-hidden` + `CitySelector` pin button + `Search` icon button + `Register` pill button).

2. **`--primary` Token Inversion Causes Burgundy Text Flood Across the Public UI**
   - **Visual Evidence:** `search-desktop-1440x900.png`, `properties-workspace-desktop-1440x900.png`, `home-desktop-1440x900-full.png`, `projects-desktop-1440x900.png`
   - **Observed Behavior:** Property card titles (`Lodha World Towers — 4 BHK...`), city/type selector values (`All India`, `Residential`), filter headings (`Purchase Budget (INR)`), spec text (`2,200 sq.ft. Carpet`, `4 BHK`), lister names (`Property Owner`), result counts (`5 properties found`), and sort buttons ALL render in Burgundy (`#6B0F29`) instead of Deep Slate (`#1E2936`), producing a fatiguing, visually flat monochrome-burgundy wall of text.
   - **Root Cause (`src/styles/globals.css:29,113,124`):** Legacy `:root` mapped `--primary` to `#110D10` (dark text/ink) and `--accent` to burgundy. When `.property25-theme` remapped BOTH `--primary` AND `--accent` to Burgundy Prime (`#6B0F29`), hundreds of existing `text-primary` references silently turned burgundy while losing distinction between primary ink and brand accent!

3. **Split Legacy Theme & Forbidden Metallic Gold Still Live in Codebase & Footer**
   - **Visual Evidence:** `home-desktop-1440x900-full.png` (footer wordmark) + source code verification
   - **Observed Behavior:**
     - `src/components/brand/brand-logo.tsx:131-140` hardcodes legacy Pitch Noir (`#110D10`), legacy Velvet Merlot (`#6B1D2F`, NOT `#6B0F29`), and legacy **Champagne Gold (`#E6CC80`)** on the dark footer `25` wordmark (explicitly disallowed by the approved brand guide).
     - `src/lib/constants/brand.ts:12-24` and `src/styles/globals.css:11-74` still define the old Pitch Noir / Velvet Merlot / Champagne Gold theme for `:root`, affecting `/dashboard/*` (broker, owner, builder) and `/admin/*`, plus `themeColor: "#110D10"` in `src/app/layout.tsx:81`.

4. **Property Card Photo Overlay Collision Cuts Off Verification Badge**
   - **Visual Evidence:** `search-desktop-1440x900.png`, `properties-workspace-desktop-1440x900.png`
   - **Observed Behavior:** On every desktop list-view card (`310–340px` image column), top-left badges (`Featured` + `Verified Listing`) collide with top-right action pills (`Compare` + `Share` + `Lock`), clipping `"Verified Listing"` into `"Verified I"` behind the `"Compare"` button.
   - **Root Cause (`src/components/property/property-card.tsx:178-268`):** Five competing pill badges/buttons are placed in the same top `12px` horizontal band (`left-3 right-24` is insufficient when `"Compare"` includes text label + icon alongside two `32px` buttons).

5. **Oversized Homepage Hero (`799px`) With 18 Permanently Exposed Controls & Truncated Inputs**
   - **Visual Evidence:** `home-desktop-1440x900-fold.png`, `home-desktop-1280x800-fold.png`, `home-tablet-768x1024-fold.png`
   - **Observed Behavior:**
     - Header (`77px`) + Hero (`799px`) consumes **`876px`** at `1440×900` (zero listings visible above the fold) and overflows the `800px` viewport on `1280×800` laptops (clipping the hero's bottom quick-link bar).
     - At `768×1024` tablet, `<HeroSearch />` switches to desktop layout (`md:block`), inflating the hero to **`931px`**.
     - The recessed beige box permanently displays **18 controls** (2 budget dropdowns, 5 BHK pills, 3 status pills, 8 property-type pills across 2 rows, plus Reset).
     - Both budget dropdowns truncate visibly to **`No mini...`** and **`No maxi...`** even at `1440px` and `1920px`, and the search placeholder truncates mid-word to **`...Golf Course R`**.

6. **Fragmented Search Architecture (3 Distinct Search UIs + Stacked Chrome Overload)**
   - **Visual Evidence:** `home-desktop-1440x900-fold.png`, `search-desktop-1440x900.png`, `properties-workspace-desktop-1440x900.png`, `properties-workspace-mobile-390x844.png`
   - **Observed Behavior:**
     - Homepage `/` submits to `/search` (which repeats `<HeroSearch />` with **no sidebar filters** and hides advanced filters behind a small top-right `"Advanced Filters"` link to `/properties`).
     - `/properties` renders a completely different 3-row search header + sparkle-icon Quick Filters + full hero banner + sidebar + results toolbar — pushing the first listing **`550px+` down on desktop** and **`630px` down on mobile** (leaving only the image of listing #1 visible on an `844px` iPhone without scrolling).
     - City selector `"All India v"` is duplicated in BOTH the sticky header and the search bar directly beneath it.

---

### Severity 2 — High-Impact UX, Content Integrity & Responsive Defects

7. **Property Detail Gallery Gating Contradiction, Legacy Brand Leak & Mobile Sticky Bar Overlap**
   - **Visual Evidence:** `property-detail-desktop-1440x900.png`, `property-detail-mobile-390x844.png`
   - **Observed Behavior:**
     - Guest visitors see a property photo on `/` and `/search`, then click into `/property/[slug]` only to hit a huge blank grey placeholder (`"Architectural photos are pending upload for this listing."`) paired with a sign-in gate banner (`requiresPhoneVerification`).
     - The Advertiser Sidebar leaks a deprecated brand name from live DB seed data: **`LISTED BY: Sasti Properties Verified Desk`** (ref `SP-REAL-001`).
     - Viewing a `₹62 Cr` Gurgaon property displays **`Similar Properties Nearby`** located in Noida (`₹3.45 Cr`), Bangalore (`₹2.48 Cr`, `₹1.42 Cr`), and Mumbai (`₹14.85 Cr`) alongside a `"Browse All in Gurgaon →"` link.
     - 4-column `Key Highlights` tiles truncate on desktop (`4 BHK · 5 Baths · ...`, `14th Floor of 38 ...`) and severely truncate on mobile (`4 BHK · ...`, `14th Flo...`, `Semi-Fu...`, `North-E...`).
     - On mobile full-page capture (`property-detail-mobile-390x844.png`), the fixed mobile CTA bar overlaps the property title section mid-flow.

8. **Duplicate Homepage Listing, Identical Photos, Watermarked Repo Asset & 4.13 MB Unoptimized File**
   - **Visual Evidence:** `home-desktop-1440x900-full.png`, `search-desktop-1440x900.png`, and local `public/images/` inspection
   - **Observed Behavior:**
     - `DLF The Camellias — 4 BHK Golf-Course Residence` appears as Card #1 in Section 02 (`Featured Properties`) and is **immediately repeated** in Section 03 (`Featured Residence Spotlight`) (`src/app/(public)/page.tsx:224-268` computes deduplicated `gridItems` but passes full `combinedUniqueProperties` instead!).
     - All 5 live DB properties display the exact same photograph (`1/1`), leaving an unbalanced 5-card grid (3 on row 1, 2 on row 2 with a 1/3 empty void).
     - **Asset Quality Defects Discovered on Disk:**
       - `public/images/properties/godrej-woods.jpg` is a third-party broker logo graphic (`Mr. PropAdvisor`), NOT a residential photograph.
       - `public/images/properties/lodha-world-towers.jpg` is **`4.13 MB`** unoptimized JPEG.
       - `public/branding/land-space-finder-*.svg` (7 SVG files) are **`246 KB` each** because they embed a base64 raster PNG inside `<svg><image>`.
     - Card specs truncate in 3-column desktop grid (`5,800 sq.ft. Ca...`, `1,185 sq.ft. C...`, `785 sq.ft. Car...`) and carry an overloaded 9-datum grid per card.

9. **Broken/Missing City Imagery on Homepage Bento & `/cities` Directory**
   - **Visual Evidence:** `home-desktop-1440x900-full.png`, `cities-desktop-1440x900.png`
   - **Observed Behavior:** Only 13 cities have photography in `public/images/cities/`. The remaining 23 featured cities (including **Ghaziabad** and **Faridabad**, which appear in the homepage's top 7 Bento grid!) render as sterile grey gradient boxes with centered pin placeholders.

10. **Four Consecutive Ivory Creme Sections (`2,716px` Surface Monotony) & Container Width Drift**
    - **Visual Evidence:** `home-desktop-1440x900-full.png` + computed section telemetry
    - **Observed Behavior:** Sections 05 (`Explore Popular Locations`), 06 (`Calculators`), 07 (`FAQ`), and 08 (`Seller CTA`) all compute to `rgb(248, 244, 234)` (`#F8F4EA`) consecutively because `.lsf-section-slate` and `.lsf-section-warm` both resolve to `--background`.
    - Three different max-width containers coexist across adjacent sections/pages: `.p25-container` (`80rem`/`90rem`), Tailwind `.container` (`1320px`), and hardcoded `max-w-[1440px]`.

11. **Broken Desktop Header Flex Layout on `/resources/emi-calculator`**
    - **Visual Evidence:** `emi-calculator-desktop-1440x900.png`
    - **Observed Behavior:** The page H1 (`Home Loan EMI, Amortization & Prepayment Calculator`) is compressed into a narrow ~280px column wrapping onto 6 vertical lines beside an unwrapping horizontal strip of 9 tool pills.

12. **Mobile Touch Target Accessibility Failures & Excessive Scroll Depth**
    - **Measured Evidence:** `p25-baseline-metrics.json` (`mobile-390x844`)
    - **Observed Behavior:** Mobile hero intent tabs (`Buy`, `Rent`, `Commercial`, `Plots`) and homepage city/BHK filter pills measure **`28px` height** (failing WCAG 2.5.8 / mobile ergonomic `44px` minimum). Total mobile homepage height reaches **`13,813px`** (~16.4 screens).

13. **Unverified Marketing Copy & Live Technical/SEO Bugs Confirmed in Code**
    - `CuratedPropertiesExplorer` hardcodes `"Browse RERA-registered residences..."` even if non-RERA or commercial/plot listings appear.
    - `src/modules/seo/service.ts:735-750` checks `Boolean(filters.furnishing || ...)` on empty arrays `[]` (always truthy!), accidentally emitting **`noindex, follow`** on clean `/properties`.
    - 25+ public pages double-append **`| property25 | property25`** in `<title>` metadata.
    - `/search` sort pills wrap awkwardly on desktop leaving `"Area: Smallest"` orphaned on a second line.
