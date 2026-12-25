# 08 — Visual Design Directions, Typography Research & Recommended Strategy

This document defines the typography evaluation (Section 24), approved palette governance (Section 4), three distinct visual concept explorations with rendered desktop & mobile previews (Sections 25–26), and the proposed Homepage Information Architecture (Section 14).

---

## 1. Typography Direction Research (6 Candidate Font Systems)

All 6 candidate typefaces were verified for **SIL Open Font License (OFL 1.1)** commercial usability, native **Indian Rupee symbol (`₹`, `U+20B9`)** coverage, **OpenType tabular numerals (`tabular-nums` / `tnum`)**, variable-font performance, and Next.js `next/font` compatibility:

| Font Family | Character & Optical Profile | INR `₹` (`U+20B9`) & `tnum` | Price & Table Legibility | Heading Authority | Mobile Rendering (`12–14px`) | Existing Repo Compatibility | Verdict |
|---|---|---|---|---|---|---|---|
| **Inter** | Neo-grotesque UI standard; tall x-height, open apertures | Native `₹` + `tnum` | **Excellent** (best-in-class for dense INR tables & specs) | Clean, slightly neutral at display sizes | **Excellent** | **Already bundled locally** (`src/app/fonts/Inter-Variable.ttf`) | **KEEP as Primary UI & Body Font (`--font-sans`)** |
| **Manrope** | Geometric-humanist modern sans; crisp semi-condensed figures | Native `₹` + `tnum` | Very Good | **Very Strong** (architectural, distinctive `property25` wordmark match) | Good (best at `>=14px` headings) | **Already bundled locally** (`src/app/fonts/Manrope-Variable.ttf`) | **STRONG PRIMARY DISPLAY CANDIDATE** (zero extra bundle weight!) |
| **Plus Jakarta Sans** | Warm geometric commercial sans; approachable & crisp | Native `₹` + `tnum` | Very Good | **Excellent** (premium international marketplace tone; feels warmer than Manrope) | Very Good | Easy swap via `next/font/google` or local `.woff2` | **TOP ALTERNATIVE DISPLAY CANDIDATE** (evaluate A/B vs. Manrope in Prompt 02) |
| **DM Sans** | Low-contrast geometric sans | Native `₹` + `tnum` | Good (slightly lighter optical weight at bold) | Clean, softer | Good | Easy swap | Secondary option — less authoritative for commercial headings than Manrope / Plus Jakarta Sans |
| **Geist** | Technical precision neo-grotesque (Vercel) | Native `₹` + `tnum` | Excellent | Feels distinctly developer/SaaS rather than Indian real estate | Excellent | Easy swap | **Reject for Public Marketplace** (too tech-SaaS); acceptable only if ever needed for code/IDs |
| **Urbanist** | Narrower geometric display sans | Native `₹` + `tnum` | Fair (tight counters at small sizes) | Stylish, slightly trendy | Fair | Easy swap | **Reject** (lower readability on dense Indian property spec cards and low-DPI Android screens) |

**Typography Recommendation:** Retain **`Inter` (`--font-sans`)** for all body copy, navigation, forms, filters, specs, and INR prices (`font-variant-numeric: tabular-nums`), paired with **`Manrope` (`--font-display`)** (or **`Plus Jakarta Sans`** pending final optical check in Prompt 02) for H1–H3 headings and the canonical `property25` wordmark. Avoid editorial serif typography across functional marketplace surfaces.

---

## 2. Approved 5-Color Brand Palette Governance (Zero Deviations)

