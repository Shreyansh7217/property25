import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  ProjectMediaItemModel,
  UnitConfigurationModel,
} from "@/models/ProjectEngine";
import type { LocalityRecord, PropertyMediaRecord, PropertyRecord } from "@/lib/db/types";
import { buildPublicActivePropertyWhere, searchActiveProperties } from "@/modules/properties/service";
import { buildPublicActiveProjectWhere, searchActiveProjects } from "@/modules/projects/service";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { getActiveCategories, type PublicCategoryDto } from "@/modules/taxonomy/service";
import { getCachedPublishedCmsPage, resolveHomepageShowcases } from "@/modules/cms/service";
import {
  getPublishedSeoGlobalConfig,
  getPublishedSeoLocationMetadata,
} from "@/modules/seo/service";
import {
  getPublicFaqs,
  listPublicEditorialArticles,
  type PublicEditorialArticleSummary,
} from "@/modules/website/service";
import {
  SEED_INDIAN_CITIES,
  SEED_INDIAN_STATES,
  SEED_SEARCH_REGIONS,
} from "@/modules/locations/seed-data";
import {
  listStatesAndUts,
  searchPanIndiaCities,
  type PanIndiaCityDto,
  type PublicStateDto,
} from "@/modules/locations/pan-india-queries";
import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import { resolveCityImage } from "@/lib/constants/media-assets";
import type {
  DatabaseConnectionStatus,
  ProjectSummary,
  PropertySummary,
} from "@/types";
import type {
  DiscoveryCityItem,
  DiscoveryLocalityItem,
} from "@/components/discovery/city-discovery-ui";
import type { DiscoveryCategoryItem } from "@/components/discovery/category-and-browse-ui";
import type { DiscoveryDeveloperItem } from "@/components/discovery/project-and-developer-ui";
import type { PossessionStatusValue, SortOptionValue } from "@/validations/search";

function slugifySegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapRawPropertyToSummary(row: PropertyRecord): PropertySummary {
  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode ?? row.id.slice(0, 8).toUpperCase(),
    title: row.title,
    transactionType: row.transactionType,
    category: row.category,
    propertyType: row.propertyType,
    status: row.status,
    price: Number(row.price ?? 0),
    pricePerSqft: row.pricePerSqft !== null && row.pricePerSqft !== undefined ? Number(row.pricePerSqft) : null,
    maintenanceMonthly:
      row.maintenanceMonthly !== null && row.maintenanceMonthly !== undefined
        ? Number(row.maintenanceMonthly)
        : null,
    isPriceNegotiable: Boolean(row.isPriceNegotiable),
    bedrooms: row.bedrooms ?? null,
    bathrooms: row.bathrooms ?? null,
    carpetAreaSqft:
      row.carpetAreaSqft !== null && row.carpetAreaSqft !== undefined
        ? Number(row.carpetAreaSqft)
        : null,
    builtUpAreaSqft:
      row.builtUpAreaSqft !== null && row.builtUpAreaSqft !== undefined
        ? Number(row.builtUpAreaSqft)
        : null,
    superBuiltUpAreaSqft:
      row.superBuiltUpAreaSqft !== null && row.superBuiltUpAreaSqft !== undefined
        ? Number(row.superBuiltUpAreaSqft)
        : null,
    plotAreaSqft:
      row.plotAreaSqft !== null && row.plotAreaSqft !== undefined
        ? Number(row.plotAreaSqft)
        : null,
    furnishingStatus: row.furnishingStatus ?? null,
    floorNumber: row.floorNumber ?? null,
    totalFloors: row.totalFloors ?? null,
    facing: row.facing ?? null,
    propertyAgeYears: row.propertyAgeYears ?? null,
    coveredParkingCount: row.coveredParkingCount ?? 0,
    openParkingCount: row.openParkingCount ?? 0,
    possessionStatus: row.possessionStatus,
    reraRegistrationNo: row.reraRegistrationNo ?? null,
    isVerified: Boolean(row.isVerified),
    isFeatured: Boolean(row.isFeatured),
    isExclusive: Boolean(row.isExclusive),
    publishedAt: row.publishedAt ? new Date(row.publishedAt).toISOString() : null,
    listerName: row.organization?.name ?? row.owner?.fullName ?? "Verified Advertiser",
    listerType:
      row.organization?.type === "BUILDER_DEVELOPER"
        ? "BUILDER"
        : row.organization?.type === "BROKER_AGENCY"
          ? "BROKER"
          : "OWNER",
    location: {
      id: row.location?.id ?? "",
      slug: row.location?.slug ?? "",
      city: row.location?.city ?? "",
      state: row.location?.state ?? "",
      locality: row.location?.locality ?? "",
      subLocality: row.location?.subLocality ?? null,
      pincode: row.location?.pincode ?? null,
      latitude:
        row.location?.latitude !== null && row.location?.latitude !== undefined
          ? Number(row.location.latitude)
          : null,
      longitude:
        row.location?.longitude !== null && row.location?.longitude !== undefined
          ? Number(row.location.longitude)
          : null,
    },
    media: Array.isArray(row.media)
      ? row.media.map((m: PropertyMediaRecord) => ({
          id: m.id,
          url: m.url,
          altText: m.altText ?? row.title,
          caption: m.caption ?? null,
          isPrimary: Boolean(m.isPrimary),
        }))
      : [],
  };
}

async function loadInventoryCounts(): Promise<{
  cityPropertyCounts: Map<string, number>;
  localityPropertyCounts: Map<string, number>;
  cityProjectCounts: Map<string, number>;
  categoryPropertyCounts: Map<string, number>;
  typePropertyCounts: Map<string, number>;
}> {
  const cityPropertyCounts = new Map<string, number>();
  const localityPropertyCounts = new Map<string, number>();
  const cityProjectCounts = new Map<string, number>();
  const categoryPropertyCounts = new Map<string, number>();
  const typePropertyCounts = new Map<string, number>();

  if (!isDatabaseConfigured()) {
    return {
      cityPropertyCounts,
      localityPropertyCounts,
      cityProjectCounts,
      categoryPropertyCounts,
      typePropertyCounts,
    };
  }

  try {
    const [props, projects] = await Promise.all([
      prisma.property.findMany({
        where: buildPublicActivePropertyWhere(),
        select: {
          category: true,
          propertyType: true,
          location: {
            select: {
              city: true,
              locality: true,
            },
          },
        },
      }),
      prisma.project.findMany({
        where: buildPublicActiveProjectWhere(),
        select: {
          location: {
            select: {
              city: true,
            },
          },
        },
      }),
    ]);

    for (const p of props) {
      const cityKey = p.location?.city?.trim().toLowerCase();
      const locKey = p.location?.locality?.trim().toLowerCase();
      if (cityKey) {
        cityPropertyCounts.set(cityKey, (cityPropertyCounts.get(cityKey) ?? 0) + 1);
      }
      if (cityKey && locKey) {
        const pairKey = `${cityKey}::${locKey}`;
        localityPropertyCounts.set(pairKey, (localityPropertyCounts.get(pairKey) ?? 0) + 1);
      }
      if (p.category) {
        categoryPropertyCounts.set(
          p.category,
          (categoryPropertyCounts.get(p.category) ?? 0) + 1
        );
      }
      if (p.propertyType) {
        typePropertyCounts.set(
          p.propertyType,
          (typePropertyCounts.get(p.propertyType) ?? 0) + 1
        );
      }
    }

    for (const proj of projects) {
      const cityKey = proj.location?.city?.trim().toLowerCase();
      if (cityKey) {
        cityProjectCounts.set(cityKey, (cityProjectCounts.get(cityKey) ?? 0) + 1);
      }
    }
  } catch {
    // Gracefully return empty maps when DB is temporarily unreachable
  }

  return {
    cityPropertyCounts,
    localityPropertyCounts,
    cityProjectCounts,
    categoryPropertyCounts,
    typePropertyCounts,
  };
}

function sumCityAliasCounts(
  countMap: Map<string, number>,
  cityName: string,
  aliases: readonly string[] = []
): number {
  const variants = getVerifiedCityAliasVariants(cityName, aliases);
  const seen = new Set<string>();
  let total = 0;
  for (const variant of variants) {
    const key = variant.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    total += countMap.get(key) ?? 0;
  }
  return total;
}

/**
 * 1. Explore Cities Page Data (`/cities`)
 */
export interface ExploreCitiesData {
  dbStatus: DatabaseConnectionStatus;
  featuredCities: DiscoveryCityItem[];
  allCities: DiscoveryCityItem[];
  searchRegions: DiscoveryCityItem[];
  statesDirectory: PublicStateDto[];
  initialStateId: string | null;
  initialStateCities: PanIndiaCityDto[];
  initialStateTotalCities: number;
  recentListings: PropertySummary[];
  guides: PublicEditorialArticleSummary[];
  cmsHeading: string;
  cmsSubheading: string;
  totalActiveListings: number;
  totalCitiesCount: number;
  totalStatesAndUtsCount: number;
  totalDistrictsCount: number;
}

