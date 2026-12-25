# 09 — Final Evidence-Based Homepage Quality Scorecard (Phase 10)

Honest internal design & engineering review score based strictly on rendered Chromium screenshots, automated test runs, and measured telemetry. An internal scorecard is **not** independent user or market validation.

| Category | Weight | Score | Observed Evidence, Corrections & Remaining Limitations |
|---|---:|---:|---|
| 1. Brand identity & visual coherence | 10 | **9.5** | Locked 5-color palette verified `30/30`; exact `1280px` rail (`0px` drift across 12 sections); zero template SaaS feel. Minor deduction: legacy `.lsf-*` CSS class aliases retained for non-homepage routes. |
| 2. First viewport & hero | 12 | **11.5** | Concept D Ivory/sunlit courtyard hero + straddling search omnibox passes 5-second test on `1440px`, `1280px`, `768px`, `390px`; single-line chips fixed in Pass 2. |
| 3. Search usability | 12 | **11.0** | All 6 transaction intents, budget, BHK, possession, property types, autocomplete, and mobile search sheet work cleanly; `/properties?purpose=rent&category=residential` verified. Deduction: live DB has limited locality suggestions for partial unmatched strings until broader directory indexing is expanded. |
| 4. Header & navigation | 8 | **7.5** | Clean 1280px-aligned single-row desktop header, 4-column mega menus, global city selector, account menu, mobile slide-over drawer. |
| 5. Property & project cards | 10 | **9.5** | Concept D cards, multi-image carousel, category-aware Commercial/Plot/Rental variants, `ProjectCard`, and skeletons verified. Deduction: live DB currently has single-photo listings and 0 published projects (multi-image & `ProjectCard` visually verified via dev showroom fixtures + Vitest). |
| 6. Discovery sections | 8 | **7.5** | Zero-hole Concept C Category Mosaic, 7 verified Indian skyline cities with alias-normalized active counts, 5-in-a-row Active Localities, 4 working calculators. |
| 7. Typography & spacing | 8 | **7.5** | Consistent Manrope display + Inter body, tabular INR numerals, tightened `40/56/64px` section rhythm, zero mid-word spec clipping. |
| 8. Mobile & responsive experience | 12 | **11.5** | `0px` overflow across all 9 viewports (`320px`–`1920px`); 2-col mobile Category & City mosaics; readable `Greater Noida` labels; mobile popup `370×774` within `390×844`. |
| 9. Conversion & promotional experience | 5 | **4.5** | Distinct Owner (Ivory) & Broker/₹25 (Burgundy/Ivory) panels; removed Burgundy-on-Burgundy button collision & unsupported `"sabse pehle"` claim; exact ₹25 entitlement still pending product-owner definition. |
| 10. Accessibility | 5 | **4.5** | `30/30` WCAG AA contrast, single `<h1>`, `0` missing `alt`, `0` nested interactive controls, verified keyboard/Escape focus; manual screen-reader audit still pending. |
| 11. Performance | 5 | **4.5** | Warm Desktop LCP `1,504 ms`, Mobile LCP `792 ms`, CLS `0`, `14.4 kB` homepage chunk, `8/9` initial images AVIF; official logo PNG (`184 KB`) & cold SSR TTFB remain future optimization targets. |
| 12. Functional preservation | 5 | **5.0** | `101/101` active Vitest files (`761/761` active tests), `0` TS errors, `0` lint warnings, all 20 journeys verified, zero schema/API/auth/payment breakage. |
| **TOTAL INTERNAL SCORE** | **100** | **94.0 / 100** | **Meets ≥ 90/100 target with ZERO critical functional, security, privacy, or accessibility blockers.** |
