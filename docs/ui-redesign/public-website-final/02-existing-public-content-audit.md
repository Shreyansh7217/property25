# 02 — Existing Public Content Audit

**Baseline Audit Capture:** `docs/ui-redesign/public-website-final/screenshots/before-after/baseline-audit.json`  
**Audit Date:** 2026-12-15

## 1. Existing Content Sources Verified

1. **CMS Corporate & Policy Pages (`src/modules/website/seed-data.ts` -> `SEED_CORPORATE_AND_POLICY_CMS_PAGES`):**
   - `about` ("Structured Real Estate Discovery & Workflows Across India") — includes `SPLIT_HERO`, `RICH_TEXT_MEDIA`, `FEATURE_GRID` (Mission/Vision, Implemented Capabilities, Core Principles), `TRUST_GRID` (Multi-Role Ecosystem), `DISCLOSURE_BOX` (Team & Governance Disclosure stating no fictional founder profiles are displayed), and closing `CTA`.
   - Legal drafts: `privacy-policy`, `terms-and-conditions`, `cookie-policy`, `disclaimer`, `listing-policy`, `grievance-redressal` — all carry an explicit `Operational Policy Draft — Pending Formal Legal Review` badge and structured legal clauses.
   - `privacy-policy` also appends a 5-paragraph supplemental notice (`"Account verification and property activity"`) in `src/app/(public)/[slug]/page.tsx`.
2. **Support & Contact Backend (`POST /api/support/tickets`):**
   - Persists structured `SupportTicket` records with unique trackable references, moderation priority rules (`REPORT_LISTING` & `TECHNICAL_SUPPORT` flagged `HIGH`), rate limiting, and signed-in thread replies at `/dashboard/support`.
   - Zero verified public phone number, office address, or business hours are configured in environment/CMS — honestly omitted rather than fabricated.
3. **Editorial Content (`src/modules/website/seed-data.ts` + DB overrides):**
   - **Blog:** 8 published Indian real estate articles (Carpet Area, RERA Verification, Home Loan EMI, Site Visit Checklist, Rental Yield, Commercial Specs, Rentals/Co-Living, Plots vs Apartments).
   - **Guides:** Step-by-step buyer/seller/site-visit playbooks.
   - **Help Center:** 12 help articles across 6 topic categories (`Getting Started`, `Account & Security`, `Searching & Shortlisting`, `Posting & Moderation`, `Broker & Agency CRM`, `Enquiries, Visits & Support`).
   - **FAQ:** 20 structured Q&As across 8 categories.

## 2. Five Concrete Baseline Visual & Structural Defects Identified

| # | Severity | Page / Area | Baseline Finding (Verified in `baseline-*.png`) | Phase 25 Resolution |
| --- | --- | --- | --- | --- |
| 1 | **Critical** | `/privacy-policy` | Rendered **2 `<h1>` elements**: an unstyled white `<section>` dumped above `EditorialPageHero` (`baseline-privacy-1440.png`). | Moved verbatim 5-paragraph notice into `CmsDynamicPageRenderer`'s `supplementalNotice` prop (`<h2>` inside legal reading flow). Strictly 1 `<h1>`. |
| 2 | **Critical** | `404` (`src/app/not-found.tsx`) | Rendered outside `(public)/layout.tsx` without `.property25-theme` — primary button rendered black instead of Burgundy Prime `#6B0F29`, lacked header nav and marketplace recovery cards (`baseline-404-1440.png`). | Wrapped in `.property25-theme`, added branded recovery header, Burgundy Prime CTA, 6 marketplace shortcuts, and `SiteFooter`. |
| 3 | **High** | About, Contact, Help, FAQ, Blog, Legal | Legacy `text-primary` (now Burgundy `#6B0F29`) bled into H1/H2/H3 headings, form labels, typed input text, and legal clause titles (`baseline-about-1440.png`, `baseline-contact-1440.png`, `baseline-terms-1440.png`), while containers drifted at `max-w-[1440px]`. | Unified all headings, labels, and input values to Deep Slate `text-foreground` (`#1E2936`), standardized containers to `max-w-[1280px]`, and reserved Burgundy Prime strictly for primary CTAs, active tabs, and micro-accents. |
| 4 | **High** | Global Footer on Mobile (`390px`) | All 5 columns (34 links) rendered flat in a 2-column grid causing long mobile scroll fatigue (`baseline-footer-mobile-390.png`). | Built single-DOM `FooterColumnsNav` with accessible collapsible mobile accordions (`Explore` open by default; `Company`, `Services`, `Help`, `Legal` expandable via `aria-expanded`). |
| 5 | **Medium** | Help Center, Blog, Calculators, SEO Titles | Help categories lacked visual icons (`baseline-help-1440.png`); blog spotlight always displayed `"Featured Insight"` even when `isFeatured` was false; `/resources/emi-calculator` had a print-only duplicate `<h1>`; multiple pages appended duplicate `| property25 | property25` document titles. | Added contextual Lucide category icons, made spotlight badge honest (`Featured Insight` vs `Latest Insight`), converted print header to `<p>`, and deduplicated `| property25` across all public metadata generators. |
