# 09 — Market-Ready Quality Scorecard (Internal Design & Regression Rubric)

**Purpose:** A 100-point internal evaluation benchmark used to score the existing Property25 baseline honestly, compare visually inspected competitors strictly where evidence exists, and establish measurable acceptance gates across Phases 02–50.  
**Disclaimer:** This is an internal engineering and product design evaluation tool — NOT an external industry certification. Criteria that were not directly observed or tested on an external site are explicitly recorded as `Unverified` (never invented).

---

## 1. Scoring Categories & Concrete Acceptance Criteria (Total: 100 Points)

| # | Category | Max Pts | Concrete Scoring Criteria |
|---|---|---|---|
| 1 | **Brand Credibility** | 10 | Official mark intact at all viewports (zero clipping), approved 5-color palette fidelity (no legacy gold/brand leaks), authentic imagery (no broken/watermarked assets), zero fake claims or dark patterns |
| 2 | **Visual Hierarchy** | 10 | Clear focal progression (Hero → Search → Inventory → Discovery), crisp separation between primary ink (`#1E2936`), secondary chrome (`#2F4A64`), and primary CTA (`#6B0F29`), disciplined alternating surfaces |
| 3 | **Typography & Readability** | 8 | Legible scale (`15–16px` body, clear H1–H3 ratio), crisp INR `₹` + `tabular-nums`, zero mid-word truncation of labels/headings/units, clean line-height & measure |
| 4 | **Layout & Spacing** | 8 | Consistent container grid across all sections/pages, balanced card grids (no awkward voids or crushed flex rows), disciplined section rhythm (no 4 consecutive identical background bands) |
| 5 | **Property Search Usability** | 12 | Fast time-to-search, clean multi-intent switching (Buy/Rent/Projects/Commercial/PG/Plots), unified search/filter model without duplicate controls, progressive disclosure (no 18-pill hero dump), strong autocomplete & map sync |
| 6 | **Property Card Usability** | 8 | Zero badge/button overlay collision, scannable price + 4-slot category-aware specs without truncation, clean save/compare/contact hierarchy, distinct residential/commercial/plot/rental formatting |
| 7 | **Navigation & Discovery** | 8 | Clean single-row `68–72px` header, clear mega-menu/dropdown IA, non-blocking city switching, clear city/locality/project discovery with verified visuals, coherent breadcrumbs |
| 8 | **Mobile Experience (`360–430px`)** | 12 | Unclipped brand header, intentional mobile search/filter sheets (not compressed desktop), `>=44px` touch targets, zero horizontal overflow, clean safe-area (`pb-safe`) single bottom bar, fast access to listing #1 |
| 9 | **Conversion Experience** | 8 | Clear, ethical buyer enquiry / site-visit CTAs, non-contradictory guest media gating, clear Owner (₹99) & Broker (₹25) onboarding paths, transparent consent & confirmation states |
| 10 | **Accessibility** | 6 | WCAG AA/AAA text contrast, visible keyboard focus rings, ARIA combobox/dialog/tab semantics, `prefers-reduced-motion` compliance, proper touch target sizing |
| 11 | **Performance** | 5 | Optimized images (no `4.13 MB` raw JPEGs or `246 KB` base64-in-SVG logos), low CLS, lazy-loaded maps/carousels, clean above-the-fold LCP |
| 12 | **Functional Consistency** | 5 | Preserved routes/APIs/query contracts, zero broken internal links, no live SEO/metadata bugs (`noindex` on `/properties`, doubled `<title>` suffix), honest empty/error states |

---

## 2. Property25 Baseline Evaluation (Evidence-Verified: **52.5 / 100**)

| Category | Max | Baseline Score | Concrete Evidence Behind Score |
|---|---|---|---|
| **1. Brand Credibility** | 10 | **4.5** | Official mark clipped on 360/390px (`propert` / `property2!`); legacy `#E6CC80` gold in footer logo; `"Sasti Properties Verified Desk"` live DB leak on PDP; third-party `Mr. PropAdvisor` logo in `public/images/properties/godrej-woods.jpg`; identical photo on all 5 live listings; unverified `"RERA-registered"` section copy. |
| **2. Visual Hierarchy** | 10 | **4.5** | `--primary` token inversion turns card titles, filters, specs, and counts Burgundy (`#6B0F29`) instead of Deep Slate (`#1E2936`); 4 consecutive Ivory Creme bands (`2,716px` monotony); split legacy Pitch Noir theme in `/dashboard` & `/admin`. |
| **3. Typography & Readability** | 8 | **5.0** | Good `Inter` + `Manrope` local variable fonts with `tabular-nums`, BUT `No mini...`, `No maxi...`, `...Golf Course R`, `5,800 sq.ft. Ca...`, `4 BHK · 5 Baths · ...` truncate across hero, cards, and PDP; EMI calculator H1 crushes onto 6 vertical lines. |
| **4. Layout & Spacing** | 8 | **4.0** | `799px` hero leaves zero inventory above fold (`931px` on tablet); 3 competing container widths (`80rem`, `1320px`, `1440px`); 5-card grid leaves 1/3 void; Category Bento leaves 1-tile hole; 23/36 cities show grey placeholder boxes; duplicate `DLF The Camellias` in Section 02 & 03. |
| **5. Property Search Usability** | 12 | **5.5** | Strong backend search/autocomplete/Leaflet map capability, BUT split across 3 inconsistent search UIs (`/`, `/search`, `/properties`) with incompatible URL contracts, 18 exposed hero pills, duplicate `"All India"` selector, and `550–630px` chrome before listing #1 on `/properties`. |
| **6. Property Card Usability** | 8 | **3.5** | Top-left `Verified Listing` badge collides with `Compare` button (`Verified I`); 9 cluttered spec items per card with mid-word truncation; Burgundy text fatigue; identical stock photo across all 5 cards. |
| **7. Navigation & Discovery** | 8 | **5.0** | Clean desktop nav taxonomy & working Pan-India city directory (`5,055` cities), BUT mobile header clips logo, `Saved` control hidden `< lg`, grey broken city thumbnails on homepage Bento, and cross-city `"Similar Properties Nearby"` bug on PDP. |
| **8. Mobile Experience** | 12 | **4.5** | Zero horizontal overflow & dedicated mobile search sheet are positives, BUT brand wordmark clips at 360/390px, hero tabs/pills are `28px` tall (`<44px`), `/properties` hides listing #1 below `630px` chrome, PDP sticky bar collides mid-scroll, and homepage is `13,813px` long. |
| **9. Conversion Experience** | 8 | **4.5** | Clear `Claim Your ₹25 Offer` waitlist modal with explicit privacy consent and zero dark patterns; strong backend enquiry/site-visit/Razorpay flows — deducted for guest blank-gallery shock on PDP and unclear Owner (₹99) vs. Broker (₹25) positioning on homepage. |
| **10. Accessibility** | 6 | **4.0** | Good skip-link, `focus-visible` ring, Radix keyboard primitives, and `prefers-reduced-motion` support; deducted for 25+ `<36px` mobile touch targets (`28px` pills) and clipped interactive badges. |
| **11. Performance** | 5 | **3.0** | Local fonts preloaded cleanly; deducted for `4.13 MB` unoptimized `lodha-world-towers.jpg`, seven `246 KB` base64-PNG-in-SVG logos, and `force-dynamic` heavy homepage queries. |
| **12. Functional Consistency** | 5 | **4.5** | Honest empty states (`/projects` = 0), preserved waitlist locking, working calculators & compare; deducted `-0.5` for live `/properties` `noindex` array bug and doubled `| property25 | property25` page titles. |
| **TOTAL** | **100** | **52.5** | **Baseline Pre-Redesign Score (Phase 01)** |

