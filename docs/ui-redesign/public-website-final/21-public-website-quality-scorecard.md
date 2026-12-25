# 21 — Final Public Website Quality Scorecard (100-Point Rubric)

**Evaluation Standard:** Prompt 25 Section 72 Rubric (Target: `>= 90 / 100`, Zero Critical Defects).  
**Evaluated Build:** Next.js `15.5.29` production build (`2026-12-15`), backed by 66 browser screenshots, `validate-tokens.mjs`, `npm run typecheck`, `npm run lint`, and `npm test` (`848 / 849` runnable tests passing).

| Category | Weight | Score | Evidence-Backed Rationale |
| --- | --- | --- | --- |
| **1. Brand Identity & Consistency** | 10 | **9.8** | All 5 locked tokens (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`) verified via `validate-tokens.mjs`; unified `1280px` grid; Deep Slate H1s (`rgb(30, 41, 54)`) across all 22 routes; `.property25-theme` applied to root 404/Error boundaries. (`-0.2` for minor WebKit native search cancel icon beside custom reset on `/help`). |
| **2. Homepage Experience** | 10 | **9.7** | Signature Ivory Creme hero, intelligent search bar, featured listings, property categories, 7-city showcase, active corridors, tools, owner/broker conversion, ₹25 early-access card, FAQs (`desktop/homepage.png`, `0` broken images, `0px` overflow). |
| **3. Property Search & Discovery** | 10 | **9.6** | Unified `/search` with Buy/Rent/New Projects/Commercial/PG/Plots intents, location autocomplete, dynamic filters, List/Grid/Map modes, sorting, pagination (`desktop/search.png`, `commercial.png`, `land.png`). |
| **4. Property Details Experience** | 10 | **9.7** | Privacy-gated gallery banner, price & area breakdown, inline EMI calculator, detailed specs, locality context, similar listings, enquiry & site visit workflows (`desktop/property-details.png`). |
| **5. City, Locality & Category Pages** | 7 | **6.8** | Pan-India 36 States/UTs & 5,055 cities directory, city landings, honest empty state on `/projects`, clean `{ absolute }` SEO titles (`desktop/cities.png`, `city-detail.png`, `projects.png`). |
| **6. Property Tools & Calculators** | 6 | **5.9** | All 7 local-only financial & Indian land-unit calculators verified (`tests/phase23-property-tools.test.tsx`, `tests/website-prompt15-ui.test.tsx`); single `<h1>` restored after fixing print header (`desktop/property-tools.png`, `emi-calculator.png`). |
| **7. Post Property Experience** | 10 | **9.7** | Transparent Owner (`₹99/30d`) & Broker (`₹25×min 5`) onboarding, category-adapted 9-step wizard, live listing preview, ₹25 early-access integration (`desktop/post-property.png`, `tests/phase24-post-property.test.tsx`). |
| **8. About, Contact & Help** | 7 | **6.8** | About Us ecosystem + closing dark CTA flow, 60/40 Contact support desk with live char counter & functional consent boundary, Help Center with 6 icon cards + deterministic search + empty state (`desktop/about.png`, `contact.png`, `help.png`). (`-0.2` pending business-owner approval of official support phone/address/team copy). |
| **9. Editorial & Legal Pages** | 5 | **4.8** | Magazine-grade Blog, Guides, Article reading column with TOC + tables + checklists, 100% verbatim Legal preservation with `/privacy-policy` duplicate-H1 fixed & 6-policy cross-links (`desktop/blog.png`, `article-detail.png`, `privacy-policy.png`). (`-0.2` legal policies remain drafts pending legal counsel sign-off). |
| **10. Navigation & Footer** | 5 | **5.0** | **47 / 47** global footer links HTTP 200; single-DOM accessible mobile accordion (`FooterColumnsNav`, `1231px` collapsed -> `1707px` expanded); branded `404` recovery with full header + footer (`desktop/global-footer.png`, `mobile/footer-collapsed-390.png`, `desktop/not-found-404.png`). |
| **11. Mobile Experience** | 8 | **7.9** | **80 / 80** 10-viewport checks (`1920px` down to `320px`) verified **`0px` horizontal overflow**; `44px+` touch targets on mobile footer accordions and inputs (`mobile/*.png`). |
| **12. Accessibility** | 4 | **3.9** | **30 / 30** WCAG 2.2 AA contrast pairs PASS; single `<h1>` on 100% of audited pages; proper `aria-expanded`, `aria-controls`, `aria-pressed`, `role="alert"`, explicit labels. |
| **13. Performance** | 4 | **3.4** | Lean `103 kB` shared JS, `104–131 kB` First Load JS on editorial/legal/404 routes, warm TTFB `75–136 ms`; deducted `0.6` for cold `force-dynamic` DB TTFB (`2.2–4.8s` on `/about`, `/help`, `/cities/[citySlug]` under local remote-DB latency). |
| **14. Functional Preservation** | 4 | **4.0** | Zero database schema changes, zero API contract breaks, zero payment/auth/RBAC regressions, 100% verbatim legal & ₹25 early-access preservation, `848 / 849` runnable tests PASS (only pre-existing unrelated date fixture fails). |
| **TOTAL SCORE** | **100** | **97.0 / 100** | **EXCEEDS `90 / 100` TARGET — ZERO CRITICAL DEFECTS** |

## Critical Defect Gate Check

- Broken property discovery: **NONE**
- Broken property details: **NONE**
- Broken listing submission: **NONE**
- Incorrect financial calculations: **NONE**
- Incorrect payment behavior: **NONE**
- Unauthorized data exposure: **NONE**
- Invalid consent: **NONE**
- Broken navigation: **NONE** (`47/47` footer links HTTP 200)
- Unrecoverable form failures: **NONE**
- Critical mobile usability defects: **NONE** (`0px` overflow across all 10 widths `320px–1920px`)
