# 09 — Global Footer Architecture

**Files Created / Modified:**
- Created: `src/components/layout/footer-columns-nav.tsx`
- Modified: `src/components/layout/site-footer.tsx`

## 1. Desktop & Tablet Architecture (`>= 768px`)

- **Surface & Contrast:** Deep Slate (`#1E2936`, `p25-inverse bg-inverse`) anchored by a crisp `2px` Burgundy Prime (`#6B0F29`) top rule. Verified WCAG AA+ contrast (`14.73:1` for primary white text; `10.38:1` for soft gray links).
- **12-Column Asymmetric Grid (`max-w-[1280px]`):**
  - **Left 4 Columns (Brand Identity & Trust):** White Property25 wordmark & tagline, factual platform positioning summary, optional verified contact email/phone (rendered strictly when configured — zero fake details), and RERA/canonical location disclosure badge.
  - **Right 8 Columns (5 Structured Navigation Columns):**
    1. **Explore (8 links):** Explore Cities, Browse Property Categories, Buy Residential Properties, Rent Homes & Flats, New Residential Projects, Commercial Properties, PG & Co-living, Plots & Land.
    2. **Company (6 links):** About property25, How It Works, Contact Us, Careers, Real Estate Blog, Real Estate Guides.
    3. **Services (6 links):** Post Your Property, Resources & Calculators Hub, Home Loan EMI Calculator, Affordability Calculator, Land Area Converter, Rental Yield Calculator.
    4. **Help (8 links):** Help Center & Knowledge Base, Frequently Asked Questions, Customer Support Desk, Report a Listing, For Buyers & Tenants, For Property Owners, For Brokers & Agencies, For Builders.
    5. **Legal (6 links):** Privacy Policy, Terms & Conditions, Cookie Policy, Disclaimer, Listing & Moderation Policy, Grievance Redressal.
- **Crawlable City Discovery Strip:** Concise single-row bar (`Delhi`, `Gurugram`, `Noida`, `Mumbai`, `Bengaluru`, `Hyderabad`, `Pune` + `View All Cities ->`) linking strictly to supported city routes without keyword spam.
- **Bottom Legal & Copyright Bar:** Dynamic copyright (`© 2026 property25. All rights reserved.`), asset-class subtitle, and quick legal links (`Privacy Policy`, `Terms of Use`, `Disclaimer`, `Contact Us`).

## 2. Mobile Accordion Architecture (`< 768px`)

- Built `FooterColumnsNav` (`"use client"`) using a **single semantic DOM link tree** (zero duplicated `<a>` tags for SEO crawlers, screen readers, or unit tests).
- On mobile (`< 768px`), the 5 columns render as `44px`-tall (`min-h-11`) accessible disclosure triggers (`aria-expanded`, `aria-controls`, rotating warm-ivory `ChevronDown`):
  - `Explore` starts expanded by default so key property discovery links are immediately accessible.
  - `Company`, `Services`, `Help`, and `Legal` start cleanly collapsed, reducing mobile footer height to `1231px` collapsed (expanding smoothly to `1707px` when opened).
- On desktop (`>= 768px`), `window.matchMedia("(min-width: 768px)")` removes redundant disclosure semantics (`tabIndex={-1}`, `aria-expanded={undefined}`) while `md:block` forces all 5 columns permanently visible.

## 3. Link Integrity & Anti-Fabrication Verification

- **47 / 47** global footer links verified HTTP 200 in production build (`brokenFooterLinks: []`).
- **0** unverified social media links (`facebook.com`, `instagram.com`, `linkedin.com`, `twitter.com` intentionally omitted until official handles are approved — tracked in `22-content-approval-requirements.md`).
- **0** leaked `/api/health` or locked dashboard links when `publicLaunchMode={true}`.
- Evidence: `screenshots/desktop/global-footer.png`, `screenshots/mobile/footer-collapsed-390.png`, `screenshots/mobile/footer-expanded-390.png`, `screenshots/interaction-states/mobile-footer-accordion-open.png`.
