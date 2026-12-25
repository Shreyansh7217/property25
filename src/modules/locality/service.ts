import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import { LocalityPoiModel } from "@/models/LocalityPoi";
import {
  calculateHaversineKm,
  isValidLatLng,
} from "@/lib/maps/geo-validation";
import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import {
  isCachedPoiFresh,
  resolveNearbyPlacesProvider,
} from "@/lib/maps/poi-provider";
import {
  buildLocalityMarketIntelligence,
  type LocalityComparisonTarget,
  type LocalityMarketIntelligenceDto,
  type LocalityPoiItemDto,
} from "@/lib/locality/intelligence-engine";
import {
  buildPublicActivePropertyWhere,
  mapPropertyToSummary,
  PUBLIC_PROPERTY_INCLUDE,
} from "@/modules/properties/service";
import { searchActiveProjects } from "@/modules/projects/service";
import {
  getPublishedSeoGlobalConfig,
  getPublishedSeoLocationMetadata,
} from "@/modules/seo/service";
import {
  getPublicFaqs,
  listPublicEditorialArticles,
  type PublicEditorialArticleSummary,
} from "@/modules/website/service";
import type { DiscoveryLocalityItem } from "@/components/discovery/city-discovery-ui";
import type { ProjectSummary, PropertySummary } from "@/types";

function slugifySegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface LocalityIntelligenceDto {
  city: {
    id: string;
    name: string;
    slug: string;
    stateName: string;
    stateCode: string | null;
    districtName: string | null;
  };
  locality: DiscoveryLocalityItem & {
    canonicalKey: string;
    latitude: number | null;
    longitude: number | null;
    coordinateSource: "LOCALITY_RECORD" | "ACTIVE_LISTINGS_CENTROID" | "UNAVAILABLE";
    hasOfficialBoundary: false;
    editorialIntro: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
  };
  market: LocalityMarketIntelligenceDto;
  properties: PropertySummary[];
  totalActiveProperties: number;
  projects: ProjectSummary[];
  nearbyLocalities: DiscoveryLocalityItem[];
  pois: {
    providerConfigured: boolean;
    items: LocalityPoiItemDto[];
  };
  guides: PublicEditorialArticleSummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  indexable: boolean;
  siteName: string;
  canonicalBaseUrl: string;
}

/**
 * Loads complete, truthful Locality Intelligence for `/cities/[citySlug]/[localitySlug]`.
 * - Strictly resolves canonical City + Locality hierarchy (supports approved aliases & slugs).
 * - Aggregates ONLY genuine active published listings & published projects inside that canonical locality.
 * - Never fabricates boundaries, historical charts, rental yield, or POI distances.
 */
