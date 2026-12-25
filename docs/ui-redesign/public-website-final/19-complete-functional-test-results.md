# 19 — Complete Functional & Regression Test Results

**Execution Date:** 2026-12-15

## 1. Automated Verification Commands Executed

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **Phase 25 New Unit/UI Suite** | `npx vitest run tests/phase25-public-website.test.tsx` | **PASS (8/8)** | Covers Privacy Policy single H1 + verbatim notice + cross-links, About Us, Contact Us live counter & functional consent, Help Center search/category/empty state, Blog honest badge & article TOC, FAQ accordion, Footer mobile accordion & zero fake socials, Branded 404 & ErrorBoundary |
| **Design Token & Contrast Validator** | `node scripts/design-system/validate-tokens.mjs` | **PASS (30/30)** | All 5 locked brand hex values, 30 WCAG 2.2 AA pairs, Tailwind 3.4 scan |
| **TypeScript Typecheck** | `npm run typecheck` | **PASS (0 errors)** | `tsc --noEmit -p tsconfig.check.json` |
| **ESLint Strict Check** | `npm run lint` | **PASS (0 warnings)** | `eslint src tests --max-warnings=0` |
| **Production Next.js Build** | `npm run build` | **PASS (0 errors)** | 40/40 static pages generated, 103 kB shared JS |
| **Full Vitest Regression Suite** | `npm test` | **848 / 849 runnable PASS** | `115` files passed, `1` file skipped (`3` live DB tests skipped), `1` pre-existing unrelated failure (`tests/broker-agency.test.ts:884`) |

## 2. Pre-Existing Unrelated Test Failure (Transparently Disclosed)

- **File:** `tests/broker-agency.test.ts:884` (`Test H, I & J`)
- **Failure:** `expect(analyticsJson.totals.periodViews).toBe(12)` received `0` (`viewsTotal` passed at `42`).
- **Root Cause:** Unrelated broker analytics test fixture hardcodes view date `2026-11-15`, which fell outside the rolling 30-day analytics window on `2026-12-15` (pre-existing prior to Phase 24 & Phase 25; untouched per strict scope rules).

## 3. Public-Website Functional Smoke & Browser QA Summary

- **Homepage (`/`):** Hero search tabs, featured listings, property categories, city showcase (7/7 photos), active corridors, calculators, owner & broker conversion, ₹25 early-access modal (once-only verified), FAQ accordion — **PASS**.
- **Search & Filters (`/search`, `/search?intent=commercial`, `/search?intent=plots`):** Live inventory, List/Grid/Map views, sorting, advanced filters — **PASS**.
- **Property Details (`/property/lodha-world-towers-worli-mumbai`):** Privacy-gated gallery banner, price/area breakdown, inline EMI calculator, detailed specs, similar listings — **PASS**.
- **Projects, Cities & Tools (`/projects`, `/cities`, `/cities/gurugram`, `/resources`, `/resources/emi-calculator`):** Filters, pan-India 36 States/UTs directory, interactive calculators — **PASS**.
- **Post Property (`/post-property`):** Transparent ₹99 Owner / ₹25×min 5 Broker plans, category forms, ₹25 Early-Access Offer, FAQs — **PASS**.
- **Phase 25 Surfaces (`/about`, `/contact`, `/help`, `/help/[slug]`, `/faq`, `/blog`, `/guides`, `/blog/[slug]`, `/privacy-policy`, `/terms-and-conditions`, `404`):** Single `<h1>`, `0px` overflow across 10 viewports, `47/47` footer links HTTP 200, mobile footer accordions verified — **PASS**.
- **Intermittent Hydration Observation:** During automated Playwright multi-route sequential sweeps (`qa-report.json`), isolated React `#418` hydration notices occurred intermittently on certain rapid navigations in `next start`, while dedicated production-mode hydration verification (`task-5384`) and dev-mode verification (`task-5372`) on `/property/...`, `/search?intent=commercial`, `/faq`, and `/blog/...` produced **0** errors. Logged transparently in `23-remaining-blockers.md` for continued monitoring during Prompt 26+.
