import type { Metadata } from "next";
import {
  createPublicCachedLoader,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { HeroSection } from "@/components/home/hero-section";
import { CuratedPropertiesExplorer } from "@/components/home/curated-properties-explorer";
import { FeaturedPropertySpotlight } from "@/components/home/featured-property-spotlight";
import { HomepageFaqSection } from "@/components/home/faq-accordion";
import {
  ExploreByCategorySection,
  NewResidentialProjectsSection,
  PopularLocalitiesSection,
  PropertyServicesSection,
} from "@/components/property/discovery-sections";
import { SellerCTA } from "@/components/property/seller-cta";
import { CmsSections } from "@/components/cms/cms-sections";
import {
  buildPublicActivePropertyWhere,
  getFeaturedProperties,
  getNewlyListedProperties,
} from "@/modules/properties/service";
import { getPopularLocalities, searchCities } from "@/modules/locations/service";
import { getFeaturedResidentialProjects } from "@/modules/projects/service";
import { getActiveCategories } from "@/modules/taxonomy/service";
import {
  getCachedPublishedCmsPage,
  resolveHomepageShowcases,
} from "@/modules/cms/service";
import {
  getPublicFaqs,
  listPublicEditorialArticles,
} from "@/modules/website/service";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";
import { buildOrganizationAndWebSiteJsonLd } from "@/modules/seo/structured-data";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { INDIAN_METRO_MARKETS } from "@/lib/constants/marketplace";
import { BRAND_NAME } from "@/lib/constants/brand";
import type { DiscoveryDatasetResult, PropertySummary } from "@/types";

export const dynamic = "force-dynamic";

const getActiveCityListingCounts = createPublicCachedLoader(
  async (): Promise<Record<string, number>> => {
    if (!isDatabaseConfigured()) return {};
    try {
      const rows = await prisma.property.findMany({
        where: buildPublicActivePropertyWhere(),
        select: {
          location: {
            select: {
              city: true,
            },
          },
        },
      });
      const counts: Record<string, number> = {};
      for (const row of rows) {
        const city = row.location?.city?.trim().toLowerCase();
        if (city) {
          counts[city] = (counts[city] ?? 0) + 1;
        }
      }
      return counts;
    } catch {
      return {};
    }
  },
  ["homepage-active-city-listing-counts"],
  { revalidateSeconds: 60, tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES] }
);

const getPanIndiaLocationCoverage = createPublicCachedLoader(
  async (): Promise<{ totalCities: number; totalStates: number }> => {
    if (!isDatabaseConfigured()) return { totalCities: 0, totalStates: 0 };
    try {
      const [totalCities, totalStates] = await Promise.all([
        prisma.city.count({ where: { isActive: true } }),
        prisma.state.count({ where: { isActive: true } }),
      ]);
      return { totalCities, totalStates };
    } catch {
      return { totalCities: 0, totalStates: 0 };
    }
  },
  ["homepage-pan-india-location-coverage"],
  { revalidateSeconds: 300, tags: [PUBLIC_CACHE_TAGS.LOCATIONS] }
);

function sanitizeTitleCandidate(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim();
  if (!cleaned || /bhumisetu/i.test(cleaned)) return null;
  return cleaned;
}