| Color Token | Hex | Brand Role (~Proportion) | Strict Usage Rules | Verified Contrast Checks |
|---|---|---|---|---|
| **Burgundy Prime** | `#6B0F29` | Primary CTAs, active intent tabs, selected states, key accents (~40% brand weight) | **NEVER use for body text, card titles, spec rows, or full-page washes.** Reserve for conversion actions (`Search`, `Post Property`, `View Details`, active tab indicator). | White `#FFFFFF` on `#6B0F29` = **10.7:1 (WCAG AAA)** |
| **Slate Blue** | `#2F4A64` | Secondary actions, supporting icons, map toggle, informational tags, conversion banners (~25% role) | Ideal for `Contact` outline buttons, `Explore on Map` CTA, eyebrow labels, property-type tags, and Seller/Broker callout surfaces. | White `#FFFFFF` on `#2F4A64` = **9.3:1 (WCAG AAA)** |
| **Soft Gray** | `#D5D9DD` | Hairline borders, dividers, subtle input strokes, neutral separators (~15% role) | Structural rhythm across cards, headers, tables, and filters; pair with `#F4F5F7` derived subtle neutral fills. | Structural border contrast |
| **Ivory Creme** | `#F8F4EA` | Warm editorial backgrounds, alternating discovery bands, supporting callouts (~15% role) | Alternate strictly with crisp White (`#FFFFFF`) — **never stack more than 1–2 consecutive Ivory Creme sections**. | Deep Slate `#1E2936` on `#F8F4EA` = **13.5:1 (WCAG AAA)** |
| **Deep Slate** | `#1E2936` | Primary typography, H1–H4 headings, INR prices, dark footer & authority surfaces (~5% surface / primary ink) | **Mandatory fix:** Remap all reading ink, headings, prices, and specs from Burgundy back to Deep Slate `#1E2936` (with `#516070` derived slate muted text = **6.3:1** on `#FFFFFF`). | `#1E2936` on `#FFFFFF` = **14.8:1 (WCAG AAA)** |

- **Semantic States (Functional Only):** Success/Verified `#18794E`, Warning `#935500`, Destructive/Error `#B42318`.
- **Forbidden Colors Purged:** Legacy Champagne Gold (`#D4AF37`, `#E6CC80`), Pitch Noir (`#110D10`), and Velvet Merlot (`#6B1D2F`).

---

## 3. Three Distinct Visual Concept Explorations (Isolated Static Previews)

All three concepts were built as standalone responsive HTML/CSS previews using the exact approved Property25 palette, official `property25-mark.png`, and existing safe local imagery (explicitly labeled as **Illustrative Placeholder Data**), and rendered via Playwright at `1440×900` desktop and `390×844` mobile with zero horizontal overflow and zero broken images.

### Direction A — Modern Indian Marketplace
- **Preview File:** `docs/ui-redesign/research/concepts/direction-a-indian-marketplace.html`
- **Rendered Captures:** `screenshots/concepts/direction-a-indian-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`
- **Inspiration:** Magicbricks, Housing.com, 99acres, NoBroker.
- **Architectural Signature:** Two-tier header (`36px` Slate Blue utility strip + `64px` white nav bar with transparent `FROM ₹25` badge on `Post Property`), compact `250px` warm-ivory utility hero (no dark photo backdrop), structured inline search row + quick filter chips, **both the 4-tile asset-class grid AND Featured Listings immediately above the fold**, 2×2 spec box cards, and 4-tab mobile bottom navigation.
- **Strengths:** Highest immediate Indian utility familiarity and fastest time-to-inventory on desktop.
- **Trade-offs:** Slightly more transactional/utilitarian; lower visual memorability and less international polish than Direction B.