---

## 3. Comparable Competitor Observations (Visually Verified Surfaces Only)

*Only directly visually captured platforms are evaluated below. WAF-blocked platforms (`Housing.com`, `99acres`, `Square Yards`, `Bayut`, `Zillow`, `Realtor.com`, `Redfin`, `Rightmove`) are marked **Inaccessible / Unverified** and excluded from numerical totals.*

| Category (Max) | Property Finder *(Home+SRP+PDP+Projects+Mobile)* | Magicbricks *(Home+SRP+Mobile)* | NoBroker *(Home+SRP+PDP+Mobile)* | Airbnb *(Home Desktop+Mobile)* | Compass *(Home Desktop+Mobile)* |
|---|---|---|---|---|---|
| Brand Credibility (10) | **9.0** | 7.0 *(contest promo clutter)* | 6.5 *(4 popups + loud mobile tiles)* | **9.5** | **9.5** |
| Visual Hierarchy (10) | **9.5** | 7.5 | 7.0 | **9.5** | **9.0** |
| Typography & Readability (8) | **7.5** | 6.5 | 6.0 | **7.5** | **7.5** |
| Layout & Spacing (8) | **7.5** | 6.5 | 6.0 | **8.0** | **7.5** |
| Search Usability (12) | **11.0** | **10.0** | 8.5 | **10.0** *(leisure-scoped)* | `Unverified` *(SRP not captured)* |
| Property Card Usability (8) | **7.5** | **7.0** | 6.5 | **7.5** *(non-RE)* | **7.5** *(mobile card)* |
| Navigation & Discovery (8) | **7.5** | 6.5 | 6.0 | **7.5** | 7.0 |
| Mobile Experience (12) | **10.5** | 8.5 *(tab clip + app nag)* | 6.0 *(super-app promo tiles)* | **11.0** | **10.0** |
| Conversion Experience (8) | **7.5** | 7.0 | 6.5 *(popup fatigue)* | `Unverified` | `Unverified` |
| Accessibility (6) | `Unverified` | `Unverified` | `Unverified` | `Unverified` | `Unverified` |
| Performance (5) | `Unverified` | `Unverified` | `Unverified` | `Unverified` | `Unverified` |
| Functional Consistency (5) | `Unverified` | `Unverified` | `Unverified` | `Unverified` | `Unverified` |
| **Verified Subtotal** | **77.5 / 84** *(92.3%)* | **66.5 / 84** *(79.2%)* | **59.0 / 84** *(70.2%)* | **70.5 / 76** *(92.8%)* | **58.0 / 64** *(90.6%)* |

---

## 4. Phase-by-Phase Target Acceptance Gates (Phases 02–50)

| Milestone | Target Minimum Score | Mandatory Zero-Tolerance Exit Criteria |
|---|---|---|
| **End of Public Website Redesign (Phase 20)** | **>= 88 / 100** | Zero mobile wordmark clipping (`360–430px`); zero Burgundy reading text (`--primary` fixed); zero card badge collisions; desktop hero `<= 450px` with Section 2 peeking above fold; zero broken/watermarked/4MB assets; `44px+` mobile touch targets; unified SRP chrome (`<= 140px` above listing #1 on desktop); `/properties` `noindex` & doubled `<title>` bugs fixed |
| **End of Broker + Owner Dashboards (Phase 38)** | **>= 92 / 100** | Legacy Pitch Noir / Champagne Gold purged from `/dashboard/*`; cohesive commercial table/KPI/CRM UX preserving all Razorpay & CRM flows |
| **End of Super Admin + Final QA (Phase 50)** | **>= 95 / 100** | Full cross-platform palette & component consistency across all 4 interfaces; automated Vitest + Playwright + Hercules E2E regression suite passing across light/waitlist & full-launch modes |
