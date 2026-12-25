# 01 — Existing Property Information Audit

**Phase:** Super Master Prompt 18/50 — Property Information Experience
**Scope:** Full technical & visual audit of `/property/[slug]`, `/property/demo/[slug]`, `src/modules/properties/detail-service.ts`, `src/modules/locality/service.ts`, `src/modules/projects/service.ts`, `src/app/api/maps/nearby/route.ts`, and `src/components/property/detail/*`.

---

## 1. Existing Data & Component Capabilities Audited

1. **Property Detail Route & Service (`src/app/(public)/property/[slug]/page.tsx`, `src/modules/properties/detail-service.ts`):**
   - Already serves `PropertyDetailDto` with dynamic taxonomy field schemas (`getPropertyFieldSchema`), media categorization, advertiser sanitization, breadcrumbs, `restrictPropertyDetail()` privacy gating, SEO JSON-LD, and Suspense-streamed Similar Properties.
   - Live MongoDB database contains `5` active residential listings (`DLF The Camellias`, `Godrej Woods`, `Prestige Lakeside Habitat`, `Lodha World Towers`, `Sobha Dream Acres`), `4` locality records, `0` linked projects, and `0` uploaded property amenities/floor plans/videos/tours. Demo routes (`/property/demo/[slug]`) exercise Apartment, Villa, Independent House, Commercial Office, and Plot templates with rich amenities & dynamic specifications.
2. **Existing Project, Developer, Map, POI & Calculator Infrastructure:**
   - Public routes `/projects/[slug]` and `/developers/[slug]` already exist and are powered by real `Project` and `Organization` schemas (`coverImageUrl`, `totalAreaAcres`, `launchDate`, `possessionDate`, `priceRangeMin`, `priceRangeMax`, `units.bhkConfig`, `organization.slug`, `organization.description`).
   - Interactive street map (`LeafletMapCanvas` + `PropertyDetailMap`) and `/api/maps/nearby` (`LocalityPoiModel` + provider-neutral `GooglePlacesNearbyProvider` / `UnconfiguredNearbyPlacesProvider`) already exist.
   - Deterministic financial calculation engine `calculateDetailedEmi()` (`src/lib/calculators/emi-and-loan-engine.ts`) and `/resources/*` calculators already exist.

---

## 2. Baseline Visual & UX Weaknesses Identified (`screenshots/baseline/`)

| Area | Concrete Baseline Defect Observed | Phase 18 Resolution |
|---|---|---|
| **Amenities (`original-demo-desktop-amenities.png`)** | Every single amenity used the identical generic `CheckCircle2` icon inside heavy individual bordered cards; no category organization; no modal/sheet viewer for large lists. | Built `PropertyAmenityIcon` (22 semantic Lucide 20px icon matchers + neutral fallback), airy hairline rows, real-category grouping, and Radix `AllAmenitiesDialog`. |
| **Detailed Specifications (`original-live-desktop-specs.png`)** | Single flat unorganized 13-row dump mixing property identity, dimensions, interior details, construction status, and RERA with zero semantic grouping. | Organized into `Property Details`, `Interior & Building Details`, `Construction & Ownership`, deduplicated `Dynamic Taxonomy Groups`, plus explicit `PropertyRegulatoryInformation`. |
| **Financials & Area Accuracy (`original-live-mobile-full.png`)** | No inline interactive EMI calculator; derived price-per-sq.ft. rates lacked explicit area basis labels (`Carpet basis`, `Built-up basis`); no acre conversion on plots. | Embedded inline `PropertyEMICalculator` (`calculateDetailedEmi()` + Radix `Slider` + exact numeric inputs), explicit basis labels, and exact imperial/SI conversions. |
| **Location Header & Insights (`original-demo-desktop-amenities.png`, `original-live-desktop-location.png`)** | `Location & Connectivity` heading wrapped onto 2 cramped lines beside misaligned action chips; project stub had no `/projects/[slug]` link or developer card; `/api/maps/nearby` and truthful locality snapshots were not integrated. | Redesigned header layout, extracted dedicated `PropertyProjectOverview` + `PropertyDeveloperInformation`, connected lazy `/api/maps/nearby` with map marker sync, added mobile map scroll-protection, and streamed truthful `LocalityInformationSection`. |
| **Section Nav Scroll-Spy (`original-live-desktop-specs.png`)** | Sticky nav remained stuck on `Price & Area` while scrolled squarely onto `Detailed Specifications`. | Replaced narrow IntersectionObserver band with accurate `280px` top-offset scroll-spy + near-bottom activation + horizontal mobile active-tab reveal. |
| **Overview Highlights & Provenance (`original-live-mobile-full.png`)** | Label `"STATUS / POSSESSION"` truncated to `"STATUS / POSSES..."` on 390px mobile; listing metadata sat inside Overview instead of secondary provenance footer. | Refined highlight cards with clean 20px icon tiles and non-truncating labels; extracted dedicated secondary `PropertyListingMetadata`. |