### Direction B — International Commercial Marketplace *(Recommended Primary Anchor)*
- **Preview File:** `docs/ui-redesign/research/concepts/direction-b-international-marketplace.html`
- **Rendered Captures:** `screenshots/concepts/direction-b-international-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`
- **Inspiration:** Property Finder, Bayut, Zillow, Square Yards, Compass.
- **Architectural Signature:** Crisp single-row `72px` white header (`Logo | All India v | Buy · Rent · Commercial · New Projects · Tools | ♡ · Sign In · + Post Property`), controlled **`440px` daylight architectural hero** with Property Finder-style two-layer progressive search (detached Burgundy/white intent pill bar + elevated white omnibox card with 4 popover triggers + Slate Blue `Explore on Map` CTA), **Featured Properties peeking cleanly above the fold at `1440×900`**, zero-collision 1-line aligned spec cards in Deep Slate typography, alternating **White → Ivory Creme** surface rhythm with 6 photographed Indian metro cards, and a **Slate Blue `#2F4A64`** Seller/Broker split conversion band. On `390×844` mobile: unclipped `property25` header, clean tap-to-search hero, and Listing #1 peeking right into viewport 1.
- **Strengths:** Achieves unmistakable commercial maturity, instant credibility with ordinary buyers AND commercial/premium customers, scales cleanly from 5 listings to 500,000+, and resolves every Severity-1 defect in the baseline audit.
- **Trade-offs:** Slightly less instant above-the-fold category density than Direction A (mitigated cleanly by keeping the hero capped at `420–440px` and integrating Direction A's structured 2×3 spec table on SRP list view).

### Direction C — Next-Generation Brand-Led Marketplace
- **Preview File:** `docs/ui-redesign/research/concepts/direction-c-nextgen-marketplace.html`
- **Rendered Captures:** `screenshots/concepts/direction-c-nextgen-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`
- **Inspiration:** Airbnb, The Modern House, Ghar.tv, 1acre.in, modern React product systems (21st.dev / Motion Primitives).
- **Architectural Signature:** Embedded 3-segment omnibox pill inside a `78px` translucent header, crisp monochrome SVG category icon rail (`Apartments · Villas · Plots · Offices · Retail · PG · New Projects`) with `Filters` + `Map View` right-aligned, zero traditional photo hero in favor of a warm Ivory Creme asymmetric editorial opening + 4-column borderless image-first gallery cards.
- **Strengths:** Highest visual distinctiveness and contemporary product craft; excellent image-first browsing.
- **Trade-offs:** Less familiar to first-time Indian real estate buyers expecting explicit `Buy / Rent / Commercial / Plots` tabs before typing; minimal 3-line captions hide key Indian specifications (carpet area vs. built-up, floor, possession, lister) that reduce buyer click uncertainty.

---

## 4. Comparative Evaluation Matrix (10 Criteria, Scored 1–10)

| Evaluation Criterion | Direction A (Indian Utility) | Direction B (International Commercial) | Direction C (Next-Gen Brand-Led) |
|---|---|---|---|
| Commercial Credibility | 8.0 | **9.5** | 8.5 |
| Indian Customer Familiarity | **9.5** | 8.8 | 7.2 |
| Search Usability (6 Intents) | 9.0 | **9.4** | 7.8 |
| Inventory Scalability (5 → 500k+) | 8.5 | **9.4** | 8.0 |
| Brand Differentiation (vs. 99acres/MB) | 7.2 | **9.0** | **9.3** |
| Mobile Usability (`360–430px`) | 8.6 | **9.2** | 8.7 |
| Conversion Potential (Leads & Listings) | 8.8 | **9.3** | 7.8 |
| Implementation Complexity (10 = cleanest) | 8.5 | **8.8** | 7.5 |
| Accessibility (Contrast, Targets, Semantics) | 8.8 | **9.4** | 8.6 |
| Performance (LCP / CLS / Weight) | **9.2** | 8.8 | 8.9 |
| **Weighted / Total Score (/100)** | **86.1** | **91.6 (WINNER)** | **82.3** |

---

## 5. Final Recommended Visual Direction (Disciplined Hybrid)

**Adopt Direction B (International Commercial Marketplace) as the canonical Property25 visual architecture**, selectively incorporating ONLY two proven strengths from A and C:
- **From Direction B (Core Architecture — ~80%):** `72px` single-row header, `420–440px` daylight hero with two-layer progressive search, Deep Slate `#1E2936` primary typography + Burgundy Prime `#6B0F29` conversion accents + Slate Blue `#2F4A64` secondary/map/utility surfaces, strict White ↔ Ivory Creme section rhythm, zero-collision cards, 1+2 detail gallery, and clean split-view search.
- **From Direction A (Indian Practicality — ~15%):** Magicbricks-style structured 2×3 spec table on desktop SRP **List View**, explicit INR Lakh/Crore + `/sq.ft.` + prefilled EMI/Stamp Duty links, thumb-zone mobile SRP filter bar, and clear Owner (₹99) vs. Broker (₹25) conversion positioning.
- **From Direction C (Contemporary Polish — ~5%):** Crisp monochrome SVG icon category rail on discovery/SRP surfaces, restrained Motion Primitives tab/drawer/heart micro-interactions, and warm editorial card pacing on `/guides` & `/blog`.

---

## 6. Proposed Homepage Information Architecture (Grounded in Real Property25 Capabilities)

| # | Section | Surface | Purpose & Real Data Mapping |
|---|---|---|---|
| **01** | **Sticky Single-Row Header** (`72px` desktop / `60px` mobile) | `#FFFFFF` (`1px` `#D5D9DD`) | Official `property25` mark (never clipped!), City selector, 5 core links (`Buy, Rent, Commercial, New Projects, Tools`), Saved, Account, `Post Property` (or `Register Now` in waitlist mode) |
| **02** | **Controlled Daylight Architectural Hero** (`420–440px` desktop) | Daylight photo + directional `#1E2936` scrim | Concise headline + two-layer progressive search (6 real intents, omnibox autocomplete, 4 popover triggers, Slate Blue `Explore on Map` CTA). **Leaves Section 03 peeking above the fold at `1440×900`!** |
| **03** | **Curated Properties Explorer** | `#FFFFFF` | Deduplicated live properties (`getFeaturedProperties` + `getNewlyListedProperties`), honest copy (never claiming all are RERA unless filtered), dynamic city tabs only for cities with live inventory, balanced 3-col grid |
| **04** | **Explore by Property Category** | `#F8F4EA` (Ivory Creme) | Balanced 4-col visual asset grid (Residential Flats, Independent Homes/Villas, Commercial Spaces, Plots & Land) + compact link chips for PG/Co-living, Coworking, Industrial (`getActiveCategories`) |
| **05** | **Explore Major Indian Markets** | `#FFFFFF` | 6 photographed metro cards (ONLY cities with real verified photography in `public/images/cities/` — never grey pin boxes!) + clean Pan-India Atlas bar (`5,055 Cities & Towns across 36 States & UTs` → `/cities`) |
| **06** | **New Projects Showcase** *(Conditional)* | `#F8F4EA` | Rendered ONLY when `featuredProjects.items.length > 0` (already conditional in `page.tsx`; avoids empty bloat) |
| **07** | **Useful Real Estate Calculators** | `#F8F4EA` *(or `#FFFFFF` if Projects shown)* | Clean 4-card strip linking to Property25's live EMI, Affordability, Stamp Duty, and Indian Land Area Converter (`/resources/*`) |
| **08** | **Dual-Track Seller & Broker Acquisition Band** | `#2F4A64` (Slate Blue card on `#FFFFFF`) | Clear side-by-side entry for Brokers (₹25/listing pack) and Self Owners (₹99/listing) — adapts seamlessly to Early Access ₹25 campaign in waitlist mode |
| **09** | **Platform Clarity FAQs** | `#F8F4EA` | Compact 2-column accordion (`getPublicFaqs`) answering verification, privacy, and posting questions |
| **10** | **Structured Commercial Footer** | `#1E2936` (Deep Slate) | Official Property25 mark (using Ivory `#F8F4EA` & crisp white — ZERO legacy gold!), 5 structured link columns, RERA/privacy disclosure, legal links |