export async function getExploreCitiesData(): Promise<ExploreCitiesData> {
  if (!isDatabaseConfigured()) {
    const stateMap = new Map(SEED_INDIAN_STATES.map((s) => [s.code, s.name]));
    const fallbackCities: DiscoveryCityItem[] = SEED_INDIAN_CITIES.map((c) => ({
      id: `seed-${c.slug}`,
      kind: "CITY",
      name: c.name,
      slug: c.slug,
      stateName: stateMap.get(c.stateCode) ?? null,
      stateCode: c.stateCode,
      administrativeDistrict: c.administrativeDistrict ?? null,
      description: c.corridorSummary ?? null,
      isPopular: c.isPopular,
      aliases: [...c.aliases],
      activePropertyCount: 0,
      activeProjectCount: 0,
      localityCount: 0,
      href: `/cities/${encodeURIComponent(c.slug)}`,
    }));
    const fallbackRegions: DiscoveryCityItem[] = SEED_SEARCH_REGIONS.map((r) => ({
      id: `seed-reg-${r.slug}`,
      kind: "SEARCH_REGION",
      name: r.name,
      slug: r.slug,
      stateName: null,
      stateCode: null,
      administrativeDistrict: null,
      description: r.description,
      isPopular: r.isPopular,
      aliases: [...r.aliases],
      activePropertyCount: 0,
      activeProjectCount: 0,
      localityCount: 0,
      href: `/properties?region=${encodeURIComponent(r.slug)}`,
    }));

    return {
      dbStatus: "unconfigured",
      featuredCities: fallbackCities.filter((c) => c.isPopular).slice(0, 8),
      allCities: fallbackCities,
      searchRegions: fallbackRegions,
      statesDirectory: SEED_INDIAN_STATES.map((s) => ({
        id: `seed-state-${s.code.toLowerCase()}`,
        code: s.code,
        lgdCode: null,
        name: s.name,
        slug: s.slug,
        type: s.type,
        districtCount: 0,
        cityCount: fallbackCities.filter((c) => c.stateCode === s.code).length,
        aliases: [],
      })),
      initialStateId: null,
      initialStateCities: [],
      initialStateTotalCities: 0,
      recentListings: [],
      guides: [],
      cmsHeading: "Explore Properties by City",
      cmsSubheading:
        "Discover residential homes, commercial spaces, and localities across supported Indian states and cities.",
      totalActiveListings: 0,
      totalCitiesCount: fallbackCities.length,
      totalStatesAndUtsCount: SEED_INDIAN_STATES.length,
      totalDistrictsCount: 0,
    };
  }

  try {
    const [
      citiesRows,
      totalCitiesCount,
      totalStatesAndUtsCount,
      totalDistrictsCount,
      statesRes,
      regionsRows,
      counts,
      publishedHome,
      recentFeed,
      guidesFeed,
    ] = await Promise.all([
      prisma.city.findMany({
        where: { isActive: true, isPopular: true, state: { isActive: true } },
        include: {
          state: true,
          aliases: { where: { isActive: true }, select: { alias: true } },
          localities: { where: { isActive: true }, select: { id: true } },
        },
        orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        take: 36,
      }),
      prisma.city.count({ where: { isActive: true } }),
      prisma.state.count({ where: { isActive: true } }),
      prisma.district.count({ where: { isActive: true } }),
      listStatesAndUts(),
      prisma.searchRegion.findMany({
        where: { isActive: true },
        include: {
          aliases: { where: { isActive: true }, select: { alias: true } },
          cities: {
            where: { city: { isActive: true } },
            include: { city: { select: { name: true } } },
          },
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      loadInventoryCounts(),
      getCachedPublishedCmsPage("home"),
      searchActiveProperties({ sortBy: "NEWEST", page: 1, pageSize: 6 }),
      listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    ]);

    const showcases = await resolveHomepageShowcases(publishedHome);
    const cmsCardBySlug = new Map(
      (showcases.locationShowcase?.cards ?? []).map((card) => [
        card.targetSlug.toLowerCase(),
        card,
      ])
    );

    const mappedCities: DiscoveryCityItem[] = citiesRows.map((c) => {
      const cmsCard =
        cmsCardBySlug.get(c.slug.toLowerCase()) ??
        cmsCardBySlug.get(c.name.toLowerCase());
      const aliasList = (c.aliases ?? []).map((a: { alias: string }) => a.alias);
      const activePropertyCount = sumCityAliasCounts(
        counts.cityPropertyCounts,
        c.name,
        aliasList
      );
      const activeProjectCount = sumCityAliasCounts(
        counts.cityProjectCounts,
        c.name,
        aliasList
      );

      return {
        id: c.id,
        kind: "CITY",
        name: c.name,
        slug: c.slug,
        stateName: c.state?.name ?? null,
        stateCode: c.state?.code ?? null,
        administrativeDistrict: c.administrativeDistrict ?? null,
        description:
          cmsCard?.supportingText ??
          c.seoDescription ??
          null,
        isPopular: Boolean(c.isPopular),
        aliases: aliasList,
        imageUrl: cmsCard?.imageUrl ?? null,
        activePropertyCount,
        activeProjectCount,
        localityCount: Array.isArray(c.localities) ? c.localities.length : 0,
        href: `/cities/${encodeURIComponent(c.slug)}`,
      };
    });

    const mappedRegions: DiscoveryCityItem[] = regionsRows.map((r) => {
      const memberCityNames: string[] = (r.cities ?? []).map(
        (m: { city?: { name?: string } }) => m.city?.name ?? ""
      );
      const activePropertyCount = memberCityNames.reduce(
        (sum, cityName) => sum + sumCityAliasCounts(counts.cityPropertyCounts, cityName),
        0
      );
      const activeProjectCount = memberCityNames.reduce(
        (sum, cityName) => sum + sumCityAliasCounts(counts.cityProjectCounts, cityName),
        0
      );
      return {
        id: r.id,
        kind: "SEARCH_REGION",
        name: r.name,
        slug: r.slug,
        stateName: null,
        stateCode: null,
        administrativeDistrict: null,
        description: r.description ?? null,
        isPopular: Boolean(r.isPopular),
        aliases: (r.aliases ?? []).map((a: { alias: string }) => a.alias),
        imageUrl: cmsCardBySlug.get(r.slug.toLowerCase())?.imageUrl ?? null,
        activePropertyCount,
        activeProjectCount,
        localityCount: memberCityNames.length,
        href: `/properties?region=${encodeURIComponent(r.slug)}`,
      };
    });

    // Prioritize cities with real live inventory AND verified authentic city photography
    const sortedFeatured = [...mappedCities]
      .sort((a, b) => {
        if (b.activePropertyCount !== a.activePropertyCount) {
          return b.activePropertyCount - a.activePropertyCount;
        }
        const aHasPhoto = resolveCityImage(a.slug || a.name, a.imageUrl ?? null) ? 1 : 0;
        const bHasPhoto = resolveCityImage(b.slug || b.name, b.imageUrl ?? null) ? 1 : 0;
        if (bHasPhoto !== aHasPhoto) return bHasPhoto - aHasPhoto;
        return Number(b.isPopular) - Number(a.isPopular);
      })
      .slice(0, 8);

    // Pre-hydrate default state (Uttar Pradesh or highest-city state) for instant crawlable State Directory SSR
    const defaultState =
      statesRes.items.find((s) => s.code === "MH") ??
      statesRes.items.find((s) => s.code === "UP") ??
      statesRes.items[0] ??
      null;
    const initialStateCitiesRes = defaultState
      ? await searchPanIndiaCities({
          stateId: defaultState.id,
          includeRegions: false,
          page: 1,
          limit: 48,
        })
      : null;

    const totalActiveListings = Array.from(counts.cityPropertyCounts.values()).reduce(
      (sum, v) => sum + v,
      0
    );

    return {
      dbStatus: "connected",
      featuredCities: sortedFeatured,
      allCities: mappedCities,
      searchRegions: mappedRegions,
      statesDirectory: statesRes.items,
      initialStateId: defaultState?.id ?? null,
      initialStateCities: initialStateCitiesRes?.items ?? [],
      initialStateTotalCities: initialStateCitiesRes?.totalCount ?? 0,
      recentListings: recentFeed.items,
      guides: guidesFeed.items,
      cmsHeading: "Explore Properties by City",
      cmsSubheading:
        "Search any supported Indian city, town, or locality, or browse by state and union territory.",
      totalActiveListings,
      totalCitiesCount,
      totalStatesAndUtsCount,
      totalDistrictsCount,
    };
  } catch {
    return {
      dbStatus: "unreachable",
      featuredCities: [],
      allCities: [],
      searchRegions: [],
      statesDirectory: [],
      initialStateId: null,
      initialStateCities: [],
      initialStateTotalCities: 0,
      recentListings: [],
      guides: [],
      cmsHeading: "Explore Properties by City",
      cmsSubheading:
        "Discover residential homes, commercial spaces, and localities across supported Indian states and cities.",
      totalActiveListings: 0,
      totalCitiesCount: 0,
      totalStatesAndUtsCount: 0,
      totalDistrictsCount: 0,
    };
  }
}

/**
 * 2. City Landing Page Data (`/cities/[citySlug]`)
 */
export interface CityMarketSnapshot {
  sampleCount: number;
  forSaleCount: number;
  forRentCount: number;
  minSalePrice: number | null;
  maxSalePrice: number | null;
  medianPricePerSqft: number | null;
}

export interface CityLandingData {
  city: DiscoveryCityItem & {
    latitude: number | null;
    longitude: number | null;
    seoTitle: string | null;
    seoDescription: string | null;
    editorialIntro: string | null;
  };
  localities: DiscoveryLocalityItem[];
  featuredProperties: PropertySummary[];
  totalActiveProperties: number;
  marketSnapshot: CityMarketSnapshot | null;
  projects: ProjectSummary[];
  sameStateCities: DiscoveryCityItem[];
  relatedCities: DiscoveryCityItem[];
  guides: PublicEditorialArticleSummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  propertyTypeBreakdown: Array<{ label: string; propertyType: string; count: number; href: string }>;
}

export async function getCityLandingData(
  citySlug: string
): Promise<CityLandingData | null> {
  if (!isDatabaseConfigured()) return null;

  const cleanSlug = slugifySegment(citySlug);
  if (!cleanSlug) return null;

  const cityRecord = await prisma.city.findFirst({
    where: {
      isActive: true,
      OR: [
        { slug: { equals: cleanSlug, mode: "insensitive" } },
        { name: { equals: citySlug.replace(/-/g, " "), mode: "insensitive" } },
        {
          aliases: {
            some: {
              isActive: true,
              normalizedAlias: cleanSlug.replace(/-/g, ""),
            },
          },
        },
      ],
    },
    include: {
      state: true,
      aliases: { where: { isActive: true }, select: { alias: true } },
      localities: {
        where: { isActive: true },
        orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
      },
    },
  });

  if (!cityRecord) return null;

  const [
    propertyFeed,
    projectFeed,
    counts,
    seoLocationMeta,
    sameStateRows,
    otherCities,
    guidesFeed,
    faqFeed,
  ] = await Promise.all([
    searchActiveProperties({ city: cityRecord.name, page: 1, pageSize: 9, sortBy: "RELEVANCE" }),
    searchActiveProjects({ city: cityRecord.name, page: 1, pageSize: 6 }),
    loadInventoryCounts(),
    getPublishedSeoLocationMetadata("CITY", cityRecord.slug),
    cityRecord.stateId
      ? prisma.city.findMany({
          where: {
            isActive: true,
            stateId: cityRecord.stateId,
            id: { not: cityRecord.id },
          },
          include: {
            state: true,
            aliases: { where: { isActive: true }, select: { alias: true } },
          },
          orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
          take: 10,
        })
      : Promise.resolve([]),
    prisma.city.findMany({
      where: {
        isActive: true,
        isPopular: true,
        id: { not: cityRecord.id },
        ...(cityRecord.stateId ? { stateId: { not: cityRecord.stateId } } : {}),
      },
      include: {
        state: true,
        aliases: { where: { isActive: true }, select: { alias: true } },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: 8,
    }),
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    getPublicFaqs({ featuredOnly: true }),
  ]);

  const cityAliasList = (cityRecord.aliases ?? []).map((a: { alias: string }) => a.alias);
  const cityVariantsLower = getVerifiedCityAliasVariants(cityRecord.name, cityAliasList).map((v) =>
    v.toLowerCase()
  );

  const mappedLocalities: DiscoveryLocalityItem[] = (cityRecord.localities ?? []).map(
    (loc: LocalityRecord) => {
      const locLower = String(loc.name).toLowerCase();
      let locPropCount = 0;
      for (const variant of cityVariantsLower) {
        locPropCount += counts.localityPropertyCounts.get(`${variant}::${locLower}`) ?? 0;
      }
      return {
        id: loc.id,
        name: loc.name,
        slug: loc.slug,
        cityName: cityRecord.name,
        citySlug: cityRecord.slug,
        stateName: cityRecord.state?.name ?? "",
        pincode: loc.pincode ?? null,
        district: loc.district ?? null,
        isPopular: Boolean(loc.isPopular),
        activePropertyCount: locPropCount,
        href: `/cities/${encodeURIComponent(cityRecord.slug)}/${encodeURIComponent(loc.slug)}`,
      };
    }
  );

  // Build truthful property type breakdown strictly from active inventory in this city
  const typeCountMap = new Map<string, number>();
  for (const prop of propertyFeed.items) {
    typeCountMap.set(prop.propertyType, (typeCountMap.get(prop.propertyType) ?? 0) + 1);
  }
  const propertyTypeBreakdown = Array.from(typeCountMap.entries()).map(([pt, count]) => {
    const label = pt.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());
    const intent =
      pt === "RESIDENTIAL_PLOT"
        ? "plots"
        : pt === "PG_ACCOMMODATION"
          ? "pg"
          : pt.startsWith("COMMERCIAL") || pt === "RETAIL_SHOP" || pt === "WAREHOUSE" || pt === "CO_WORKING"
            ? "commercial"
            : "buy";
    return {
      label,
      propertyType: pt,
      count,
      href: `/search?intent=${intent}&city=${encodeURIComponent(cityRecord.name)}&propertyType=${encodeURIComponent(pt)}`,
    };
  });

  // Truthful asking-price snapshot derived strictly from observed active listings (null when zero inventory)
  let marketSnapshot: CityMarketSnapshot | null = null;
  if (propertyFeed.items.length > 0) {
    const saleProps = propertyFeed.items.filter(
      (p) => p.transactionType === "BUY" || p.transactionType === "PLOT"
    );
    const rentProps = propertyFeed.items.filter(
      (p) => p.transactionType === "RENT" || p.transactionType === "PG"
    );
    const salePrices = saleProps.map((p) => p.price).filter((v) => v > 0);
    const ppsList = saleProps
      .map((p) => p.pricePerSqft)
      .filter((v): v is number => typeof v === "number" && v > 0)
      .sort((a, b) => a - b);
    const mid = Math.floor(ppsList.length / 2);
    const medianPricePerSqft =
      ppsList.length === 0
        ? null
        : ppsList.length % 2 === 1
          ? ppsList[mid]!
          : Math.round((ppsList[mid - 1]! + ppsList[mid]!) / 2);

    marketSnapshot = {
      sampleCount: propertyFeed.items.length,
      forSaleCount: saleProps.length,
      forRentCount: rentProps.length,
      minSalePrice: salePrices.length > 0 ? Math.min(...salePrices) : null,
      maxSalePrice: salePrices.length > 0 ? Math.max(...salePrices) : null,
      medianPricePerSqft,
    };
  }

  const mapPeerCity = (other: (typeof otherCities)[number]): DiscoveryCityItem => {
    const otherAliases = (other.aliases ?? []).map((a: { alias: string }) => a.alias);
    return {
      id: other.id,
      kind: "CITY",
      name: other.name,
      slug: other.slug,
      stateName: other.state?.name ?? null,
      stateCode: other.state?.code ?? null,
      administrativeDistrict: other.administrativeDistrict ?? null,
      description: other.seoDescription ?? null,
      isPopular: Boolean(other.isPopular),
      aliases: otherAliases,
      activePropertyCount: sumCityAliasCounts(
        counts.cityPropertyCounts,
        other.name,
        otherAliases
      ),
      activeProjectCount: sumCityAliasCounts(
        counts.cityProjectCounts,
        other.name,
        otherAliases
      ),
      localityCount: 0,
      href: `/cities/${encodeURIComponent(other.slug)}`,
    };
  };

  const sameStateCities: DiscoveryCityItem[] = sameStateRows.map(mapPeerCity);
  const relatedCities: DiscoveryCityItem[] = otherCities.map(mapPeerCity);

  const cmsFaqs =
    seoLocationMeta?.faqs && seoLocationMeta.faqs.length > 0
      ? seoLocationMeta.faqs.map((f, idx) => ({
          id: `seo-city-faq-${idx}`,
          question: f.question,
          answer: f.answer,
        }))
      : faqFeed.items.slice(0, 4).map((f) => ({
          id: f.id,
          question: f.question,
          answer: f.answer,
        }));

  return {
    city: {
      id: cityRecord.id,
      kind: "CITY",
      name: cityRecord.name,
      slug: cityRecord.slug,
      stateName: cityRecord.state?.name ?? null,
      stateCode: cityRecord.state?.code ?? null,
      administrativeDistrict: cityRecord.administrativeDistrict ?? null,
      description:
        seoLocationMeta?.introContent ??
        cityRecord.seoDescription ??
        `Explore residential and commercial properties across ${cityRecord.name}.`,
      editorialIntro: seoLocationMeta?.introContent ?? null,
      isPopular: Boolean(cityRecord.isPopular),
      aliases: cityAliasList,
      activePropertyCount: propertyFeed.totalCount,
      activeProjectCount: projectFeed.totalCount,
      localityCount: mappedLocalities.length,
      href: `/cities/${encodeURIComponent(cityRecord.slug)}`,
      latitude:
        cityRecord.latitude !== null && cityRecord.latitude !== undefined
          ? Number(cityRecord.latitude)
          : null,
      longitude:
        cityRecord.longitude !== null && cityRecord.longitude !== undefined
          ? Number(cityRecord.longitude)
          : null,
      seoTitle: seoLocationMeta?.seoTitle ?? cityRecord.seoTitle ?? null,
      seoDescription: seoLocationMeta?.metaDescription ?? cityRecord.seoDescription ?? null,
    },
    localities: mappedLocalities,
    featuredProperties: propertyFeed.items,
    totalActiveProperties: propertyFeed.totalCount,
    marketSnapshot,
    projects: projectFeed.items,
    sameStateCities,
    relatedCities,
    guides: guidesFeed.items,
    faqs: cmsFaqs,
    propertyTypeBreakdown,
  };
}

/**
 * 3. Locality Landing Page Data (`/cities/[citySlug]/[localitySlug]`)
 */
export interface LocalityLandingData {
  city: {
    id: string;
    name: string;
    slug: string;
    stateName: string;
  };
  locality: DiscoveryLocalityItem & {
    latitude: number | null;
    longitude: number | null;
    editorialIntro: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
  };
  properties: PropertySummary[];
  totalActiveProperties: number;
  projects: ProjectSummary[];
  relatedLocalities: DiscoveryLocalityItem[];
  guides: PublicEditorialArticleSummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
}

export async function getLocalityLandingData(
  citySlug: string,
  localitySlug: string
): Promise<LocalityLandingData | null> {
  if (!isDatabaseConfigured()) return null;

  const cleanCitySlug = slugifySegment(citySlug);
  const cleanLocSlug = slugifySegment(localitySlug);
  if (!cleanCitySlug || !cleanLocSlug) return null;

  const cityRecord = await prisma.city.findFirst({
    where: {
      isActive: true,
      slug: { equals: cleanCitySlug, mode: "insensitive" },
    },
    include: { state: true },
  });
  if (!cityRecord) return null;

  const localityRecord = await prisma.locality.findFirst({
    where: {
      isActive: true,
      cityId: cityRecord.id,
      OR: [
        { slug: { equals: cleanLocSlug, mode: "insensitive" } },
        { name: { equals: localitySlug.replace(/-/g, " "), mode: "insensitive" } },
      ],
    },
  });
  if (!localityRecord) return null;

  const [propertyFeed, projectFeed, siblingLocalities, counts, seoMeta, guidesFeed, faqFeed] =
    await Promise.all([
      searchActiveProperties({
        city: cityRecord.name,
        localityQuery: localityRecord.name,
        page: 1,
        pageSize: 9,
      }),
      searchActiveProjects({
        city: cityRecord.name,
        localityQuery: localityRecord.name,
        page: 1,
        pageSize: 4,
      }),
      prisma.locality.findMany({
        where: { isActive: true, cityId: cityRecord.id, id: { not: localityRecord.id } },
        orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        take: 10,
      }),
      loadInventoryCounts(),
      getPublishedSeoLocationMetadata("LOCALITY", localityRecord.slug),
      listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
      getPublicFaqs({ featuredOnly: true }),
    ]);

  const cityKey = cityRecord.name.toLowerCase();
  const mappedSiblings: DiscoveryLocalityItem[] = siblingLocalities.map((loc) => ({
    id: loc.id,
    name: loc.name,
    slug: loc.slug,
    cityName: cityRecord.name,
    citySlug: cityRecord.slug,
    stateName: cityRecord.state?.name ?? "",
    pincode: loc.pincode ?? null,
    district: loc.district ?? null,
    isPopular: Boolean(loc.isPopular),
    activePropertyCount:
      counts.localityPropertyCounts.get(`${cityKey}::${loc.name.toLowerCase()}`) ?? 0,
    href: `/cities/${encodeURIComponent(cityRecord.slug)}/${encodeURIComponent(loc.slug)}`,
  }));

  const cmsFaqs =
    seoMeta?.faqs && seoMeta.faqs.length > 0
      ? seoMeta.faqs.map((f, idx) => ({
          id: `seo-loc-faq-${idx}`,
          question: f.question,
          answer: f.answer,
        }))
      : faqFeed.items.slice(0, 3).map((f) => ({
          id: f.id,
          question: f.question,
          answer: f.answer,
        }));

  return {
    city: {
      id: cityRecord.id,
      name: cityRecord.name,
      slug: cityRecord.slug,
      stateName: cityRecord.state?.name ?? "",
    },
    locality: {
      id: localityRecord.id,
      name: localityRecord.name,
      slug: localityRecord.slug,
      cityName: cityRecord.name,
      citySlug: cityRecord.slug,
      stateName: cityRecord.state?.name ?? "",
      pincode: localityRecord.pincode ?? null,
      district: localityRecord.district ?? null,
      isPopular: Boolean(localityRecord.isPopular),
      activePropertyCount: propertyFeed.totalCount,
      href: `/cities/${encodeURIComponent(cityRecord.slug)}/${encodeURIComponent(localityRecord.slug)}`,
      latitude:
        localityRecord.latitude !== null && localityRecord.latitude !== undefined
          ? Number(localityRecord.latitude)
          : null,
      longitude:
        localityRecord.longitude !== null && localityRecord.longitude !== undefined
          ? Number(localityRecord.longitude)
          : null,
      editorialIntro: seoMeta?.introContent ?? null,
      seoTitle: seoMeta?.seoTitle ?? null,
      seoDescription: seoMeta?.metaDescription ?? null,
    },
    properties: propertyFeed.items,
    totalActiveProperties: propertyFeed.totalCount,
    projects: projectFeed.items,
    relatedLocalities: mappedSiblings,
    guides: guidesFeed.items,
    faqs: cmsFaqs,
  };
}

/**
 * 4. Categories Directory & Category Landing Data (`/categories` & `/categories/[categorySlug]`)
 */
export async function getCategoriesDirectoryData(): Promise<{
  dbStatus: DatabaseConnectionStatus;
  categories: DiscoveryCategoryItem[];
  guides: PublicEditorialArticleSummary[];
}> {
  const [catResult, counts, guidesFeed] = await Promise.all([
    getActiveCategories({ includeTypes: true }),
    loadInventoryCounts(),
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
  ]);

  const mapped: DiscoveryCategoryItem[] = catResult.items.map((cat) => {
    const legacyKey = cat.legacyCategory ?? cat.code;
    const activePropertyCount = counts.categoryPropertyCounts.get(legacyKey) ?? 0;

    return {
      id: cat.id,
      code: cat.code,
      slug: cat.slug,
      name: cat.name,
      description:
        cat.description ??
        `Explore ${cat.name.toLowerCase()} listings with clear area and pricing disclosures.`,
      icon: cat.icon,
      imageUrl: cat.imageUrl,
      activePropertyCount,
      propertyTypeCount: cat.propertyTypeCount,
      allowedPurposes: cat.allowedPurposes.map((p) => ({ code: p.code, name: p.name })),
      propertyTypes: (cat.propertyTypes ?? []).map((pt) => ({
        id: pt.id,
        slug: pt.slug,
        name: pt.name,
        legacyPropertyType: pt.legacyPropertyType,
      })),
      href: `/categories/${encodeURIComponent(cat.slug)}`,
    };
  });

  return {
    dbStatus: catResult.dbStatus,
    categories: mapped,
    guides: guidesFeed.items,
  };
}

export interface CategoryLandingData {
  category: PublicCategoryDto;
  featuredProperties: PropertySummary[];
  totalActiveProperties: number;
  cities: Array<{ name: string; slug: string; activeCount: number }>;
  guides: PublicEditorialArticleSummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  seoTitle: string | null;
  seoDescription: string | null;
  editorialIntro: string | null;
}

export async function getCategoryLandingData(
  categorySlug: string
): Promise<CategoryLandingData | null> {
  const cleanSlug = slugifySegment(categorySlug);
  const catResult = await getActiveCategories({ includeTypes: true });
  const category = catResult.items.find(
    (c) => c.slug.toLowerCase() === cleanSlug || c.code.toLowerCase() === cleanSlug
  );
  if (!category) return null;

  const intentForCategory =
    category.code === "COMMERCIAL" ||
    category.code === "COWORKING" ||
    category.code === "INDUSTRIAL"
      ? "commercial"
      : category.code === "PG_COLIVING"
        ? "pg"
        : category.code === "LAND_PLOTS"
          ? "plots"
          : "buy";

  const categoryLegacyTypes = Array.from(
    new Set(
      (category.propertyTypes ?? [])
        .map((pt) => pt.legacyPropertyType)
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
    )
  );

  const [propertyFeed, cityRows, seoMeta, guidesFeed, faqFeed] = await Promise.all([
    searchActiveProperties({
      intent: intentForCategory,
      propertyTypes: categoryLegacyTypes.length > 0 ? categoryLegacyTypes : undefined,
      page: 1,
      pageSize: 9,
    }),
    isDatabaseConfigured()
      ? prisma.city.findMany({
          where: { isActive: true },
          orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
          take: 12,
        })
      : Promise.resolve([]),
    getPublishedSeoLocationMetadata("CATEGORY", category.slug),
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    getPublicFaqs({ featuredOnly: true }),
  ]);

  const countByCity = new Map<string, number>();
  for (const prop of propertyFeed.items) {
    const key = prop.location.city.toLowerCase();
    countByCity.set(key, (countByCity.get(key) ?? 0) + 1);
  }

  return {
    category,
    featuredProperties: propertyFeed.items,
    totalActiveProperties: propertyFeed.totalCount,
    cities: cityRows.map((c) => ({
      name: c.name,
      slug: c.slug,
      activeCount: countByCity.get(c.name.toLowerCase()) ?? 0,
    })),
    guides: guidesFeed.items,
    faqs:
      seoMeta?.faqs && seoMeta.faqs.length > 0
        ? seoMeta.faqs.map((f, idx) => ({
            id: `cat-faq-${idx}`,
            question: f.question,
            answer: f.answer,
          }))
        : faqFeed.items.slice(0, 4).map((f) => ({
            id: f.id,
            question: f.question,
            answer: f.answer,
          })),
    seoTitle: seoMeta?.seoTitle ?? null,
    seoDescription: seoMeta?.metaDescription ?? null,
    editorialIntro: seoMeta?.introContent ?? category.description ?? null,
  };
}

/**
 * 5. Projects Directory & Verified Developers Data (`/projects`)
 * Strictly enforces status in ["ACTIVE", "UPCOMING"] and organization.status === "VERIFIED".
 */
export interface ProjectsDirectoryData {
  dbStatus: DatabaseConnectionStatus;
  projects: ProjectSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  linkedListingCounts: Record<string, number>;
  developers: DiscoveryDeveloperItem[];
  availableCities: string[];
  guides: PublicEditorialArticleSummary[];
}

export async function getProjectsDirectoryData(input: {
  city?: string;
  query?: string;
  developer?: string;
  possessionStatus?: PossessionStatusValue;
  minBudget?: number;
  maxBudget?: number;
  bedrooms?: number[];
  reraOnly?: boolean;
  sortBy?: SortOptionValue;
  page?: number;
  pageSize?: number;
}): Promise<ProjectsDirectoryData> {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, input.pageSize ?? 12));

  const [projectFeed, guidesFeed, popularCityRows, activeProjectCities, devOrgs, activeLinkedProps] =
    await Promise.all([
      searchActiveProjects({
        city: input.city,
        localityQuery: input.query,
        developer: input.developer,
        possessionStatus: input.possessionStatus,
        minBudget: input.minBudget,
        maxBudget: input.maxBudget,
        bedrooms: input.bedrooms,
        reraOnly: input.reraOnly,
        sortBy: input.sortBy ?? "RELEVANCE",
        page,
        pageSize,
      }),
      listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
      isDatabaseConfigured()
        ? prisma.city.findMany({
            where: { isActive: true, isPopular: true },
            select: { name: true },
            orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
            take: 25,
          })
        : Promise.resolve([]),
      isDatabaseConfigured()
        ? prisma.project.findMany({
            where: buildPublicActiveProjectWhere(),
            select: { location: { select: { city: true } } },
            take: 100,
          })
        : Promise.resolve([]),
      isDatabaseConfigured()
        ? prisma.organization.findMany({
            where: {
              type: "BUILDER_DEVELOPER",
              status: "VERIFIED",
              deletedAt: null,
            },
            include: {
              projects: {
                where: { status: { in: ["ACTIVE", "UPCOMING"] }, deletedAt: null },
                include: { location: { select: { city: true } } },
              },
            },
          })
        : Promise.resolve([]),
      isDatabaseConfigured()
        ? prisma.property.findMany({
            where: buildPublicActivePropertyWhere({ projectId: { not: null } }),
            select: { projectId: true },
          })
        : Promise.resolve([]),
    ]);

  const linkedListingCounts: Record<string, number> = {};
  for (const row of activeLinkedProps) {
    if (row.projectId) {
      linkedListingCounts[row.projectId] = (linkedListingCounts[row.projectId] ?? 0) + 1;
    }
  }

  // Combine active project cities first, then bounded popular cities (never dumps all 5,055 Indian towns into DOM)
  const citySet = new Set<string>();
  for (const p of activeProjectCities) {
    if (p.location?.city) citySet.add(p.location.city);
  }
  for (const c of popularCityRows) {
    if (c.name) citySet.add(c.name);
  }
  if (input.city) citySet.add(input.city);

  const developers: DiscoveryDeveloperItem[] = devOrgs
    .filter((org) => Array.isArray(org.projects) && org.projects.length > 0)
    .map((org) => {
      const cities = Array.from(
        new Set(
          (org.projects ?? [])
            .map((p: { location?: { city?: string } }) => p.location?.city)
            .filter((c: string | undefined): c is string => Boolean(c))
        )
      );
      return {
        id: org.id,
        slug: org.slug,
        name: org.name,
        headquartersCity: org.headquartersCity ?? null,
        reraRegistrationNo: org.reraRegistrationNo ?? null,
        logoUrl: org.logoUrl ?? null,
        description: org.description ?? null,
        publishedProjectCount: org.projects.length,
        cities,
        projectsHref: `/projects?developer=${encodeURIComponent(org.slug)}`,
        profileHref: `/developers/${encodeURIComponent(org.slug)}`,
        websiteUrl: org.websiteUrl ?? null,
        establishedYear: org.establishedYear ?? null,
      };
    });

  return {
    dbStatus: projectFeed.dbStatus,
    projects: projectFeed.items,
    totalCount: projectFeed.totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(projectFeed.totalCount / pageSize)),
    linkedListingCounts,
    developers,
    availableCities: Array.from(citySet),
    guides: guidesFeed.items,
  };
}

