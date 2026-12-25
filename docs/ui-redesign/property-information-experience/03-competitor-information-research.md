# 03 — Competitor Property Information Research

**Phase:** Super Master Prompt 18/50

---

## 1. Inspected Marketplace Benchmarks & Patterns

Research synthesized across Indian marketplaces (`99acres.com`, `housing.com`, `magicbricks.com`, `squareyards.com`, `nobroker.in`, `proptiger.com`) and international marketplaces (`zillow.com`, `redfin.com`, `realtor.com`, `propertyfinder.ae`, `bayut.com`, `rightmove.co.uk`, `compass.com`, `airbnb.com`), supplemented by targeted web UX research (`search_web` summaries citing UI/UX breakdowns from `duck.design`, `uxmagic.ai`, and platform analyses). *(Note: Direct automated crawling of bot-protected competitor listing URLs is not executed; established public PDP information architecture patterns and web-researched UX references were analyzed without fabricating page observations.)*

| Pattern Area | Competitor Benchmark Strengths | Property25 Adaptation (Distinctive, Non-Imitative) |
|---|---|---|
| **Quick-Scan Overview** | Housing.com & Property Finder open with crisp icon-led essential facts immediately beneath price/title. | Warm Ivory Creme (`#F8F4EA`) overview strip with uniform 20px Slate Blue icon tiles and Deep Slate values — zero cramped label truncation down to `320px`. |
| **Structured Specifications** | 99acres & Compass organize dense property facts into hairline-divided semantic groups rather than chaotic single lists or heavy nested boxes. | Grouped two-column matrix (`Property Details`, `Interior & Building Details`, `Construction & Ownership`, deduplicated taxonomy groups) + separate RERA disclosure distinguishing advertiser-supplied vs platform-reviewed status. |
| **Amenities Presentation** | Airbnb & Bayut pair recognizable line icons with concise text labels and a modal (`View all N amenities`) grouped by category when lists grow long. | `PropertyAmenityIcon` (22 consistent Lucide icons + neutral fallback), airy hairline rows, real-category grouping when clusters ≥ 2, and accessible Radix `AllAmenitiesDialog`. |
| **Project & Developer Context** | Square Yards & 99acres give associated developments dedicated project identity blocks linking cleanly to project & developer directories. | Dedicated `PropertyProjectOverview` (4:3 photo only when real image exists, towers/units/acres/dates/BHKs, `/projects/[slug]` CTA) + `PropertyDeveloperInformation` (`/developers/[slug]` CTA, zero invented counts/ratings). |
| **Location, Map & Nearby POIs** | Zillow & Magicbricks combine street maps with categorized transit/school/hospital tabs and explicit distance readouts. | Privacy-safe `PropertyDetailMap` (mobile scroll-lock shield, synchronized `kind: "poi"` pins) + lazy `/api/maps/nearby` explorer explicitly labeling `Straight-line` distance and omitting fabricated landmarks when unconfigured. |
| **Inline Financial Planning** | Zillow, 99acres, and Housing.com embed interactive prefilled mortgage/EMI sliders with visual principal-vs-interest breakdown. | Inline `PropertyEMICalculator` powered by Property25's deterministic `calculateDetailedEmi()` engine, dual keyboard input + Radix `Slider` controls, Burgundy/Slate proportional split bar, and deep-link to full amortization. |
| **Sticky Section Navigation** | Housing.com & Property Finder provide horizontal anchor jumps strictly for available sections. | Dynamic `PropertySectionNavigation` with `280px` top-offset scroll-spy, near-bottom detection, reduced-motion support, and horizontal mobile active-tab scrolling. |