export async function getLocalityIntelligenceBySlugs(
  citySlug: string,
  localitySlug: string
): Promise<LocalityIntelligenceDto | null> {
  if (!isDatabaseConfigured()) return null;

  const cleanCitySlug = slugifySegment(citySlug);
  const cleanLocSlug = slugifySegment(localitySlug);
  if (!cleanCitySlug || !cleanLocSlug) return null;

  const cityRecord = await prisma.city.findFirst({
    where: {
      isActive: true,
      OR: [
        { slug: { equals: cleanCitySlug, mode: "insensitive" } },
        { name: { equals: citySlug.replace(/-/g, " "), mode: "insensitive" } },
        {
          aliases: {
            some: {
              isActive: true,
              normalizedAlias: cleanCitySlug.replace(/-/g, ""),
            },
          },
        },
      ],
    },
    include: {
      state: true,
      districtRef: { select: { name: true } },
      aliases: { where: { isActive: true }, select: { alias: true } },
    },
  });

  if (!cityRecord) return null;

  const cityNameVariants = getVerifiedCityAliasVariants(
    cityRecord.name,
    (cityRecord.aliases ?? []).map((a: { alias: string }) => a.alias)
  );
  const cityLocationMatch =
    cityNameVariants.length > 1
      ? { city: { in: cityNameVariants, mode: "insensitive" as const } }
      : { city: { equals: cityRecord.name, mode: "insensitive" as const } };

  const localityRecord = await prisma.locality.findFirst({
    where: {
      isActive: true,
      cityId: cityRecord.id,
      OR: [
        { slug: { equals: cleanLocSlug, mode: "insensitive" } },
        { name: { equals: localitySlug.replace(/-/g, " "), mode: "insensitive" } },
        {
          slug: {
            equals: `${cleanLocSlug}-${cityRecord.slug.toLowerCase()}`,
            mode: "insensitive",
          },
        },
      ],
    },
  });

  if (!localityRecord) return null;

  const [
    rawLocalityProperties,
    projectFeed,
    siblingLocalities,
    cityActivePropsForCounts,
    seoMeta,
    globalSeo,
    guidesFeed,
    faqFeed,
  ] = await Promise.all([
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        location: {
          ...cityLocationMatch,
          locality: { equals: localityRecord.name, mode: "insensitive" },
        },
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { updatedAt: "desc" }],
      take: 100,
    }),
    searchActiveProjects({
      city: cityRecord.name,
      localityQuery: localityRecord.name,
      page: 1,
      pageSize: 6,
    }),
    prisma.locality.findMany({
      where: {
        isActive: true,
        cityId: cityRecord.id,
        id: { not: localityRecord.id },
      },
      orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
      take: 10,
    }),
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        location: cityLocationMatch,
      }),
      select: { location: { select: { locality: true } } },
      take: 500,
    }),
    getPublishedSeoLocationMetadata("LOCALITY", localityRecord.slug),
    getPublishedSeoGlobalConfig(),
    listPublicEditorialArticles({ contentType: "GUIDE", pageSize: 3 }),
    getPublicFaqs({ featuredOnly: true }),
  ]);

  // Strictly match properties belonging to this exact canonical locality across ALL active intents (Buy, Rent, Plot, Commercial, PG)
  const targetLocLower = localityRecord.name.trim().toLowerCase();
  const exactLocalityProperties = rawLocalityProperties
    .map(mapPropertyToSummary)
    .filter((p) => p.location.locality.trim().toLowerCase() === targetLocLower);

  // Derive approximate locality coordinates honestly if locality row lacks centroid
  let latitude: number | null =
    localityRecord.latitude !== null && localityRecord.latitude !== undefined
      ? Number(localityRecord.latitude)
      : null;
  let longitude: number | null =
    localityRecord.longitude !== null && localityRecord.longitude !== undefined
      ? Number(localityRecord.longitude)
      : null;
  let coordinateSource: LocalityIntelligenceDto["locality"]["coordinateSource"] =
    latitude !== null && longitude !== null ? "LOCALITY_RECORD" : "UNAVAILABLE";

  if (coordinateSource === "UNAVAILABLE") {
    const geocodedProps = exactLocalityProperties.filter(
      (p) =>
        typeof p.location.latitude === "number" &&
        typeof p.location.longitude === "number"
    );
    if (geocodedProps.length > 0) {
      const avgLat =
        geocodedProps.reduce((sum, p) => sum + p.location.latitude!, 0) /
        geocodedProps.length;
      const avgLng =
        geocodedProps.reduce((sum, p) => sum + p.location.longitude!, 0) /
        geocodedProps.length;
      latitude = Number(avgLat.toFixed(5));
      longitude = Number(avgLng.toFixed(5));
      coordinateSource = "ACTIVE_LISTINGS_CENTROID";
    }
  }

  // Derive genuine locality PIN code from locality row or matching properties if unset
  const resolvedPincode =
    localityRecord.pincode ??
    exactLocalityProperties.find((p) => p.location.pincode)?.location.pincode ??
    null;

  const market = buildLocalityMarketIntelligence(exactLocalityProperties, {
    cityName: cityRecord.name,
    localityName: localityRecord.name,
  });

  // Compute real active counts for sibling localities in same city
  const locCountMap = new Map<string, number>();
  for (const row of cityActivePropsForCounts) {
    const k = row.location?.locality?.trim().toLowerCase();
    if (k) locCountMap.set(k, (locCountMap.get(k) ?? 0) + 1);
  }

  const nearbyLocalities: DiscoveryLocalityItem[] = siblingLocalities.map((loc) => ({
    id: loc.id,
    name: loc.name,
    slug: loc.slug,
    cityName: cityRecord.name,
    citySlug: cityRecord.slug,
    stateName: cityRecord.state?.name ?? "",
    pincode: loc.pincode ?? null,
    district: loc.district ?? null,
    isPopular: Boolean(loc.isPopular),
    activePropertyCount: locCountMap.get(loc.name.trim().toLowerCase()) ?? 0,
    href: `/cities/${encodeURIComponent(cityRecord.slug)}/${encodeURIComponent(loc.slug)}`,
  }));

  const cmsFaqs =
    seoMeta?.faqs && seoMeta.faqs.length > 0
      ? seoMeta.faqs.map((f, idx) => ({
          id: `seo-loc-faq-${idx}`,
          question: f.question,
          answer: f.answer,
        }))
      : faqFeed.items.slice(0, 4).map((f) => ({
          id: f.id,
          question: f.question,
          answer: f.answer,
        }));

  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  const hasMeaningfulContent =
    exactLocalityProperties.length > 0 ||
    projectFeed.items.length > 0 ||
    Boolean(seoMeta?.introContent || seoMeta?.seoTitle);

  // Load verified cached POIs when available & legally fresh (never fabricates places)
  const poiProvider = resolveNearbyPlacesProvider();
  let verifiedPois: LocalityPoiItemDto[] = [];
  if (isMongoConfigured() && isValidLatLng(latitude, longitude)) {
    try {
      await connectToMongoDB();
      const now = new Date();
      const cachedDocs = await LocalityPoiModel.find({
        localityId: localityRecord.id,
        expiresAt: { $gt: now },
      })
        .limit(40)
        .lean();
      verifiedPois = cachedDocs
        .filter((doc) => isCachedPoiFresh(doc.expiresAt, now) && isValidLatLng(doc.latitude, doc.longitude))
        .map((doc) => ({
          id: doc.id,
          name: doc.name,
          category: doc.category,
          subCategory: doc.subCategory,
          addressLabel: doc.addressLabel,
          distanceKm: calculateHaversineKm(latitude as number, longitude as number, doc.latitude, doc.longitude),
          distanceBasis: "STRAIGHT_LINE" as const,
          travelMinutes: null,
          travelMode: null,
          operationalStatus: doc.operationalStatus ?? null,
          latitude: doc.latitude,
          longitude: doc.longitude,
          sourceAttribution: doc.sourceAttribution,
        }))
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    } catch {
      verifiedPois = [];
    }
  }

  return {
    city: {
      id: cityRecord.id,
      name: cityRecord.name,
      slug: cityRecord.slug,
      stateName: cityRecord.state?.name ?? "",
      stateCode: cityRecord.state?.code ?? null,
      districtName:
        cityRecord.districtRef?.name ?? cityRecord.administrativeDistrict ?? null,
    },
    locality: {
      id: localityRecord.id,
      canonicalKey: `${cityRecord.slug}/${localityRecord.slug}`,
      name: localityRecord.name,
      slug: localityRecord.slug,
      cityName: cityRecord.name,
      citySlug: cityRecord.slug,
      stateName: cityRecord.state?.name ?? "",
      pincode: resolvedPincode,
      district:
        localityRecord.district ??
        cityRecord.districtRef?.name ??
        cityRecord.administrativeDistrict ??
        null,
      isPopular: Boolean(localityRecord.isPopular),
      activePropertyCount: exactLocalityProperties.length,
      href: `/cities/${encodeURIComponent(cityRecord.slug)}/${encodeURIComponent(
        localityRecord.slug
      )}`,
      latitude,
      longitude,
      coordinateSource,
      hasOfficialBoundary: false,
      editorialIntro: seoMeta?.introContent ?? null,
      seoTitle: seoMeta?.seoTitle ?? null,
      seoDescription: seoMeta?.metaDescription ?? null,
    },
    market,
    properties: exactLocalityProperties.slice(0, 12),
    totalActiveProperties: exactLocalityProperties.length,
    projects: projectFeed.items,
    nearbyLocalities,
    pois: {
      providerConfigured: poiProvider.isConfigured || verifiedPois.length > 0,
      items: verifiedPois,
    },
    guides: guidesFeed.items,
    faqs: cmsFaqs,
    indexable: hasMeaningfulContent,
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };
}