/**
 * 6. Public Project Detail Overview (`/projects/[slug]`)
 * Strictly never exposes DRAFT / REJECTED / ARCHIVED / unverified-org projects.
 */
export interface ProjectTowerDto {
  id: string;
  name: string;
  totalFloors: number;
  totalUnits: number | null;
  possessionStatus: PossessionStatusValue;
  possessionDate: string | null;
  availableUnitCount: number;
}

export interface ProjectUnitDto {
  id: string;
  unitNumber: string;
  towerName: string | null;
  bhkConfig: number | null;
  carpetAreaSqft: number;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  basePrice: number;
  floorNumber: number | null;
  facing: string | null;
  availabilityStatus: "AVAILABLE" | "BOOKED" | "SOLD" | "HOLD";
  floorPlanUrl: string | null;
}

export interface ProjectGalleryItemDto {
  id: string;
  url: string;
  altText: string;
  caption: string | null;
  category: "ELEVATION" | "SITE_PHOTO" | "INTERIOR" | "FLOOR_PLAN" | "VIDEO";
  mediaOriginLabel: "Architectural Rendering / Elevation" | "Published Property Photo" | "Floor Plan" | "Video Walkthrough";
  isPrimary: boolean;
}

export interface ProjectFloorPlanItemDto {
  id: string;
  label: string;
  bhkLabel: string;
  areaLabel: string | null;
  priceLabel: string | null;
  imageUrl: string;
  sourceNote: string;
  unitHref?: string | null;
}