export async function generateMetadata(): Promise<Metadata> {
  const [home, globalSeo] = await Promise.all([
    getCachedPublishedCmsPage("home"),
    getPublishedSeoGlobalConfig(),
  ]);
  const safeSiteName =
    sanitizeTitleCandidate(globalSeo.siteName) ?? BRAND_NAME;
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  const resolvedTitle =
    sanitizeTitleCandidate(home?.seoTitle) ??
    sanitizeTitleCandidate(home?.title) ??
    `${safeSiteName} | Indian Real Estate Marketplace — Buy, Rent, Commercial & Plots`;

  const resolvedDescription =
    sanitizeTitleCandidate(home?.seoDescription) ??
    sanitizeTitleCandidate(home?.summary) ??
    sanitizeTitleCandidate(globalSeo.defaultMetaDescription) ??
    "Discover verified residential, commercial, plotted, and new project properties across India on property25.";

  const canonical = home?.canonicalUrl?.trim() || baseUrl;
  const noindex =
    Boolean(home?.noIndex) || isStagingNoindexEnvironment(globalSeo);

  return {
    title: resolvedTitle.toLowerCase().includes(safeSiteName.toLowerCase())
      ? { absolute: resolvedTitle }
      : resolvedTitle,
    description: resolvedDescription,
    alternates: { canonical },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: resolvedTitle,
      description: resolvedDescription,
      url: canonical,
      siteName: safeSiteName,
      locale: "en_IN",
      type: "website",
      images: [globalSeo.defaultOgImageUrl],
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  const rawCity = resolvedSearchParams.city;
  const requestedCity = Array.isArray(rawCity) ? rawCity[0] : rawCity;

  const [
    featuredProperties,
    newlyListedProperties,
    popularLocalities,
    featuredProjects,
    publishedHome,
    activeCategories,
    popularCities,
    globalSeo,
    _editorialFeed,
    faqFeed,
    cityListingCounts,
    locationCoverage,
  ] = await Promise.all([
    getFeaturedProperties(7),
    getNewlyListedProperties(6),
    getPopularLocalities(undefined, 8),
    getFeaturedResidentialProjects(6),
    getCachedPublishedCmsPage("home"),
    getActiveCategories(),
    searchCities("", { popularOnly: true, includeRegions: true, limit: 12 }),
    getPublishedSeoGlobalConfig(),
    listPublicEditorialArticles({ pageSize: 4 }),
    getPublicFaqs({ featuredOnly: true }),
    getActiveCityListingCounts(),
    getPanIndiaLocationCoverage(),
  ]);

  const showcases = await resolveHomepageShowcases(publishedHome);
  const homeJsonLd = buildOrganizationAndWebSiteJsonLd(
    globalSeo,
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  );
  const launchMode = isPublicLaunchMode();

  const availableCityNames =
    popularCities.items.length > 0
      ? popularCities.items.map((c) => c.name)
      : [...INDIAN_METRO_MARKETS];

  const defaultCity =
    availableCityNames.find(
      (market) => market.toLowerCase() === requestedCity?.trim().toLowerCase()
    ) ?? "ALL_INDIA";

  const heroSection = publishedHome?.sections.find(
    (section) => section.type === "HERO" && section.isEnabled
  );
  const heroCopy = heroSection?.type === "HERO" ? heroSection.payload : null;

  // Merge featured + newest uniquely so the homepage showcases the richest genuine published
  // inventory without repeating identical listings across two separate grids.
  const combinedUniqueProperties: PropertySummary[] = [];
  const seenIds = new Set<string>();
  for (const prop of [...featuredProperties.items, ...newlyListedProperties.items]) {
    if (!seenIds.has(prop.id)) {
      seenIds.add(prop.id);
      combinedUniqueProperties.push(prop);
    }
  }

  // Genuine Editorial Property Spotlight: pick #1 featured property with imagery (never fabricated).
  const spotlightProperty =
    featuredProperties.items.find((p) => p.media.length > 0) ??
    featuredProperties.items[0] ??
    null;

  const gridItems = spotlightProperty
    ? combinedUniqueProperties.filter((p) => p.id !== spotlightProperty.id).slice(0, 6)
    : combinedUniqueProperties.slice(0, 6);

  const _curatedPropertiesDataset: DiscoveryDatasetResult<PropertySummary> = {
    items: gridItems,
    totalCount: combinedUniqueProperties.length,
    dbStatus: featuredProperties.dbStatus,
    statusMessage: featuredProperties.statusMessage,
  };

  const homeFaqItems = faqFeed.items.slice(0, 6).map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
    categoryName: item.categoryName,
  }));

  const locationCoverageNote =
    locationCoverage.totalCities > 0 && locationCoverage.totalStates > 0
      ? `Search ${locationCoverage.totalCities.toLocaleString("en-IN")} Cities & Towns Across ${locationCoverage.totalStates} States & UTs`
      : null;

  return (
    <div className="flex flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />

      {/* 01. CINEMATIC ARCHITECTURAL HERO + FLOATING SEARCH / MOBILE SEARCH SHEET (CMS HERO Synced) */}
      <HeroSection
        heroCopy={heroCopy}
        initialDbStatus={featuredProperties.dbStatus}
        defaultCity={defaultCity}
        availableCities={availableCityNames}
        locationCoverageNote={locationCoverageNote}
      />

      {/* Dynamic Additional Published CMS Blocks (if configured by Super Admin) */}
      {publishedHome ? <CmsSections sections={publishedHome.sections} /> : null}

        {/* 02. INSTANT FILTERABLE FEATURED PROPERTIES (Live RERA Inventory Right Up Front) */}
      <CuratedPropertiesExplorer
        properties={combinedUniqueProperties}
        dbStatus={featuredProperties.dbStatus}
        statusMessage={featuredProperties.statusMessage}
      />

      {/* 03. EDITORIAL PROPERTY SPOTLIGHT (Genuine Published Featured Property Only) */}
      {spotlightProperty ? (
        <FeaturedPropertySpotlight
          property={spotlightProperty}
          eyebrow="Featured Residence Spotlight"
        />
      ) : null}

      {/* 04. CURATED PROPERTY CATEGORY MOSAIC (CMS CATEGORY_SHOWCASE Synced) */}
      <ExploreByCategorySection
        showcase={showcases.categoryShowcase}
        activeCategories={activeCategories.items}
        dbStatus={activeCategories.dbStatus}
        selectedCity={defaultCity}
      />

      {/* 05. SIGNATURE EXPLORE INDIA — CITIES BENTO MOSAIC (CMS LOCATION_SHOWCASE + Real Atlas Counts) */}
      <PopularLocalitiesSection
        dataset={popularLocalities}
        showcase={showcases.locationShowcase}
        popularCities={popularCities.items}
        cityListingCounts={cityListingCounts}
        panIndiaTotalCities={locationCoverage.totalCities}
      />

      {/* 06. NEW PROJECTS SHOWCASE (Rendered Only When Active Published Projects Exist) */}
      {featuredProjects.items.length > 0 ? (
        <NewResidentialProjectsSection dataset={featuredProjects} />
      ) : null}

      {/* 07. USEFUL PROPERTY CALCULATORS (2x2 Editorial Tools Strip) */}
      <PropertyServicesSection
        eyebrow="Useful Property Tools"
        title="Plan Every Decision With Real Calculators"
        description="Use our live EMI, affordability, Indian land area conversion, and rental yield calculators before finalizing your shortlist."
      />

      {/* 08. FREQUENTLY ASKED QUESTIONS (Shown when FAQs exist) */}
      {homeFaqItems.length > 0 ? <HomepageFaqSection items={homeFaqItems} /> : null}

      {/* 09. LIST YOUR PROPERTY CTA */}
      <SellerCTA publicLaunchMode={launchMode} />
    </div>
  );
}