export interface LocalitySelectorOption {
  canonicalKey: string;
  localityName: string;
  localitySlug: string;
  cityName: string;
  citySlug: string;
  stateName: string;
  activePropertyCount: number;
}

export interface LocalityComparisonPageData {
  localityA: LocalityComparisonTarget | null;
  localityB: LocalityComparisonTarget | null;
  availableLocalities: LocalitySelectorOption[];
  duplicateSelection: boolean;
  missingRequestedKeys: string[];
  siteName: string;
  canonicalBaseUrl: string;
}

function toComparisonTarget(dto: LocalityIntelligenceDto): LocalityComparisonTarget {
  return {
    canonicalKey: dto.locality.canonicalKey,
    citySlug: dto.city.slug,
    cityName: dto.city.name,
    stateName: dto.city.stateName,
    localitySlug: dto.locality.slug,
    localityName: dto.locality.name,
    district: dto.locality.district,
    pincode: dto.locality.pincode,
    href: dto.locality.href,
    projectsCount: dto.projects.length,
    market: dto.market,
  };
}

function parseLocalityKey(raw?: string | null): {
  citySlug: string;
  localitySlug: string;
} | null {
  if (!raw) return null;
  const parts = raw
    .trim()
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length !== 2) return null;
  return { citySlug: parts[0]!, localitySlug: parts[1]! };
}