export interface ProjectDocumentItemDto {
  id: string;
  title: string;
  typeLabel: string;
  url: string;
}

export interface ProjectAmenityItemDto {
  code: string;
  name: string;
  category: string;
}

export interface PublicProjectDetailDto {
  project: ProjectSummary & {
    description: string;
    totalAreaAcres: number | null;
    launchDate: string | null;
    updatedAt: string | null;
    brochureUrl: string | null;
    status: string;
  };
  developer: DiscoveryDeveloperItem & {
    legalName: string | null;
    otherProjects: ProjectSummary[];
  };
  towers: ProjectTowerDto[];
  units: ProjectUnitDto[];
  gallery: ProjectGalleryItemDto[];
  floorPlans: ProjectFloorPlanItemDto[];
  videos: ProjectGalleryItemDto[];
  documents: ProjectDocumentItemDto[];
  amenities: ProjectAmenityItemDto[];
  linkedProperties: PropertySummary[];
  similarProjects: ProjectSummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  guides: PublicEditorialArticleSummary[];
  crmSettings: {
    allowGuestEnquiries: boolean;
    allowGuestSiteVisits: boolean;
    consentTextVersion: string;
    consentTextBody: string;
  };
  siteName: string;
  canonicalBaseUrl: string;
}

export async function getPublicProjectDetailBySlug(
  slug: string
): Promise<PublicProjectDetailDto | null> {
  if (!isDatabaseConfigured() || !slug.trim()) return null;

  const [row, globalSeo, crmSettings] = await Promise.all([
    prisma.project.findFirst({
      where: {
        slug: { equals: slug.trim(), mode: "insensitive" },
        status: { in: ["ACTIVE", "UPCOMING"] },
        deletedAt: null,
        organization: {
          status: "VERIFIED",
          deletedAt: null,
        },
      },
      include: {
        organization: true,
        location: true,
      },
    }),
    getPublishedSeoGlobalConfig(),
    getCrmPlatformSettings(),
  ]);

  if (!row) return null;

  const [
    linkedProps,
    towerRows,
    unitRows,
    devProjectsRows,
    similarCityFeed,
    faqFeed,
    guidesFeed,
    publishedConfigurations,
    approvedProjectMedia,
  ] = await Promise.all([
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({ projectId: row.id }),
      include: {
        location: true,
        owner: { select: { fullName: true } },
        organization: { select: { name: true, type: true } },
        media: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        amenities: { include: { amenity: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 16,
    }),
    prisma.tower.findMany({
      where: { projectId: row.id },
      orderBy: [{ name: "asc" }],
    }),
    prisma.unit.findMany({
      where: { projectId: row.id },
      include: {
        tower: { select: { id: true, name: true } },
      },
      orderBy: [{ bhkConfig: "asc" }, { basePrice: "asc" }],
      take: 100,
    }),
    prisma.project.findMany({
      where: {
        organizationId: row.organizationId,
        status: { in: ["ACTIVE", "UPCOMING"] },
        deletedAt: null,
      },
      include: {
        location: true,
        organization: { select: { name: true, slug: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 8,
    }),
    searchActiveProjects({
      city: row.location?.city,
      page: 1,
      pageSize: 5,
    }),
    getPublicFaqs({ featuredOnly: true }),
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    UnitConfigurationModel.find({
      projectId: row.id,
      isPublished: true,
      deletedAt: null,
    })
      .sort({ displayOrder: 1, bhkConfig: 1 })
      .lean()
      .catch(() => []),
    ProjectMediaItemModel.find({
      projectId: row.id,
      visibility: "PUBLIC_APPROVED",
      deletedAt: null,
    })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean()
      .catch(() => []),
  ]);

  const mappedLinkedProperties = linkedProps.map(mapRawPropertyToSummary);

  // Build genuine gallery, floor plans, videos, documents, and amenities strictly from stored DB records
  const gallery: ProjectGalleryItemDto[] = [];
  const floorPlans: ProjectFloorPlanItemDto[] = [];
  const videos: ProjectGalleryItemDto[] = [];
  const documents: ProjectDocumentItemDto[] = [];
  const seenUrls = new Set<string>();

  if (row.coverImageUrl) {
    seenUrls.add(row.coverImageUrl);
    gallery.push({
      id: `project-cover-${row.id}`,
      url: row.coverImageUrl,
      altText: `${row.name} — Project Elevation`,
      caption: `${row.name} architectural elevation & overview`,
      category: "ELEVATION",
      mediaOriginLabel: "Architectural Rendering / Elevation",
      isPrimary: true,
    });
  }

  if (row.brochureUrl) {
    documents.push({
      id: `project-brochure-${row.id}`,
      title: `${row.name} — Official Project Brochure`,
      typeLabel: "Project Brochure",
      url: row.brochureUrl,
    });
  }

  for (const unit of unitRows) {
    if (unit.floorPlanUrl) {
      floorPlans.push({
        id: `unit-fp-${unit.id}`,
        label: unit.bhkConfig ? `${unit.bhkConfig} BHK — Unit ${unit.unitNumber}` : `Unit ${unit.unitNumber}`,
        bhkLabel: unit.bhkConfig ? `${unit.bhkConfig} BHK` : "Residence",
        areaLabel: unit.carpetAreaSqft ? `${Number(unit.carpetAreaSqft).toLocaleString("en-IN")} sq.ft. Carpet` : null,
        priceLabel: unit.basePrice && Number(unit.basePrice) > 0 ? `₹${Number(unit.basePrice).toLocaleString("en-IN")}` : "Price on Request",
        imageUrl: unit.floorPlanUrl,
        sourceNote: unit.tower?.name ? `Tower ${unit.tower.name} floor plan` : "Developer submitted floor plan",
        unitHref: null,
      });
    }
  }

  const amenityMap = new Map<string, ProjectAmenityItemDto>();
  for (const prop of linkedProps) {
    const propMedia = Array.isArray(prop.media) ? prop.media : [];
    for (const m of propMedia as Array<PropertyMediaRecord & { mediaType?: string }>) {
      if (!m.url) continue;
      if (m.mediaType === "FLOOR_PLAN") {
        floorPlans.push({
          id: `media-fp-${m.id}`,
          label: m.caption || prop.title,
          bhkLabel: prop.bedrooms ? `${prop.bedrooms} BHK` : prop.propertyType.replaceAll("_", " "),
          areaLabel: prop.carpetAreaSqft
            ? `${Number(prop.carpetAreaSqft).toLocaleString("en-IN")} sq.ft. Carpet`
            : prop.plotAreaSqft
              ? `${Number(prop.plotAreaSqft).toLocaleString("en-IN")} sq.ft. Plot`
              : null,
          priceLabel: null,
          imageUrl: m.url,
          sourceNote: `From published listing ${prop.referenceCode ?? prop.slug}`,
          unitHref: `/property/${encodeURIComponent(prop.slug)}`,
        });
      } else if (m.mediaType === "VIDEO") {
        videos.push({
          id: `media-vid-${m.id}`,
          url: m.url,
          altText: m.altText ?? `${row.name} walkthrough video`,
          caption: m.caption ?? prop.title,
          category: "VIDEO",
          mediaOriginLabel: "Video Walkthrough",
          isPrimary: false,
        });
      } else if (m.mediaType === "BROCHURE") {
        documents.push({
          id: `media-doc-${m.id}`,
          title: m.caption || `${prop.title} — Document`,
          typeLabel: "Project Document",
          url: m.url,
        });
      } else if (!seenUrls.has(m.url)) {
        seenUrls.add(m.url);
        gallery.push({
          id: `media-img-${m.id}`,
          url: m.url,
          altText: m.altText ?? prop.title,
          caption: m.caption ?? prop.title,
          category: "SITE_PHOTO",
          mediaOriginLabel: "Published Property Photo",
          isPrimary: gallery.length === 0,
        });
      }
    }

    const propAmenities = Array.isArray((prop as { amenities?: Array<{ amenity?: { code?: string; name?: string; category?: string } }> }).amenities)
      ? (prop as { amenities: Array<{ amenity?: { code?: string; name?: string; category?: string } }> }).amenities
      : [];
    for (const pa of propAmenities) {
      const am = pa.amenity;
      if (am?.code && am?.name && !amenityMap.has(am.code)) {
        amenityMap.set(am.code, {
          code: am.code,
          name: am.name,
          category: am.category ?? "GENERAL",
        });
      }
    }
  }

  // Merge BE-04 approved public ProjectMediaItem records (strictly visibility === "PUBLIC_APPROVED")
  for (const pm of approvedProjectMedia) {
    if (!pm.url) continue;
    if (pm.mediaKind === "FLOOR_PLAN") {
      floorPlans.push({
        id: `pm-fp-${pm.id}`,
        label: pm.title,
        bhkLabel: "Floor Plan",
        areaLabel: null,
        priceLabel: null,
        imageUrl: pm.url,
        sourceNote: pm.sourceAttribution || "Approved project floor plan",
        unitHref: null,
      });
    } else if (pm.mediaKind === "VIDEO") {
      videos.push({
        id: `pm-vid-${pm.id}`,
        url: pm.url,
        altText: pm.altText ?? pm.title,
        caption: pm.caption ?? pm.title,
        category: "VIDEO",
        mediaOriginLabel: "Video Walkthrough",
        isPrimary: false,
      });
    } else if (
      pm.mediaKind === "BROCHURE" ||
      pm.mediaKind === "MASTER_PLAN" ||
      pm.mediaKind === "RERA_DOCUMENT"
    ) {
      if (!documents.some((d) => d.url === pm.url)) {
        documents.push({
          id: `pm-doc-${pm.id}`,
          title: pm.title,
          typeLabel: pm.mediaKind.replaceAll("_", " "),
          url: pm.url,
        });
      }
    } else if (!seenUrls.has(pm.url)) {
      seenUrls.add(pm.url);
      gallery.push({
        id: `pm-img-${pm.id}`,
        url: pm.url,
        altText: pm.altText ?? pm.title,
        caption: pm.caption ?? pm.title,
        category: pm.mediaAuthenticity === "ARCHITECTURAL_RENDERING" ? "ELEVATION" : "SITE_PHOTO",
        mediaOriginLabel:
          pm.mediaAuthenticity === "ARCHITECTURAL_RENDERING"
            ? "Architectural Rendering / Elevation"
            : "Published Property Photo",
        isPrimary: pm.isPrimary || gallery.length === 0,
      });
    }
  }

  for (const cfg of publishedConfigurations) {
    if (cfg.floorPlanUrl && !floorPlans.some((fp) => fp.imageUrl === cfg.floorPlanUrl)) {
      floorPlans.push({
        id: `cfg-fp-${cfg.id}`,
        label: cfg.floorPlanLabel || cfg.configurationLabel,
        bhkLabel: cfg.bhkConfig ? `${cfg.bhkConfig} BHK` : cfg.propertyType.replaceAll("_", " "),
        areaLabel: cfg.carpetAreaSqft
          ? `${Number(cfg.carpetAreaSqft).toLocaleString("en-IN")} sq.ft. Carpet`
          : cfg.plotAreaSqft
            ? `${Number(cfg.plotAreaSqft).toLocaleString("en-IN")} sq.ft. Plot`
            : null,
        priceLabel:
          cfg.priceMin && cfg.priceMin > 0
            ? `₹${Number(cfg.priceMin).toLocaleString("en-IN")}`
            : "Price on Request",
        imageUrl: cfg.floorPlanUrl,
        sourceNote: "Published unit configuration floor plan",
        unitHref: null,
      });
    }
  }

  const availableUnitsByTower = new Map<string, number>();
  for (const u of unitRows) {
    if (u.towerId && u.availabilityStatus === "AVAILABLE") {
      availableUnitsByTower.set(u.towerId, (availableUnitsByTower.get(u.towerId) ?? 0) + 1);
    }
  }

  const towers: ProjectTowerDto[] = towerRows.map((t) => ({
    id: t.id,
    name: t.name,
    totalFloors: t.totalFloors,
    totalUnits: t.totalUnits ?? null,
    possessionStatus: t.possessionStatus as PossessionStatusValue,
    possessionDate: t.possessionDate ? new Date(t.possessionDate).toISOString() : null,
    availableUnitCount: availableUnitsByTower.get(t.id) ?? 0,
  }));

  const units: ProjectUnitDto[] = [
    ...unitRows.map((u) => ({
      id: u.id,
      unitNumber: u.unitNumber,
      towerName: u.tower?.name ?? null,
      bhkConfig: u.bhkConfig ?? null,
      carpetAreaSqft: Number(u.carpetAreaSqft ?? 0),
      builtUpAreaSqft: u.builtUpAreaSqft != null ? Number(u.builtUpAreaSqft) : null,
      superBuiltUpAreaSqft: u.superBuiltUpAreaSqft != null ? Number(u.superBuiltUpAreaSqft) : null,
      basePrice: Number(u.basePrice ?? 0),
      floorNumber: u.floorNumber ?? null,
      facing: u.facing ?? null,
      availabilityStatus: u.availabilityStatus as ProjectUnitDto["availabilityStatus"],
      floorPlanUrl: u.floorPlanUrl ?? null,
    })),
    ...publishedConfigurations.map((cfg) => ({
      id: `cfg-${cfg.id}`,
      unitNumber: cfg.configurationLabel,
      towerName: cfg.towerId
        ? towerRows.find((t) => t.id === cfg.towerId)?.name ?? null
        : null,
      bhkConfig: cfg.bhkConfig ?? null,
      carpetAreaSqft: Number(cfg.carpetAreaSqft ?? cfg.plotAreaSqft ?? 0),
      builtUpAreaSqft: cfg.builtUpAreaSqft != null ? Number(cfg.builtUpAreaSqft) : null,
      superBuiltUpAreaSqft: cfg.superBuiltUpAreaSqft != null ? Number(cfg.superBuiltUpAreaSqft) : null,
      basePrice: cfg.pricingMode === "PRICE_ON_REQUEST" ? 0 : Number(cfg.priceMin ?? 0),
      floorNumber: null,
      facing: null,
      availabilityStatus: "AVAILABLE" as const,
      floorPlanUrl: cfg.floorPlanUrl ?? null,
    })),
  ];

  const devCities = Array.from(
    new Set(
      devProjectsRows
        .map((p) => p.location?.city)
        .filter((c): c is string => Boolean(c))
    )
  );

  const otherDeveloperProjects: ProjectSummary[] = devProjectsRows
    .filter((p) => p.id !== row.id)
    .slice(0, 4)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      builderName: p.organization?.name ?? row.organization?.name ?? "Verified Developer",
      builderSlug: p.organization?.slug ?? row.organization?.slug ?? null,
      reraRegistrationNo: p.reraRegistrationNo ?? null,
      possessionStatus: p.possessionStatus as PossessionStatusValue,
      possessionDate: p.possessionDate ? new Date(p.possessionDate).toISOString() : null,
      priceRangeMin: p.priceRangeMin != null ? Number(p.priceRangeMin) : null,
      priceRangeMax: p.priceRangeMax != null ? Number(p.priceRangeMax) : null,
      totalTowers: p.totalTowers ?? null,
      totalUnits: p.totalUnits ?? null,
      coverImageUrl: p.coverImageUrl ?? null,
      isVerified: Boolean(p.isVerified),
      isFeatured: Boolean(p.isFeatured),
      location: {
        id: p.location?.id ?? "",
        slug: p.location?.slug ?? "",
        city: p.location?.city ?? "",
        state: p.location?.state ?? "",
        locality: p.location?.locality ?? "",
        subLocality: p.location?.subLocality ?? null,
        pincode: p.location?.pincode ?? null,
      },
    }));

  const similarProjects = similarCityFeed.items
    .filter((p) => p.id !== row.id)
    .slice(0, 4);

  const bhkSet = new Set<number>();
  for (const u of units) {
    if (u.bhkConfig && u.bhkConfig > 0) bhkSet.add(u.bhkConfig);
  }
  for (const prop of mappedLinkedProperties) {
    if (prop.bedrooms && prop.bedrooms > 0) bhkSet.add(prop.bedrooms);
  }

  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  const developerSlug = row.organization?.slug ?? "";

  return {
    project: {
      id: row.id,
      slug: row.slug,
      name: row.name,
      builderName: row.organization?.name ?? "Verified Developer",
      builderSlug: developerSlug || null,
      reraRegistrationNo: row.reraRegistrationNo ?? null,
      possessionStatus: row.possessionStatus,
      possessionDate: row.possessionDate ? new Date(row.possessionDate).toISOString() : null,
      priceRangeMin:
        row.priceRangeMin !== null && row.priceRangeMin !== undefined
          ? Number(row.priceRangeMin)
          : null,
      priceRangeMax:
        row.priceRangeMax !== null && row.priceRangeMax !== undefined
          ? Number(row.priceRangeMax)
          : null,
      totalTowers: row.totalTowers ?? null,
      totalUnits: row.totalUnits ?? null,
      coverImageUrl: row.coverImageUrl ?? null,
      isVerified: Boolean(row.isVerified),
      isFeatured: Boolean(row.isFeatured),
      description: row.description ?? "",
      totalAreaAcres:
        row.totalAreaAcres !== null && row.totalAreaAcres !== undefined
          ? Number(row.totalAreaAcres)
          : null,
      launchDate: row.launchDate ? new Date(row.launchDate).toISOString() : null,
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
      brochureUrl: row.brochureUrl ?? null,
      status: row.status,
      bhkConfigs: Array.from(bhkSet).sort((a, b) => a - b),
      location: {
        id: row.location?.id ?? "",
        slug: row.location?.slug ?? "",
        city: row.location?.city ?? "",
        state: row.location?.state ?? "",
        locality: row.location?.locality ?? "",
        subLocality: row.location?.subLocality ?? null,
        pincode: row.location?.pincode ?? null,
        latitude:
          row.location?.latitude !== null && row.location?.latitude !== undefined
            ? Number(row.location.latitude)
            : null,
        longitude:
          row.location?.longitude !== null && row.location?.longitude !== undefined
            ? Number(row.location.longitude)
            : null,
      },
    },
    developer: {
      id: row.organization?.id ?? row.organizationId,
      slug: developerSlug,
      name: row.organization?.name ?? "Verified Developer",
      legalName: row.organization?.legalName ?? null,
      headquartersCity: row.organization?.headquartersCity ?? null,
      reraRegistrationNo: row.organization?.reraRegistrationNo ?? null,
      logoUrl: row.organization?.logoUrl ?? null,
      description: row.organization?.description ?? null,
      websiteUrl: row.organization?.websiteUrl ?? null,
      establishedYear: row.organization?.establishedYear ?? null,
      publishedProjectCount: devProjectsRows.length,
      cities: devCities.length > 0 ? devCities : row.location?.city ? [row.location.city] : [],
      projectsHref: developerSlug
        ? `/projects?developer=${encodeURIComponent(developerSlug)}`
        : `/projects?q=${encodeURIComponent(row.organization?.name ?? "")}`,
      profileHref: developerSlug ? `/developers/${encodeURIComponent(developerSlug)}` : undefined,
      otherProjects: otherDeveloperProjects,
    },
    towers,
    units,
    gallery,
    floorPlans,
    videos,
    documents,
    amenities: Array.from(amenityMap.values()),
    linkedProperties: mappedLinkedProperties,
    similarProjects,
    faqs: faqFeed.items.slice(0, 5).map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    })),
    guides: guidesFeed.items,
    crmSettings: {
      allowGuestEnquiries: crmSettings.allowGuestEnquiries,
      allowGuestSiteVisits: crmSettings.allowGuestSiteVisits,
      consentTextVersion: crmSettings.consentTextVersion,
      consentTextBody: crmSettings.consentTextBody,
    },
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };
}

