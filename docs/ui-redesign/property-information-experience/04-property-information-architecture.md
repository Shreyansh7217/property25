# 04 — Master Property Information Architecture

**Phase:** Super Master Prompt 18/50

---

## 1. Cohesive Workspace Composition

- **Container:** `max-w-[1360px]` (`px-4 sm:px-6 lg:px-8`), 12-column desktop workspace (`8 cols` ~67% main information flow, `4 cols` ~33% sticky enquiry & advertiser rail, `gap-8 lg:gap-9 xl:gap-10`).
- **Surface Discipline:** Clean white functional reading surfaces separated by restrained `1px` Soft Gray (`#D5D9DD`) hairline dividers; Warm Ivory Creme (`#F8F4EA`) reserved selectively for the Key Highlights strip, EMI result summary, Regulatory disclosure, Locality context, and full-width Similar Properties band; Burgundy Prime (`#6B0F29`) reserved for primary CTAs, active nav underline, EMI headline figure, and active slider/category accents.
- **Deduplication Principles:**
  - **Essential Overview (`PropertyHighlightsGrid`):** 4–8 rapid-scan facts (configuration, primary area, floor, furnishing, facing, parking, possession, age).
  - **About This Property (`PropertyOverviewSection`):** Pure editorial narrative (`max-w-[68ch]`, `1.76` line-height) with non-jumping `Read more` / `Show less` expansion — metadata stripped out to secondary footer.
  - **Price, Area & Financials (`PropertyPriceAreaBreakdown`):** Exact INR terms, area basis conversions, inline EMI calculator (sale only), and contextual Property25 tools.
  - **Detailed Specifications (`PropertySpecificationsSection`):** Complete grouped property facts + deduplicated dynamic taxonomy sections + explicit RERA regulatory disclosure.
  - **Amenities (`PropertyAmenitiesSection`), Floor Plans (`PropertyFloorPlansSection`), Project & Developer (`PropertyProjectOverview`), Location & Locality (`PropertyLocationSection`), Additional Listing Information (`PropertyListingMetadata`), FAQs & Compliance, Similar Properties (Suspense-streamed).**
- **Empty Section Omission:** Any optional section without data (Amenities, Floor Plans, Project, Developer, RERA, Brochures, FAQs) is completely omitted from BOTH the DOM and `PropertySectionNavigation`.

---

## 2. Mobile-First Reading Sequence (`320px–767px`)

1. Back + Breadcrumb bar → Property Gallery (Prompt 17).
2. Price, Identity, Quick Save/Share & Tool Shortcuts (Prompt 16).
3. Essential Overview (`PropertyHighlightsGrid`, 2-col crisp icon tiles).
4. Sticky Horizontal Section Navigation (`PropertySectionNavigation`, auto-reveals active anchor).
5. About This Property → Price, Area Basis & Inline EMI Calculator → Grouped Specifications (single-column hairline rows, zero horizontal scroll) → Amenities & `AllAmenitiesDialog` bottom sheet → Floor Plans → Project & Developer → Location Map (touch scroll-protected) + Nearby Facilities + Locality Insights → Additional Listing Information → Advertiser Card → Similar Properties → Footer, with persistent sticky bottom enquiry bar (`pb-28 lg:pb-0`).