/**
 * Loads side-by-side Locality Comparison data for `/localities/compare?a=city/loc&b=city/loc`.
 */
export async function getLocalityComparisonPageData(
  rawA?: string | null,
  rawB?: string | null
): Promise<LocalityComparisonPageData> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  if (!isDatabaseConfigured()) {
    return {
      localityA: null,
      localityB: null,
      availableLocalities: [],
      duplicateSelection: false,
      missingRequestedKeys: [],
      siteName: globalSeo.siteName,
      canonicalBaseUrl,
    };
  }

  const parsedA = parseLocalityKey(rawA);
  const parsedB = parseLocalityKey(rawB);

  const [allLocRows, activeProps, resolvedA, resolvedB] = await Promise.all([
    prisma.locality.findMany({
      where: { isActive: true, city: { isActive: true } },
      include: {
        city: {
          select: {
            name: true,
            slug: true,
            state: { select: { name: true } },
          },
        },
      },
      orderBy: [{ isPopular: "desc" }, { name: "asc" }],
      take: 80,
    }),
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere(),
      select: { location: { select: { city: true, locality: true } } },
      take: 500,
    }),
    parsedA
      ? getLocalityIntelligenceBySlugs(parsedA.citySlug, parsedA.localitySlug)
      : Promise.resolve(null),
    parsedB
      ? getLocalityIntelligenceBySlugs(parsedB.citySlug, parsedB.localitySlug)
      : Promise.resolve(null),
  ]);

  const countByPair = new Map<string, number>();
  for (const row of activeProps) {
    const c = row.location?.city?.trim().toLowerCase();
    const l = row.location?.locality?.trim().toLowerCase();
    if (c && l) {
      const k = `${c}::${l}`;
      countByPair.set(k, (countByPair.get(k) ?? 0) + 1);
    }
  }

  const availableLocalities: LocalitySelectorOption[] = allLocRows
    .filter((row) => Boolean(row.city?.slug))
    .map((row) => {
      const cityName = row.city!.name;
      const citySlug = row.city!.slug;
      const activeCount =
        countByPair.get(
          `${cityName.trim().toLowerCase()}::${row.name.trim().toLowerCase()}`
        ) ?? 0;
      return {
        canonicalKey: `${citySlug}/${row.slug}`,
        localityName: row.name,
        localitySlug: row.slug,
        cityName,
        citySlug,
        stateName: row.city!.state?.name ?? "",
        activePropertyCount: activeCount,
      };
    })
    .sort((x, y) => {
      if (y.activePropertyCount !== x.activePropertyCount) {
        return y.activePropertyCount - x.activePropertyCount;
      }
      return x.localityName.localeCompare(y.localityName);
    });

  const missingRequestedKeys: string[] = [];
  if (rawA && !resolvedA) missingRequestedKeys.push(rawA);
  if (rawB && !resolvedB) missingRequestedKeys.push(rawB);

  const duplicateSelection = Boolean(
    resolvedA &&
      resolvedB &&
      resolvedA.locality.id === resolvedB.locality.id
  );

  return {
    localityA: resolvedA ? toComparisonTarget(resolvedA) : null,
    localityB:
      resolvedB && !duplicateSelection ? toComparisonTarget(resolvedB) : null,
    availableLocalities,
    duplicateSelection,
    missingRequestedKeys,
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };
}