/**
 * 7. Verified Developers Directory (`/developers`) & Individual Developer Profile (`/developers/[slug]`)
 * Strictly public read-only profiles for VERIFIED BUILDER_DEVELOPER organizations.
 * Strictly separate from the locked Builder Dashboard.
 */
export interface DevelopersDirectoryData {
  dbStatus: DatabaseConnectionStatus;
  developers: DiscoveryDeveloperItem[];
  totalCount: number;
  availableCities: string[];
  guides: PublicEditorialArticleSummary[];
}

export async function getDevelopersDirectoryData(input: {
  query?: string;
  city?: string;
  reraOnly?: boolean;
}): Promise<DevelopersDirectoryData> {
  if (!isDatabaseConfigured()) {
    return {
      dbStatus: "unconfigured",
      developers: [],
      totalCount: 0,
      availableCities: [],
      guides: [],
    };
  }

  try {
    const [devOrgs, guidesFeed] = await Promise.all([
      prisma.organization.findMany({
        where: {
          type: "BUILDER_DEVELOPER",
          status: "VERIFIED",
          deletedAt: null,
          ...(input.reraOnly ? { reraRegistrationNo: { not: null } } : {}),
          ...(input.query
            ? {
                OR: [
                  { name: { contains: input.query, mode: "insensitive" } },
                  { headquartersCity: { contains: input.query, mode: "insensitive" } },
                  { description: { contains: input.query, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          projects: {
            where: { status: { in: ["ACTIVE", "UPCOMING"] }, deletedAt: null },
            include: { location: { select: { city: true } } },
          },
        },
        orderBy: [{ name: "asc" }],
        take: 100,
      }),
      listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    ]);

    const citySet = new Set<string>();
    const mapped: DiscoveryDeveloperItem[] = [];

    for (const org of devOrgs) {
      const publishedProjects = Array.isArray(org.projects) ? org.projects : [];
      if (publishedProjects.length === 0) continue;

      const cities = Array.from(
        new Set(
          publishedProjects
            .map((p: { location?: { city?: string } }) => p.location?.city)
            .filter((c: string | undefined): c is string => Boolean(c))
        )
      );
      if (org.headquartersCity) citySet.add(org.headquartersCity);
      for (const c of cities) citySet.add(c);

      if (input.city) {
        const target = input.city.toLowerCase();
        const matchesCity =
          cities.some((c) => c.toLowerCase() === target) ||
          org.headquartersCity?.toLowerCase() === target;
        if (!matchesCity) continue;
      }

      mapped.push({
        id: org.id,
        slug: org.slug,
        name: org.name,
        headquartersCity: org.headquartersCity ?? null,
        reraRegistrationNo: org.reraRegistrationNo ?? null,
        logoUrl: org.logoUrl ?? null,
        description: org.description ?? null,
        websiteUrl: org.websiteUrl ?? null,
        establishedYear: org.establishedYear ?? null,
        publishedProjectCount: publishedProjects.length,
        cities,
        projectsHref: `/projects?developer=${encodeURIComponent(org.slug)}`,
        profileHref: `/developers/${encodeURIComponent(org.slug)}`,
      });
    }

    return {
      dbStatus: "connected",
      developers: mapped,
      totalCount: mapped.length,
      availableCities: Array.from(citySet).sort(),
      guides: guidesFeed.items,
    };
  } catch {
    return {
      dbStatus: "unreachable",
      developers: [],
      totalCount: 0,
      availableCities: [],
      guides: [],
    };
  }
}

export interface PublicDeveloperProfileDto {
  developer: DiscoveryDeveloperItem & {
    legalName: string | null;
    address: string | null;
    verifiedAt: string | null;
  };
  projects: ProjectSummary[];
  linkedListingCounts: Record<string, number>;
  activeListings: PropertySummary[];
  siteName: string;
  canonicalBaseUrl: string;
}

export async function getPublicDeveloperProfileBySlug(
  slug: string
): Promise<PublicDeveloperProfileDto | null> {
  if (!isDatabaseConfigured() || !slug.trim()) return null;

  const [org, globalSeo] = await Promise.all([
    prisma.organization.findFirst({
      where: {
        slug: { equals: slug.trim(), mode: "insensitive" },
        type: "BUILDER_DEVELOPER",
        status: "VERIFIED",
        deletedAt: null,
      },
    }),
    getPublishedSeoGlobalConfig(),
  ]);

  if (!org) return null;

  const [projectRows, activeProps] = await Promise.all([
    prisma.project.findMany({
      where: {
        organizationId: org.id,
        status: { in: ["ACTIVE", "UPCOMING"] },
        deletedAt: null,
      },
      include: {
        location: true,
        organization: { select: { name: true, slug: true } },
        units: { select: { bhkConfig: true } },
        properties: {
          where: { status: "ACTIVE", deletedAt: null },
          select: { id: true, bedrooms: true },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({ organizationId: org.id }),
      include: {
        location: true,
        owner: { select: { fullName: true } },
        organization: { select: { name: true, type: true } },
        media: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 12,
    }),
  ]);

  const linkedListingCounts: Record<string, number> = {};
  const citiesSet = new Set<string>();

  const projects: ProjectSummary[] = projectRows.map((p) => {
    const activeChildren = Array.isArray(p.properties) ? p.properties : [];
    linkedListingCounts[p.id] = activeChildren.length;
    if (p.location?.city) citiesSet.add(p.location.city);

    const bhkSet = new Set<number>();
    if (Array.isArray(p.units)) {
      for (const u of p.units) {
        if (typeof u.bhkConfig === "number" && u.bhkConfig > 0) bhkSet.add(u.bhkConfig);
      }
    }
    for (const child of activeChildren) {
      if (typeof child.bedrooms === "number" && child.bedrooms > 0) bhkSet.add(child.bedrooms);
    }

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      builderName: org.name,
      builderSlug: org.slug,
      reraRegistrationNo: p.reraRegistrationNo ?? null,
      possessionStatus: p.possessionStatus as PossessionStatusValue,
      possessionDate: p.possessionDate ? new Date(p.possessionDate).toISOString() : null,
      launchDate: p.launchDate ? new Date(p.launchDate).toISOString() : null,
      updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null,
      priceRangeMin: p.priceRangeMin != null ? Number(p.priceRangeMin) : null,
      priceRangeMax: p.priceRangeMax != null ? Number(p.priceRangeMax) : null,
      totalTowers: p.totalTowers ?? null,
      totalUnits: p.totalUnits ?? null,
      totalAreaAcres: p.totalAreaAcres != null ? Number(p.totalAreaAcres) : null,
      description: p.description ?? null,
      coverImageUrl: p.coverImageUrl ?? null,
      status: p.status,
      isVerified: Boolean(p.isVerified),
      isFeatured: Boolean(p.isFeatured),
      bhkConfigs: Array.from(bhkSet).sort((a, b) => a - b),
      location: {
        id: p.location?.id ?? "",
        slug: p.location?.slug ?? "",
        city: p.location?.city ?? "",
        state: p.location?.state ?? "",
        locality: p.location?.locality ?? "",
        subLocality: p.location?.subLocality ?? null,
        pincode: p.location?.pincode ?? null,
      },
    };
  });

  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  return {
    developer: {
      id: org.id,
      slug: org.slug,
      name: org.name,
      legalName: org.legalName ?? null,
      headquartersCity: org.headquartersCity ?? null,
      address: org.address ?? null,
      reraRegistrationNo: org.reraRegistrationNo ?? null,
      logoUrl: org.logoUrl ?? null,
      description: org.description ?? null,
      websiteUrl: org.websiteUrl ?? null,
      establishedYear: org.establishedYear ?? null,
      verifiedAt: org.verifiedAt ? new Date(org.verifiedAt).toISOString() : null,
      publishedProjectCount: projects.length,
      cities: Array.from(citiesSet),
      projectsHref: `/projects?developer=${encodeURIComponent(org.slug)}`,
      profileHref: `/developers/${encodeURIComponent(org.slug)}`,
    },
    projects,
    linkedListingCounts,
    activeListings: activeProps.map(mapRawPropertyToSummary),
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };
}
