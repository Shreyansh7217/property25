import type { Metadata } from "next";
import {
  createPublicCachedLoader,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { HeroSection } from "@/components/home/hero-section";
import { CuratedPropertiesExplorer } from "@/components/home/curated-properties-explorer";
import { FeaturedPropertySpotlight } from "@/components/home/featured-property-spotlight";
import { BrokerPromotionalSection } from "@/components/home/broker-promo-section";
import { BudgetSection } from "@/components/home/sections/budget-section";
import { ExploreByCategorySection } from "@/components/home/sections/category-section";
import { PopularLocalitiesSection } from "@/components/home/sections/city-section";
import { GuidesAndInsightsSection } from "@/components/home/sections/guides-section";
import { NeighborhoodDiscoverySection } from "@/components/home/sections/locality-section";
import { NewResidentialProjectsSection } from "@/components/home/sections/project-section";
import { RecentListingsSection } from "@/components/home/sections/recent-listings-section";
import { ReturnVisitSection } from "@/components/home/sections/return-visit-section";
import { PropertyServicesSection } from "@/components/home/sections/tools-section";
import { WhyChoosePlatformSection } from "@/components/home/sections/why-section";
import { HomepageFaqSection } from "@/components/home/faq-accordion";
import { SellerCTA } from "@/components/property/seller-cta";
import { CmsSections } from "@/components/cms/cms-sections";
import { getFeaturedProperties, getNewlyListedProperties } from "@/modules/properties/service";
import { getHomepageInventorySummary } from "@/modules/home/service";
import { getDevelopersDirectoryData } from "@/modules/discovery/service";
import { getPopularLocalities } from "@/modules/locations/service";
import { getCachedDirectoryCities } from "@/modules/locations/cached-directory";
import { getFeaturedResidentialProjects } from "@/modules/projects/service";
import { getActiveCategories } from "@/modules/taxonomy/service";
import {
  getCachedPublishedCmsPage,
  resolveHomepageShowcases,
} from "@/modules/cms/service";
import { getPublicFaqs, listPublicEditorialArticles } from "@/modules/website/service";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";
import {
  buildOrganizationAndWebSiteJsonLd,
  serializeSafeJsonLd,
} from "@/modules/seo/structured-data";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { getUserSavedPropertyIds } from "@/modules/properties/saved-property-service";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { INDIAN_METRO_MARKETS } from "@/lib/constants/marketplace";
import { planHomepageInventory } from "@/lib/home/homepage-inventory";
import { BRAND_NAME } from "@/lib/constants/brand";

export const dynamic = "force-dynamic";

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
    actorAndSaved,
    featuredProperties,
    newlyListedProperties,
    popularLocalities,
    featuredProjects,
    publishedHome,
    activeCategories,
    popularCities,
    globalSeo,
    faqFeed,
    inventory,
    locationCoverage,
    earlyAccessCampaign,
    developers,
    articles,
  ] = await Promise.all([
    getCachedCurrentActor().then(async (actor) => ({
      actor,
      savedIds: await getUserSavedPropertyIds(actor),
    })),
    getFeaturedProperties(9),
    getNewlyListedProperties(16),
    getPopularLocalities(undefined, 8),
    getFeaturedResidentialProjects(6),
    getCachedPublishedCmsPage("home"),
    getActiveCategories({ includeTypes: true }),
    getCachedDirectoryCities({ popularOnly: true, limit: 30 }),
    getPublishedSeoGlobalConfig(),
    getPublicFaqs({ featuredOnly: true }),
    getHomepageInventorySummary(),
    getPanIndiaLocationCoverage(),
    getEarlyAccessCampaignConfig(),
    getDevelopersDirectoryData({}),
    listPublicEditorialArticles({ pageSize: 24 }),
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

  const plan = planHomepageInventory(featuredProperties.items, newlyListedProperties.items);
  const activeTypeSlugs = activeCategories.items.flatMap(
    (category) => category.propertyTypes?.map((type) => type.slug) ?? []
  );
  // Help articles answer account questions, so they stay in the Help Center.
  const guides = articles.items.filter((article) => article.contentType !== "HELP").slice(0, 5);
  const builders = developers.developers.map((item) => ({
    id: item.id,
    name: item.name,
    logoUrl: item.logoUrl ?? null,
    publishedProjectCount: item.publishedProjectCount,
    cities: item.cities,
    profileHref: item.profileHref ?? `/developers/${encodeURIComponent(item.slug)}`,
  }));
  const isSignedIn = Boolean(actorAndSaved.actor?.userId);

  const homeFaqItems = faqFeed.items.map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
    categoryName: item.categoryName,
  }));

  const locationCoverageNote =
    locationCoverage.totalCities > 0 && locationCoverage.totalStates > 0
      ? `Location directory: ${locationCoverage.totalCities.toLocaleString("en-IN")} cities and towns in ${locationCoverage.totalStates} states and UTs`
      : null;

  return (
    <div className="flex flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(homeJsonLd) }}
      />

      <HeroSection
        heroCopy={heroCopy}
        initialDbStatus={featuredProperties.dbStatus}
        defaultCity={defaultCity}
        availableCities={availableCityNames}
        locationCoverageNote={locationCoverageNote}
      />

      {/* Extra blocks published from the CMS */}
      {publishedHome ? <CmsSections sections={publishedHome.sections} /> : null}

      <div className="p25-rise flex flex-col">
        <ExploreByCategorySection
          showcase={showcases.categoryShowcase}
          activeTypeSlugs={activeTypeSlugs}
          typeCounts={inventory.byType}
          selectedCity={defaultCity}
        />
        <CuratedPropertiesExplorer
          title={plan.railIsFeatured ? "Featured Properties" : "On the market now"}
          properties={plan.rail}
          dbStatus={featuredProperties.dbStatus}
          statusMessage={featuredProperties.statusMessage}
          initialSavedIds={actorAndSaved.savedIds}
          isAuthenticated={isSignedIn}
          defaultCity={defaultCity}
        />
        <RecentListingsSection properties={plan.recent} />
        <ReturnVisitSection
          savedHref={actorAndSaved.savedIds.length > 0 ? "/dashboard/buyer/saved-properties" : null}
        />
        {featuredProjects.items.length > 0 ? (
          <NewResidentialProjectsSection dataset={featuredProjects} developers={builders} />
        ) : null}
        <BudgetSection selectedCity={defaultCity} />
        <PopularLocalitiesSection
          dataset={popularLocalities}
          showcase={showcases.locationShowcase}
          popularCities={popularCities.items}
          cityListingCounts={inventory.byCity}
          panIndiaTotalCities={locationCoverage.totalCities}
        />
        <NeighborhoodDiscoverySection
          localities={popularLocalities.items}
          inventory={inventory.localities}
          selectedCity={defaultCity}
        />
        <FeaturedPropertySpotlight property={plan.spotlight} />
        <PropertyServicesSection />
        <WhyChoosePlatformSection />
        <SellerCTA publicLaunchMode={launchMode} />
        <BrokerPromotionalSection
          offerEnabled={earlyAccessCampaign.enabled}
          offerPrice={earlyAccessCampaign.offerPrice}
          offerCtaText={earlyAccessCampaign.ctaText}
          publicLaunchMode={launchMode}
        />
        <GuidesAndInsightsSection articles={guides} />
        <HomepageFaqSection items={homeFaqItems} />
      </div>
    </div>
  );
}
