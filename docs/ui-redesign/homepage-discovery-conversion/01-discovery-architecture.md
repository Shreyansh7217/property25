# 01 — Homepage Discovery & Conversion Architecture (Phase 09)

## 1. Audited Production Homepage Section Order (`src/app/(public)/page.tsx`)
Every section preserves existing backend loaders, CMS hooks, and Phase 06–08 components while alternating White and Ivory Creme surfaces for intentional architectural rhythm:

| Order | Section | Component | Surface | Data Source |
|---|---|---|---|---|
| 01 | Production Public Header | `SiteHeader` | White (`#FFFFFF`) | Published CMS header / `PUBLIC_NAV_ITEMS` + live city list |
| 02 | Signature Homepage Hero & Search | `HeroSection` | Ivory Creme + White omnibox | Published CMS `HERO` + live cities + Pan-India coverage |
| 03 | Published CMS Dynamic Blocks | `CmsSections` | Per CMS config | Published CMS `home` page sections (if configured) |
| 04 | Featured Properties Explorer | `CuratedPropertiesExplorer` | White | `getFeaturedProperties(7)` + `getNewlyListedProperties(6)` + `getUserSavedPropertyIds(actor)` |
| 05 | Featured Residence Spotlight | `FeaturedPropertySpotlight` | Ivory Creme | `#1` live published featured property with photography |
| 06 | Property Category Discovery | `ExploreByCategorySection` (`PropertyCategoryCard`) | White | Published CMS `CATEGORY_SHOWCASE` -> `getActiveCategories()` -> `EXPLORE_PROPERTY_CATEGORIES` |
| 07 | City Discovery Across India | `PopularLocalitiesSection` / `CityDiscoverySection` (`CityDiscoveryCard`) | Ivory Creme | `searchCities({ popularOnly: true, limit: 12 })` + `getActiveCityListingCounts()` + `getPanIndiaLocationCoverage()` |
| 08 | Active Locality Discovery | `NeighborhoodDiscoverySection` / `LocalityDiscoverySection` (`LocalityDiscoveryCard`) | White | `getPopularLocalities(undefined, 8)` (rendered only when active localities exist) |
| 09 | New Residential Projects | `NewResidentialProjectsSection` | White | `getFeaturedResidentialProjects(6)` (rendered only when active published projects exist) |
| 10 | Property Planning Calculators | `PropertyServicesSection` (`PropertyToolCard`) | Ivory Creme | 4 verified live tools under `/resources/*` |
| 11 | Property Owner Conversion | `SellerCTA` / `OwnerConversionSection` | White + Ivory split card | `/post-property` + `/register?accountType=OWNER` |
| 12 | Broker Acquisition & ₹25 Offer | `BrokerPromotionalSection` | White + Burgundy/Ivory split | `getEarlyAccessCampaignConfig()` + `/broker/onboarding` + `LAUNCH_WAITLIST_OPEN_EVENT` |
| 13 | Frequently Asked Questions | `HomepageFaqSection` (`FAQAccordion`) | Ivory Creme | `getPublicFaqs({ featuredOnly: true })` (rendered only when FAQs exist) |
| 14 | Production Public Footer | `SiteFooter` | Deep Slate (`#1E2936`) + Burgundy rule | Published CMS footer / `FOOTER_COLUMNS` + canonical city links |

## 2. Category, City & Locality Route Mappings
- **Categories:** `/properties?category=<slug>` (appends `&city=<selectedCity>` when city context is active) and `/categories`.
- **Cities:** `/cities/<slug>` for cities, `/properties?region=<slug>` for regions, and `/cities` for the full Pan-India directory (`5,055` cities & towns across `28` States & `8` UTs).
- **Localities:** `/search?intent=buy&city=<city>&locality=<locality>` synchronized with `defaultCity` when matching localities exist.
- **Calculators:** `/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/area-converter`, `/resources/rental-yield-calculator`, and `/resources`.
- **Conversion Workflows:** `/post-property`, `/register?accountType=OWNER`, `/broker/onboarding`, `/for-brokers`, and programmatic `LAUNCH_WAITLIST_OPEN_EVENT` -> `LaunchWaitlistGate`.
