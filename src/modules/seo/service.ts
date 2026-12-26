import { cache } from "react";
import type { Metadata } from "next";
import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import {
  createPublicCachedLoader,
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import { formatIndianPrice } from "@/lib/utils/format";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  buildEditorialArticleJsonLd,
  buildFaqPageJsonLd,
  buildOrganizationAndWebSiteJsonLd,
  buildPropertyListingJsonLd,
  normalizeAbsoluteUrl,
  validateJsonLdDocument,
} from "@/modules/seo/structured-data";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";
import {
  ALLOWED_SEO_TEMPLATE_VARIABLES,
  DEFAULT_SEO_GLOBAL_CONFIG,
  isProtectedRoutePath,
  isSafeInternalOrCanonicalUrl,
  seoGlobalConfigSchema,
  seoLocationMetadataSchema,
  seoRedirectInputSchema,
  type SeoGlobalConfigInput,
  type SeoLocationMetadataInput,
} from "@/validations/seo";

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function assertAdminSeoAccess(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (
    !actor.roles.includes("SUPER_ADMIN") &&
    !hasPermission(actor, "admin:access_dashboard") &&
    !hasPermission(actor, "admin:manage_cms_content") &&
    !hasPermission(actor, "admin:manage_cms_settings")
  ) {
    throw new AuthorizationError(
      "Admin privileges required to manage SEO configuration.",
      403,
      "FORBIDDEN"
    );
  }
  return actor;
}

/**
 * Safely interpolates `{{var}}` and `{var}` tokens in SEO title/description templates.
 * Never executes arbitrary expressions; strips unresolved tokens and normalizes spaces.
 */
export function interpolateSeoTemplateSafe(
  template: string | null | undefined,
  variables: Record<string, string | number | null | undefined>
): string {
  if (!template) return "";
  const replaced = template
    .replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
      const val = variables[key];
      return val !== null && val !== undefined ? String(val) : "";
    })
    .replace(/\{\s*([a-zA-Z0-9_]+)\s*\}/g, (_match, key: string) => {
      const val = variables[key];
      return val !== null && val !== undefined ? String(val) : "";
    });

  return replaced
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/^[,|•·\s]+|[,|•·\s]+$/g, "")
    .trim();
}

export function isStagingNoindexEnvironment(config?: SeoGlobalConfigInput): boolean {
  if (process.env.SEO_FORCE_NOINDEX === "true") return true;
  if (config && !config.allowSearchIndexing) return true;
  const appEnv = (process.env.NEXT_PUBLIC_APP_ENV ?? "").toLowerCase();
  if (
    (appEnv === "staging" || appEnv === "preview") &&
    (config?.noindexStagingAndDemo ?? true)
  ) {
    return true;
  }
  return false;
}

async function fetchPublishedSeoGlobalConfigUncached(): Promise<SeoGlobalConfigInput> {
  if (!isDatabaseConfigured() || typeof prisma.seoGlobalConfig?.findUnique !== "function") {
    return DEFAULT_SEO_GLOBAL_CONFIG;
  }

  try {
    const row = await prisma.seoGlobalConfig.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_SEO_GLOBAL_CONFIG;

    const socialProfiles = Array.isArray(row.socialProfiles)
      ? row.socialProfiles.filter((item): item is string => typeof item === "string")
      : [];

    return {
      siteName: row.siteName,
      defaultTitleTemplate: row.defaultTitleTemplate,
      defaultMetaDescription: row.defaultMetaDescription,
      canonicalDomain: row.canonicalDomain,
      defaultOgImageUrl: row.defaultOgImageUrl,
      twitterHandle: row.twitterHandle,
      organizationLegalName: row.organizationLegalName,
      organizationLogoUrl: row.organizationLogoUrl,
      organizationContactEmail: row.organizationContactEmail,
      organizationSupportPhone: row.organizationSupportPhone,
      socialProfiles,
      allowSearchIndexing: row.allowSearchIndexing,
      noindexStagingAndDemo: row.noindexStagingAndDemo,
      excludeDemoPropertiesFromSitemap: row.excludeDemoPropertiesFromSitemap,
      minInventoryForLocationIndex: row.minInventoryForLocationIndex,
      propertyTitleTemplate: row.propertyTitleTemplate,
      propertyDescriptionTemplate: row.propertyDescriptionTemplate,
      categoryTitleTemplate: row.categoryTitleTemplate,
      categoryDescriptionTemplate: row.categoryDescriptionTemplate,
      cityTitleTemplate: row.cityTitleTemplate,
      cityDescriptionTemplate: row.cityDescriptionTemplate,
      localityTitleTemplate: row.localityTitleTemplate,
      localityDescriptionTemplate: row.localityDescriptionTemplate,
    };
  } catch {
    return DEFAULT_SEO_GLOBAL_CONFIG;
  }
}

const loadPublishedSeoGlobalConfigCached = createPublicCachedLoader(
  fetchPublishedSeoGlobalConfigUncached,
  ["seo:global-config:v1"],
  {
    tags: [PUBLIC_CACHE_TAGS.SEO_CONFIG],
    revalidateSeconds: 120,
  }
);

export const getPublishedSeoGlobalConfig =
  typeof cache === "function"
    ? cache(loadPublishedSeoGlobalConfigCached)
    : loadPublishedSeoGlobalConfigCached;

export interface PublishedSeoLocationDto {
  id: string;
  targetType: "CITY" | "SEARCH_REGION" | "LOCALITY" | "CATEGORY";
  targetSlug: string;
  targetLabel: string;
  seoTitle: string | null;
  metaDescription: string | null;
  h1Heading: string | null;
  introContent: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  faqs: Array<{ question: string; answer: string }>;
  relatedLinks: Array<{ label: string; href: string }>;
  isIndexable: boolean;
  publishedVersion: number;
}

const DEFAULT_SEO_LOCATION_ENTRIES: ReadonlyArray<SeoLocationMetadataInput> = [
  {
    targetType: "CITY",
    targetSlug: "gurugram",
    targetLabel: "Gurugram",
    seoTitle: "Properties for Sale & Rent in Gurugram | property25",
    metaDescription:
      "Explore RERA-registered apartments, luxury builder floors, villas, and Grade-A commercial offices in Gurugram across Golf Course Road, Dwarka Expressway, and Sohna Road.",
    h1Heading: "Verified Properties in Gurugram",
    introContent:
      "Gurugram is one of India's premier residential and corporate real estate corridors, spanning established golf-course micro-markets, rapid metro-connected sectors, and emerging expressway townships.",
    featuredImageUrl: "/images/cities/gurugram.jpg",
    featuredImageAlt: "Gurugram Cyber City and Golf Course Road skyline",
    faqs: [
      {
        question: "Which corridors in Gurugram have the highest residential demand?",
        answer:
          "Golf Course Road, Golf Course Extension Road, Dwarka Expressway, and New Gurugram sectors consistently attract end-user and institutional demand.",
      },
      {
        question: "Are RERA registration details shown on Gurugram listings?",
        answer:
          "Yes, every eligible project and builder listing on property25 displays its recorded Haryana RERA registration number when provided by the advertiser.",
      },
    ],
    relatedLinks: [
      { label: "Buy Residential in Gurugram", href: "/properties?purpose=buy&category=residential&city=gurugram" },
      { label: "Rent Apartments in Gurugram", href: "/properties?purpose=rent&category=residential&city=gurugram" },
      { label: "Commercial Offices in Gurugram", href: "/properties?purpose=lease&category=commercial&city=gurugram" },
    ],
    isIndexable: true,
  },
  {
    targetType: "CITY",
    targetSlug: "mumbai",
    targetLabel: "Mumbai",
    seoTitle: "Properties for Sale & Rent in Mumbai | property25",
    metaDescription:
      "Browse sea-facing apartments, luxury residences, rental flats, and commercial workspaces across Worli, Bandra West, Powai, Andheri, and BKC in Mumbai.",
    h1Heading: "Verified Properties in Mumbai",
    introContent:
      "Mumbai's real estate market spans heritage South Mumbai precincts, western suburban coastal hubs, and eastern IT-connected residential enclaves.",
    featuredImageUrl: "/images/cities/mumbai.jpg",
    featuredImageAlt: "Mumbai coastal skyline at golden hour",
    faqs: [
      {
        question: "How is property area reported for Mumbai apartments?",
        answer:
          "property25 highlights RERA carpet area alongside built-up and super built-up measurements for transparent comparison across Mumbai micro-markets.",
      },
    ],
    relatedLinks: [
      { label: "Buy Apartments in Mumbai", href: "/properties?purpose=buy&category=residential&city=mumbai" },
      { label: "Rent Flats in Mumbai", href: "/properties?purpose=rent&category=residential&city=mumbai" },
    ],
    isIndexable: true,
  },
  {
    targetType: "CITY",
    targetSlug: "bengaluru",
    targetLabel: "Bengaluru",
    seoTitle: "Properties for Sale & Rent in Bengaluru | property25",
    metaDescription:
      "Find residential apartments, gated villas, plots, and tech-corridor commercial offices in Bengaluru across Whitefield, Indiranagar, Sarjapur Road, and North Bengaluru.",
    h1Heading: "Verified Properties in Bengaluru",
    introContent:
      "Bengaluru combines tree-lined central neighborhoods with high-growth IT corridors in Whitefield, Outer Ring Road, Electronic City, and Hebbal.",
    featuredImageUrl: "/images/cities/bengaluru.jpg",
    featuredImageAlt: "Bengaluru modern residential boulevard",
    faqs: [],
    relatedLinks: [
      { label: "Buy Residential in Bengaluru", href: "/properties?purpose=buy&category=residential&city=bengaluru" },
      { label: "Rent Homes in Bengaluru", href: "/properties?purpose=rent&category=residential&city=bengaluru" },
    ],
    isIndexable: true,
  },
  {
    targetType: "CITY",
    targetSlug: "noida",
    targetLabel: "Noida",
    seoTitle: "Properties for Sale & Rent in Noida | property25",
    metaDescription:
      "Discover expressway-connected apartments, independent floors, residential plots, and IT office spaces across Noida Sector 150, Sector 62, and Noida-Greater Noida Expressway.",
    h1Heading: "Verified Properties in Noida",
    introContent:
      "Noida offers planned sector infrastructure, wide green belts, and direct metro and expressway connectivity across NCR.",
    featuredImageUrl: "/images/cities/noida.jpg",
    featuredImageAlt: "Noida Expressway residential towers",
    faqs: [],
    relatedLinks: [
      { label: "Buy Properties in Noida", href: "/properties?purpose=buy&category=residential&city=noida" },
      { label: "Rent Apartments in Noida", href: "/properties?purpose=rent&category=residential&city=noida" },
    ],
    isIndexable: true,
  },
  {
    targetType: "CATEGORY",
    targetSlug: "residential",
    targetLabel: "Residential Properties",
    seoTitle: "Residential Apartments, Villas & Builder Floors in India | property25",
    metaDescription:
      "Search residential apartments, independent houses, villas, penthouses, and studio homes for sale and rent across major Indian cities on property25.",
    h1Heading: "Residential Properties Across India",
    introContent:
      "Compare residential homes by RERA carpet area, BHK configuration, furnishing status, floor level, and possession timeline.",
    featuredImageUrl: "/images/categories/residential-apartments.jpg",
    featuredImageAlt: "Contemporary residential apartment complex",
    faqs: [],
    relatedLinks: [
      { label: "Residential for Sale", href: "/properties?purpose=buy&category=residential" },
      { label: "Residential for Rent", href: "/properties?purpose=rent&category=residential" },
    ],
    isIndexable: true,
  },
  {
    targetType: "CATEGORY",
    targetSlug: "commercial",
    targetLabel: "Commercial Real Estate",
    seoTitle: "Commercial Office Spaces, Retail Shops & Warehouses | property25",
    metaDescription:
      "Explore Grade-A commercial offices, high-street retail shops, showrooms, and logistics warehouses for lease and sale across India's business districts.",
    h1Heading: "Commercial Offices, Retail & Industrial Spaces",
    introContent:
      "Evaluate commercial properties with workstation capacity, cabin counts, floor loading, power backup, and lease terms.",
    featuredImageUrl: "/images/categories/commercial-offices.jpg",
    featuredImageAlt: "Modern Grade-A commercial office tower",
    faqs: [],
    relatedLinks: [
      { label: "Lease Commercial Office", href: "/properties?purpose=lease&category=commercial" },
      { label: "Buy Commercial Property", href: "/properties?purpose=buy&category=commercial" },
    ],
    isIndexable: true,
  },
];

export async function ensureDefaultSeoMetadataSeeded(): Promise<void> {
  if (!isDatabaseConfigured() || typeof prisma.seoGlobalConfig?.upsert !== "function") {
    return;
  }

  try {
    await prisma.seoGlobalConfig.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        siteName: DEFAULT_SEO_GLOBAL_CONFIG.siteName,
        defaultTitleTemplate: DEFAULT_SEO_GLOBAL_CONFIG.defaultTitleTemplate,
        defaultMetaDescription: DEFAULT_SEO_GLOBAL_CONFIG.defaultMetaDescription,
        canonicalDomain: DEFAULT_SEO_GLOBAL_CONFIG.canonicalDomain,
        defaultOgImageUrl: DEFAULT_SEO_GLOBAL_CONFIG.defaultOgImageUrl,
        twitterHandle: DEFAULT_SEO_GLOBAL_CONFIG.twitterHandle,
        organizationLegalName: DEFAULT_SEO_GLOBAL_CONFIG.organizationLegalName,
        organizationLogoUrl: DEFAULT_SEO_GLOBAL_CONFIG.organizationLogoUrl,
        organizationContactEmail: DEFAULT_SEO_GLOBAL_CONFIG.organizationContactEmail,
        organizationSupportPhone: DEFAULT_SEO_GLOBAL_CONFIG.organizationSupportPhone,
        socialProfiles: toJson(DEFAULT_SEO_GLOBAL_CONFIG.socialProfiles),
        allowSearchIndexing: DEFAULT_SEO_GLOBAL_CONFIG.allowSearchIndexing,
        noindexStagingAndDemo: DEFAULT_SEO_GLOBAL_CONFIG.noindexStagingAndDemo,
        excludeDemoPropertiesFromSitemap:
          DEFAULT_SEO_GLOBAL_CONFIG.excludeDemoPropertiesFromSitemap,
        minInventoryForLocationIndex: DEFAULT_SEO_GLOBAL_CONFIG.minInventoryForLocationIndex,
        propertyTitleTemplate: DEFAULT_SEO_GLOBAL_CONFIG.propertyTitleTemplate,
        propertyDescriptionTemplate: DEFAULT_SEO_GLOBAL_CONFIG.propertyDescriptionTemplate,
        categoryTitleTemplate: DEFAULT_SEO_GLOBAL_CONFIG.categoryTitleTemplate,
        categoryDescriptionTemplate: DEFAULT_SEO_GLOBAL_CONFIG.categoryDescriptionTemplate,
        cityTitleTemplate: DEFAULT_SEO_GLOBAL_CONFIG.cityTitleTemplate,
        cityDescriptionTemplate: DEFAULT_SEO_GLOBAL_CONFIG.cityDescriptionTemplate,
        localityTitleTemplate: DEFAULT_SEO_GLOBAL_CONFIG.localityTitleTemplate,
        localityDescriptionTemplate: DEFAULT_SEO_GLOBAL_CONFIG.localityDescriptionTemplate,
      },
    });

    for (const item of DEFAULT_SEO_LOCATION_ENTRIES) {
      await prisma.seoLocationMetadata.upsert({
        where: {
          targetType_targetSlug: {
            targetType: item.targetType,
            targetSlug: item.targetSlug,
          },
        },
        update: {},
        create: {
          targetType: item.targetType,
          targetSlug: item.targetSlug,
          targetLabel: item.targetLabel,
          seoTitle: item.seoTitle ?? null,
          metaDescription: item.metaDescription ?? null,
          h1Heading: item.h1Heading ?? null,
          introContent: item.introContent ?? null,
          featuredImageUrl: item.featuredImageUrl ?? null,
          featuredImageAlt: item.featuredImageAlt ?? null,
          faqsJson: toJson(item.faqs ?? []),
          relatedLinksJson: toJson(item.relatedLinks ?? []),
          isIndexable: item.isIndexable,
          status: "PUBLISHED",
        },
      });
    }
  } catch {
    // Ignore seed errors on read-only replicas
  }
}

async function fetchPublishedSeoLocationUncached(
  targetType: "CITY" | "SEARCH_REGION" | "LOCALITY" | "CATEGORY",
  targetSlug: string
): Promise<PublishedSeoLocationDto | null> {
  const normalizedSlug = targetSlug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  const mapFallback = () => {
    const found = DEFAULT_SEO_LOCATION_ENTRIES.find(
      (e) => e.targetType === targetType && e.targetSlug === normalizedSlug
    );
    if (!found) return null;
    return {
      id: `fallback-${targetType.toLowerCase()}-${normalizedSlug}`,
      targetType: found.targetType,
      targetSlug: found.targetSlug,
      targetLabel: found.targetLabel,
      seoTitle: found.seoTitle ?? null,
      metaDescription: found.metaDescription ?? null,
      h1Heading: found.h1Heading ?? null,
      introContent: found.introContent ?? null,
      featuredImageUrl: found.featuredImageUrl ?? null,
      featuredImageAlt: found.featuredImageAlt ?? null,
      faqs: found.faqs ?? [],
      relatedLinks: found.relatedLinks ?? [],
      isIndexable: found.isIndexable,
      publishedVersion: 1,
    };
  };

  if (!isDatabaseConfigured() || typeof prisma.seoLocationMetadata?.findUnique !== "function") {
    return mapFallback();
  }

  try {
    const row = await prisma.seoLocationMetadata.findUnique({
      where: {
        targetType_targetSlug: {
          targetType,
          targetSlug: normalizedSlug,
        },
      },
    });
    if (!row || row.status !== "PUBLISHED") {
      return mapFallback();
    }
    return {
      id: row.id,
      targetType: row.targetType as PublishedSeoLocationDto["targetType"],
      targetSlug: row.targetSlug,
      targetLabel: row.targetLabel,
      seoTitle: row.seoTitle,
      metaDescription: row.metaDescription,
      h1Heading: row.h1Heading,
      introContent: row.introContent,
      featuredImageUrl: row.featuredImageUrl,
      featuredImageAlt: row.featuredImageAlt,
      faqs: Array.isArray(row.faqsJson)
        ? (row.faqsJson as Array<{ question: string; answer: string }>)
        : [],
      relatedLinks: Array.isArray(row.relatedLinksJson)
        ? (row.relatedLinksJson as Array<{ label: string; href: string }>)
        : [],
      isIndexable: row.isIndexable,
      publishedVersion: row.publishedVersion,
    };
  } catch {
    return mapFallback();
  }
}

export const getPublishedSeoLocationMetadata = createPublicCachedLoader(
  fetchPublishedSeoLocationUncached,
  ["seo:location-metadata:v1"],
  {
    tags: [PUBLIC_CACHE_TAGS.SEO_LOCATIONS, PUBLIC_CACHE_TAGS.SEO_CONFIG],
    revalidateSeconds: 120,
  }
);

/**
 * Determines canonical URL and robots indexability for query-string-driven search pages
 * (`/properties?...` and `/search?intent=...`) to prevent faceted filter index bloat.
 */
export function computeSearchRobotsAndCanonical(params: {
  basePath: "/properties" | "/search";
  intent?: string | null;
  purpose?: string | null;
  category?: string | null;
  type?: string | null;
  city?: string | null;
  region?: string | null;
  localities?: readonly string[];
  subLocality?: string | null;
  hasFacetedFilters: boolean;
  page?: number;
  sortBy?: string | null;
  totalCount: number;
  minInventoryThreshold?: number;
  allowSearchIndexing?: boolean;
}): {
  shouldIndex: boolean;
  follow: boolean;
  canonicalPath: string;
  indexabilityReason: string;
} {
  const minInventory = params.minInventoryThreshold ?? 1;
  const allowGlobal = params.allowSearchIndexing ?? true;

  // Build normalized canonical path preserving only core landing dimensions
  // (intent or purpose + category + type + city/region + single locality)
  const canonicalSearch = new URLSearchParams();
  if (params.basePath === "/search") {
    const cleanIntent = (params.intent || "buy").toLowerCase();
    canonicalSearch.set("intent", cleanIntent);
    if (params.city && params.city !== "ALL_INDIA") {
      canonicalSearch.set("city", params.city.trim());
    }
  } else {
    if (params.purpose) {
      canonicalSearch.set("purpose", params.purpose.toLowerCase());
    }
    if (params.category) {
      canonicalSearch.set("category", params.category.toLowerCase());
    }
    if (params.type) {
      canonicalSearch.set("type", params.type.toLowerCase());
    }
    if (params.city) {
      canonicalSearch.set("city", params.city.toLowerCase());
    } else if (params.region) {
      canonicalSearch.set("region", params.region.toLowerCase());
    }
    if (params.localities && params.localities.length === 1 && params.localities[0]) {
      canonicalSearch.set("locality", params.localities[0]);
    }
  }

  const qs = canonicalSearch.toString();
  const canonicalPath = qs ? `${params.basePath}?${qs}` : params.basePath;

  if (!allowGlobal || isStagingNoindexEnvironment()) {
    return {
      shouldIndex: false,
      follow: false,
      canonicalPath,
      indexabilityReason: "Global search indexing disabled or staging noindex active.",
    };
  }

  if (params.page && params.page > 1) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: "Paginated search result page (page > 1) normalized to canonical landing page.",
    };
  }

  if (
    params.sortBy &&
    params.sortBy !== "RELEVANCE" &&
    params.sortBy !== "relevance"
  ) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: "Non-default sort order applied.",
    };
  }

  if (params.hasFacetedFilters) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: "Faceted filter combination (price, BHK, furnishing, amenities, or keyword) excluded from indexing.",
    };
  }

  if (params.localities && params.localities.length > 1) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: "Multi-locality filter combination excluded from indexing.",
    };
  }

  if (params.subLocality) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: "Micro-locality filter normalized to parent city/category canonical.",
    };
  }

  if (params.totalCount < minInventory) {
    return {
      shouldIndex: false,
      follow: true,
      canonicalPath,
      indexabilityReason: `Insufficient active inventory (${params.totalCount} < ${minInventory}) — prevented thin/empty doorway indexing.`,
    };
  }

  return {
    shouldIndex: true,
    follow: true,
    canonicalPath,
    indexabilityReason: "Eligible canonical discovery landing page with active inventory.",
  };
}

/**
 * Generates dynamic Next.js Metadata for an eligible published property detail page
 * (or noindex metadata for authorized draft previews).
 */
export async function resolvePropertyDetailSeoMetadata(params: {
  property: Pick<
    PropertyDetailDto,
    | "slug"
    | "referenceCode"
    | "title"
    | "description"
    | "transactionType"
    | "category"
    | "propertyType"
    | "categoryName"
    | "propertyTypeName"
    | "listingPurposeCode"
    | "status"
    | "isPreviewMode"
    | "price"
    | "bedrooms"
    | "location"
    | "categorizedMedia"
  >;
  cmsTitleTemplate?: string | null;
  cmsDescriptionTemplate?: string | null;
  cmsDefaultOgImageUrl?: string | null;
}): Promise<Metadata> {
  const { property } = params;
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(/\/+$/, "");

  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const cleanPurposeLabel = purposeLabel.replace(/^For\s+/i, "");
  const priceLabel = formatIndianPrice(property.price).compactFormatted;
  const bhkLabel =
    typeof property.bedrooms === "number" && property.bedrooms > 0
      ? `${property.bedrooms} BHK `
      : "";

  const vars = {
    title: property.title,
    pageTitle: property.title,
    siteName: globalSeo.siteName,
    propertyType: typeLabel,
    categoryName: property.categoryName ?? typeLabel,
    purpose: cleanPurposeLabel,
    bhkLabel,
    locality: property.location.locality,
    city: property.location.city,
    state: property.location.state,
    location: `${property.location.locality}, ${property.location.city}`,
    price: priceLabel,
    referenceCode: property.referenceCode,
  };

  const titleTemplate =
    globalSeo.propertyTitleTemplate ||
    params.cmsTitleTemplate ||
    DEFAULT_SEO_GLOBAL_CONFIG.propertyTitleTemplate;
  const descTemplate =
    globalSeo.propertyDescriptionTemplate ||
    params.cmsDescriptionTemplate ||
    DEFAULT_SEO_GLOBAL_CONFIG.propertyDescriptionTemplate;

  const title =
    interpolateSeoTemplateSafe(titleTemplate, vars) ||
    `${bhkLabel}${typeLabel} for ${purposeLabel} in ${property.location.locality}, ${property.location.city} | ${globalSeo.siteName}`;
  const description =
    interpolateSeoTemplateSafe(descTemplate, vars) ||
    property.description.slice(0, 160);

  const primaryPhotoUrl =
    property.categorizedMedia.photos[0]?.url ??
    params.cmsDefaultOgImageUrl ??
    globalSeo.defaultOgImageUrl ??
    "/images/hero/luxury-living-interior.jpg";
  const absoluteOgImage = normalizeAbsoluteUrl(primaryPhotoUrl, baseUrl);
  const canonicalUrl = `${baseUrl}/property/${property.slug}`;

  const isPubliclyIndexable =
    !property.isPreviewMode &&
    property.status === "ACTIVE" &&
    !isStagingNoindexEnvironment(globalSeo);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl },
    robots: isPubliclyIndexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "article",
      images: [{ url: absoluteOgImage, alt: property.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteOgImage],
    },
  };
}

/**
 * Generates dynamic Next.js Metadata for `/properties` advanced discovery & location/category pages.
 */
export async function resolveAdvancedSearchSeoMetadata(params: {
  filters: AdvancedPropertySearchFilters;
  cmsTitleTemplate?: string | null;
  cmsDescriptionTemplate?: string | null;
  cmsOgImageUrl?: string | null;
  totalCount?: number;
}): Promise<Metadata> {
  const { filters } = params;
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(/\/+$/, "");

  const citySlug = filters.city?.trim().toLowerCase() || null;
  const categorySlug = filters.category?.trim().toLowerCase() || null;

  const [citySeo, categorySeo] = await Promise.all([
    citySlug ? getPublishedSeoLocationMetadata("CITY", citySlug) : Promise.resolve(null),
    categorySlug
      ? getPublishedSeoLocationMetadata("CATEGORY", categorySlug)
      : Promise.resolve(null),
  ]);

  const hasFacetedFilters = Boolean(
    filters.q ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.bhk.length > 0 ||
      filters.minArea !== undefined ||
      filters.maxArea !== undefined ||
      filters.furnishing.length > 0 ||
      filters.possession.length > 0 ||
      filters.types.length > 0 ||
      filters.verifiedOnly ||
      filters.featuredOnly ||
      filters.facing.length > 0 ||
      filters.postedBy.length > 0 ||
      filters.age.length > 0 ||
      filters.floor.length > 0 ||
      filters.pgGender ||
      filters.pgSharing.length > 0 ||
      filters.bounds ||
      filters.polygon ||
      filters.radiusKm !== undefined ||
      filters.amenities.length > 0 ||
      Object.keys(filters.dynamic).length > 0
  );

  const indexability = computeSearchRobotsAndCanonical({
    basePath: "/properties",
    purpose: filters.purpose,
    category: filters.category,
    type: filters.type,
    city: filters.city,
    region: filters.region,
    localities: filters.localities,
    subLocality: filters.subLocality,
    hasFacetedFilters,
    page: filters.page,
    sortBy: filters.sort,
    totalCount: params.totalCount ?? 1,
    minInventoryThreshold: globalSeo.minInventoryForLocationIndex,
    allowSearchIndexing:
      globalSeo.allowSearchIndexing &&
      (citySeo ? citySeo.isIndexable : true) &&
      (categorySeo ? categorySeo.isIndexable : true),
  });

  const purposeLabel =
    filters.purpose === "rent"
      ? "Rent"
      : filters.purpose === "lease"
        ? "Commercial Lease"
        : filters.purpose
          ? "Sale"
          : "Sale & Rent";
  const typeLabel =
    filters.type?.replaceAll("-", " ") ||
    categorySeo?.targetLabel ||
    filters.category?.replaceAll("-", " ") ||
    "Properties";
  const cityLabel =
    citySeo?.targetLabel ||
    filters.city ||
    filters.region?.toUpperCase() ||
    "India";
  const localityLabel =
    filters.localities.length === 1 ? filters.localities[0]! : null;

  const vars = {
    siteName: globalSeo.siteName,
    purpose: purposeLabel,
    propertyType: typeLabel,
    categoryName: typeLabel,
    city: cityLabel,
    state: "India",
    locality: localityLabel ?? cityLabel,
    location: localityLabel ? `${localityLabel}, ${cityLabel}` : cityLabel,
  };

  let title: string;
  let description: string;

  if (localityLabel) {
    title = interpolateSeoTemplateSafe(globalSeo.localityTitleTemplate, vars);
    description = interpolateSeoTemplateSafe(globalSeo.localityDescriptionTemplate, vars);
  } else if (citySeo && !filters.type && (!filters.category || filters.category === "residential")) {
    // The stored city title covers every purpose, so a rent or sale search needs its own.
    title = filters.purpose
      ? `Properties for ${purposeLabel} in ${cityLabel} | ${globalSeo.siteName}`
      : citySeo.seoTitle || interpolateSeoTemplateSafe(globalSeo.cityTitleTemplate, vars);
    description =
      citySeo.metaDescription ||
      interpolateSeoTemplateSafe(globalSeo.cityDescriptionTemplate, vars);
  } else if (categorySeo && !citySlug) {
    title =
      categorySeo.seoTitle ||
      interpolateSeoTemplateSafe(globalSeo.categoryTitleTemplate, vars);
    description =
      categorySeo.metaDescription ||
      interpolateSeoTemplateSafe(globalSeo.categoryDescriptionTemplate, vars);
  } else {
    title =
      interpolateSeoTemplateSafe(
        params.cmsTitleTemplate || globalSeo.categoryTitleTemplate,
        vars
      ) || `${typeLabel} for ${purposeLabel} in ${vars.location} | ${globalSeo.siteName}`;
    description =
      interpolateSeoTemplateSafe(
        params.cmsDescriptionTemplate || globalSeo.categoryDescriptionTemplate,
        vars
      ) || globalSeo.defaultMetaDescription;
  }

  const canonicalUrl = normalizeAbsoluteUrl(indexability.canonicalPath, baseUrl);
  const ogImage = normalizeAbsoluteUrl(
    citySeo?.featuredImageUrl ||
      categorySeo?.featuredImageUrl ||
      params.cmsOgImageUrl ||
      globalSeo.defaultOgImageUrl,
    baseUrl
  );

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: indexability.shouldIndex,
      follow: indexability.follow,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

// ============================================================================
// ADMIN SEO MANAGEMENT, REVISIONS, REDIRECTS & TECHNICAL SEO AUDIT
// ============================================================================

export async function getAdminSeoWorkspaceData(actor: AuthorizationActor | null) {
  assertAdminSeoAccess(actor);
  await ensureDefaultSeoMetadataSeeded();

  const globalConfig = await fetchPublishedSeoGlobalConfigUncached();
  if (!isDatabaseConfigured()) {
    return {
      globalConfig,
      globalDraft: null,
      version: 1,
      publishedVersion: 1,
      locations: DEFAULT_SEO_LOCATION_ENTRIES.map((item, idx) => ({
        id: `default-${idx}`,
        ...item,
        status: "PUBLISHED",
        version: 1,
        publishedVersion: 1,
      })),
      redirects: [],
      revisions: [],
      allowedVariables: [...ALLOWED_SEO_TEMPLATE_VARIABLES],
    };
  }

  const [globalRow, locationRows, redirectRows, revisionRows] = await Promise.all([
    prisma.seoGlobalConfig.findUnique({ where: { id: "default" } }),
    prisma.seoLocationMetadata.findMany({
      orderBy: [{ targetType: "asc" }, { targetLabel: "asc" }],
    }),
    prisma.cmsRedirect.findMany({
      orderBy: [{ updatedAt: "desc" }],
      take: 100,
    }),
    prisma.seoConfigRevision.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 25,
    }),
  ]);

  return {
    globalConfig,
    globalDraft: (globalRow?.draftPayload as SeoGlobalConfigInput | null) ?? null,
    version: globalRow?.version ?? 1,
    publishedVersion: globalRow?.publishedVersion ?? 1,
    locations: locationRows.map((r) => ({
      id: r.id,
      targetType: r.targetType as SeoLocationMetadataInput["targetType"],
      targetSlug: r.targetSlug,
      targetLabel: r.targetLabel,
      seoTitle: r.seoTitle,
      metaDescription: r.metaDescription,
      h1Heading: r.h1Heading,
      introContent: r.introContent,
      featuredImageUrl: r.featuredImageUrl,
      featuredImageAlt: r.featuredImageAlt,
      faqs: Array.isArray(r.faqsJson)
        ? (r.faqsJson as Array<{ question: string; answer: string }>)
        : [],
      relatedLinks: Array.isArray(r.relatedLinksJson)
        ? (r.relatedLinksJson as Array<{ label: string; href: string }>)
        : [],
      isIndexable: r.isIndexable,
      status: r.status,
      version: r.version,
      publishedVersion: r.publishedVersion,
    })),
    redirects: redirectRows.map((r) => ({
      id: r.id,
      sourcePath: r.sourcePath,
      destinationPath: r.destinationPath,
      statusCode: r.statusCode,
      isActive: r.isActive,
      reason: r.reason,
      updatedAt: r.updatedAt.toISOString(),
    })),
    revisions: revisionRows.map((rev) => ({
      id: rev.id,
      scopeType: rev.scopeType,
      scopeKey: rev.scopeKey,
      version: rev.version,
      event: rev.event,
      changeNote: rev.changeNote,
      createdAt: rev.createdAt.toISOString(),
    })),
    allowedVariables: [...ALLOWED_SEO_TEMPLATE_VARIABLES],
  };
}

export async function saveSeoGlobalConfigDraft(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  changeNote?: string
) {
  const checkedActor = assertAdminSeoAccess(actor);
  const input = seoGlobalConfigSchema.parse(rawInput);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  await ensureDefaultSeoMetadataSeeded();
  const existing = await prisma.seoGlobalConfig.findUnique({
    where: { id: "default" },
  });
  const nextVersion = (existing?.version ?? 1) + 1;

  await prisma.$transaction(async (tx) => {
    await tx.seoGlobalConfig.update({
      where: { id: "default" },
      data: {
        draftPayload: toJson(input),
        version: nextVersion,
        updatedById: checkedActor.userId,
      },
    });
    await tx.seoConfigRevision.create({
      data: {
        scopeType: "GLOBAL",
        scopeKey: "default",
        version: nextVersion,
        event: "DRAFT_SAVED",
        snapshot: toJson(input),
        changeNote: changeNote ?? "Saved SEO global draft",
        createdById: checkedActor.userId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: checkedActor.userId!,
        action: "admin.seo.global_draft_saved",
        entityType: "SeoGlobalConfig",
        entityId: "default",
        nextState: toJson(input),
      },
    });
  });

  return { version: nextVersion, draft: input };
}

export async function publishSeoGlobalConfig(
  actor: AuthorizationActor | null,
  rawInput?: unknown,
  changeNote?: string
) {
  const checkedActor = assertAdminSeoAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  await ensureDefaultSeoMetadataSeeded();
  const existing = await prisma.seoGlobalConfig.findUnique({
    where: { id: "default" },
  });
  if (!existing) {
    throw new PropertyNotFoundError("SEO global config record not found.");
  }

  const payload = rawInput
    ? seoGlobalConfigSchema.parse(rawInput)
    : existing.draftPayload
      ? seoGlobalConfigSchema.parse(existing.draftPayload)
      : await fetchPublishedSeoGlobalConfigUncached();

  const nextVersion = existing.version + 1;

  await prisma.$transaction(async (tx) => {
    await tx.seoGlobalConfig.update({
      where: { id: "default" },
      data: {
        siteName: payload.siteName,
        defaultTitleTemplate: payload.defaultTitleTemplate,
        defaultMetaDescription: payload.defaultMetaDescription,
        canonicalDomain: payload.canonicalDomain,
        defaultOgImageUrl: payload.defaultOgImageUrl,
        twitterHandle: payload.twitterHandle ?? null,
        organizationLegalName: payload.organizationLegalName,
        organizationLogoUrl: payload.organizationLogoUrl,
        organizationContactEmail: payload.organizationContactEmail,
        organizationSupportPhone: payload.organizationSupportPhone,
        socialProfiles: toJson(payload.socialProfiles),
        allowSearchIndexing: payload.allowSearchIndexing,
        noindexStagingAndDemo: payload.noindexStagingAndDemo,
        excludeDemoPropertiesFromSitemap: payload.excludeDemoPropertiesFromSitemap,
        minInventoryForLocationIndex: payload.minInventoryForLocationIndex,
        propertyTitleTemplate: payload.propertyTitleTemplate,
        propertyDescriptionTemplate: payload.propertyDescriptionTemplate,
        categoryTitleTemplate: payload.categoryTitleTemplate,
        categoryDescriptionTemplate: payload.categoryDescriptionTemplate,
        cityTitleTemplate: payload.cityTitleTemplate,
        cityDescriptionTemplate: payload.cityDescriptionTemplate,
        localityTitleTemplate: payload.localityTitleTemplate,
        localityDescriptionTemplate: payload.localityDescriptionTemplate,
        draftPayload: toJson(payload),
        version: nextVersion,
        publishedVersion: nextVersion,
        publishedAt: new Date(),
        updatedById: checkedActor.userId,
      },
    });
    await tx.seoConfigRevision.create({
      data: {
        scopeType: "GLOBAL",
        scopeKey: "default",
        version: nextVersion,
        event: "PUBLISHED",
        snapshot: toJson(payload),
        changeNote: changeNote ?? "Published SEO global configuration",
        createdById: checkedActor.userId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: checkedActor.userId!,
        action: "admin.seo.global_published",
        entityType: "SeoGlobalConfig",
        entityId: "default",
        nextState: toJson(payload),
      },
    });
  });

  invalidatePublicMarketplaceCache({
    tags: [
      PUBLIC_CACHE_TAGS.SEO_CONFIG,
      PUBLIC_CACHE_TAGS.SEO_LOCATIONS,
      PUBLIC_CACHE_TAGS.CMS_SETTINGS,
    ],
    paths: ["/", "/properties", "/search", "/sitemap.xml", "/robots.txt"],
  });

  return { version: nextVersion, publishedVersion: nextVersion, config: payload };
}

export async function restoreSeoGlobalRevision(
  actor: AuthorizationActor | null,
  revisionId: string
) {
  const checkedActor = assertAdminSeoAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  const rev = await prisma.seoConfigRevision.findUnique({
    where: { id: revisionId },
  });
  if (!rev || rev.scopeType !== "GLOBAL") {
    throw new PropertyNotFoundError("SEO configuration revision not found.");
  }

  const snapshot = seoGlobalConfigSchema.parse(rev.snapshot);
  return publishSeoGlobalConfig(
    checkedActor,
    snapshot,
    `Restored from revision v${rev.version}`
  );
}

export async function upsertSeoLocationMetadata(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  publishImmediately = true
) {
  const checkedActor = assertAdminSeoAccess(actor);
  const input = seoLocationMetadataSchema.parse(rawInput);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  const existing = await prisma.seoLocationMetadata.findUnique({
    where: {
      targetType_targetSlug: {
        targetType: input.targetType,
        targetSlug: input.targetSlug,
      },
    },
  });

  const nextVersion = (existing?.version ?? 0) + 1;

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.seoLocationMetadata.upsert({
      where: {
        targetType_targetSlug: {
          targetType: input.targetType,
          targetSlug: input.targetSlug,
        },
      },
      create: {
        targetType: input.targetType,
        targetSlug: input.targetSlug,
        targetLabel: input.targetLabel,
        seoTitle: input.seoTitle ?? null,
        metaDescription: input.metaDescription ?? null,
        h1Heading: input.h1Heading ?? null,
        introContent: input.introContent ?? null,
        featuredImageUrl: input.featuredImageUrl ?? null,
        featuredImageAlt: input.featuredImageAlt ?? null,
        faqsJson: toJson(input.faqs ?? []),
        relatedLinksJson: toJson(input.relatedLinks ?? []),
        isIndexable: input.isIndexable,
        status: publishImmediately ? "PUBLISHED" : "DRAFT",
        draftPayload: toJson(input),
        version: 1,
        publishedVersion: publishImmediately ? 1 : 0,
        publishedAt: new Date(),
        updatedById: checkedActor.userId,
      },
      update: {
        targetLabel: input.targetLabel,
        ...(publishImmediately
          ? {
              seoTitle: input.seoTitle ?? null,
              metaDescription: input.metaDescription ?? null,
              h1Heading: input.h1Heading ?? null,
              introContent: input.introContent ?? null,
              featuredImageUrl: input.featuredImageUrl ?? null,
              featuredImageAlt: input.featuredImageAlt ?? null,
              faqsJson: toJson(input.faqs ?? []),
              relatedLinksJson: toJson(input.relatedLinks ?? []),
              isIndexable: input.isIndexable,
              status: "PUBLISHED",
              publishedVersion: nextVersion,
              publishedAt: new Date(),
            }
          : {}),
        draftPayload: toJson(input),
        version: nextVersion,
        updatedById: checkedActor.userId,
      },
    });

    await tx.seoConfigRevision.create({
      data: {
        scopeType: input.targetType,
        scopeKey: input.targetSlug,
        version: nextVersion,
        event: publishImmediately ? "PUBLISHED" : "DRAFT_SAVED",
        snapshot: toJson(input),
        changeNote: `${publishImmediately ? "Published" : "Saved draft for"} ${input.targetType} ${input.targetSlug}`,
        createdById: checkedActor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: checkedActor.userId!,
        action: publishImmediately
          ? "admin.seo.location_published"
          : "admin.seo.location_draft_saved",
        entityType: "SeoLocationMetadata",
        entityId: row.id,
        nextState: toJson(input),
      },
    });

    return row;
  });

  if (publishImmediately) {
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.SEO_LOCATIONS, PUBLIC_CACHE_TAGS.SEO_CONFIG],
      paths: ["/properties", "/search", "/sitemap.xml"],
    });
  }

  return saved;
}

/**
 * Validates and persists a safe redirect rule while preventing self-loops,
 * multi-hop redirect cycles (A -> B -> A), external open redirects, and protected-route overrides.
 */
export async function upsertSafeSeoRedirect(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const checkedActor = assertAdminSeoAccess(actor);
  const input = seoRedirectInputSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  const existingRedirects = await prisma.cmsRedirect.findMany({
    where: { isActive: true },
    select: { sourcePath: true, destinationPath: true },
  });

  const redirectGraph = new Map<string, string>();
  for (const r of existingRedirects) {
    redirectGraph.set(r.sourcePath.toLowerCase(), r.destinationPath.toLowerCase());
  }
  redirectGraph.set(
    input.sourcePath.toLowerCase(),
    input.destinationPath.toLowerCase()
  );

  // Detect any cycle reachable from input.sourcePath
  const visited = new Set<string>();
  let cursor: string | undefined = input.sourcePath.toLowerCase();
  let hops = 0;
  while (cursor && redirectGraph.has(cursor)) {
    if (visited.has(cursor)) {
      throw new PropertyConflictError(
        `Redirect cycle detected involving "${input.sourcePath}" -> "${input.destinationPath}".`
      );
    }
    visited.add(cursor);
    cursor = redirectGraph.get(cursor);
    hops += 1;
    if (hops > 5) {
      throw new PropertyValidationError(
        "Redirect chain exceeds maximum allowed depth of 5 hops."
      );
    }
  }

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.cmsRedirect.upsert({
      where: { sourcePath: input.sourcePath },
      create: {
        sourcePath: input.sourcePath,
        destinationPath: input.destinationPath,
        statusCode: input.statusCode,
        isActive: input.isActive,
        reason: input.reason ?? null,
        createdById: checkedActor.userId,
      },
      update: {
        destinationPath: input.destinationPath,
        statusCode: input.statusCode,
        isActive: input.isActive,
        reason: input.reason ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: checkedActor.userId!,
        action: "admin.seo.redirect_upserted",
        entityType: "CmsRedirect",
        entityId: row.id,
        nextState: toJson(input),
      },
    });

    return row;
  });

  return saved;
}

/**
 * Runs a real, database-backed Technical SEO Audit for `/admin/seo`.
 * Never fabricates Google rankings or fake SEO scores; reports real database findings.
 */
export async function runTechnicalSeoAudit(actor: AuthorizationActor | null) {
  assertAdminSeoAccess(actor);
  await ensureDefaultSeoMetadataSeeded();

  const globalConfig = await fetchPublishedSeoGlobalConfigUncached();
  const gscConfigured = Boolean(process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim());

  if (!isDatabaseConfigured()) {
    return {
      generatedAt: new Date().toISOString(),
      gscStatus: {
        connected: false,
        siteUrl: null,
        guidance:
          "Google Search Console API credentials are not configured in .env. Internal technical SEO checks are active below.",
      },
      summary: {
        publishedCmsPagesCount: 0,
        cmsPagesMissingSeoDescription: 0,
        cmsPagesMissingCanonical: 0,
        activePropertiesCount: 0,
        demoPropertiesCount: 0,
        propertyImagesMissingAltCount: 0,
        publishedArticlesCount: 0,
        articlesMissingSeoDescription: 0,
        activeRedirectsCount: 0,
        brokenOrCyclicRedirectsCount: 0,
        duplicateTitlesCount: 0,
        locationSeoPublishedCount: 0,
      },
      structuredDataValidation: [],
      issues: [],
    };
  }

  const [
    cmsPages,
    activeProperties,
    propertyMediaMissingAlt,
    publishedArticles,
    redirects,
    locationSeoRows,
  ] = await Promise.all([
    prisma.cmsPage.findMany({
      where: { status: "PUBLISHED" },
      take: 300,
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        noIndex: true,
      },
    }),
    prisma.property.findMany({
      where: { status: "ACTIVE", deletedAt: null },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        price: true,
        bedrooms: true,
        bathrooms: true,
        carpetAreaSqft: true,
        publishedAt: true,
        updatedAt: true,
        location: {
          select: { locality: true, city: true, state: true, pincode: true },
        },
        owner: {
          select: { email: true },
        },
      },
      take: 200,
    }),
    prisma.propertyMedia.count({
      where: {
        mediaType: "IMAGE",
        moderationStatus: "APPROVED",
        OR: [{ altText: null }, { altText: "" }],
        property: { status: "ACTIVE", deletedAt: null },
      },
    }),
    prisma.editorialArticle.findMany({
      where: { status: "PUBLISHED" },
      take: 300,
      select: {
        id: true,
        slug: true,
        contentType: true,
        title: true,
        excerpt: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        publishedAt: true,
        updatedAt: true,
      },
    }),
    prisma.cmsRedirect.findMany({ take: 500 }),
    prisma.seoLocationMetadata.findMany({
      where: { status: "PUBLISHED" },
      take: 300,
    }),
  ]);

  const issues: Array<{
    severity: "WARNING" | "INFO";
    category: string;
    entity: string;
    message: string;
  }> = [];

  let cmsPagesMissingSeoDescription = 0;
  let cmsPagesMissingCanonical = 0;
  const seenTitles = new Map<string, string>();
  let duplicateTitlesCount = 0;

  for (const p of cmsPages) {
    const effectiveTitle = (p.seoTitle || p.title).trim().toLowerCase();
    if (seenTitles.has(effectiveTitle)) {
      duplicateTitlesCount += 1;
      issues.push({
        severity: "WARNING",
        category: "Duplicate Title",
        entity: `/${p.slug}`,
        message: `Shares SEO title "${p.seoTitle || p.title}" with ${seenTitles.get(effectiveTitle)}.`,
      });
    } else {
      seenTitles.set(effectiveTitle, `/${p.slug}`);
    }

    if (!p.seoDescription && !p.summary) {
      cmsPagesMissingSeoDescription += 1;
      issues.push({
        severity: "WARNING",
        category: "Missing Meta Description",
        entity: `/${p.slug}`,
        message: "Published CMS page has neither seoDescription nor summary fallback.",
      });
    }
    if (!p.canonicalUrl) {
      cmsPagesMissingCanonical += 1;
    }
  }

  let articlesMissingSeoDescription = 0;
  for (const art of publishedArticles) {
    if (!art.seoDescription && !art.excerpt) {
      articlesMissingSeoDescription += 1;
      issues.push({
        severity: "WARNING",
        category: "Editorial SEO",
        entity: `/${art.contentType.toLowerCase()}/${art.slug}`,
        message: "Published article is missing seoDescription and excerpt.",
      });
    }
  }

  if (propertyMediaMissingAlt > 0) {
    issues.push({
      severity: "WARNING",
      category: "Image Accessibility & SEO",
      entity: "PropertyMedia",
      message: `${propertyMediaMissingAlt} approved property images do not have explicit altText stored (handled at render time via property title fallback).`,
    });
  }

  // Check redirect graph for cycles or invalid targets
  const activeRedirectMap = new Map<string, string>();
  let brokenOrCyclicRedirectsCount = 0;
  for (const r of redirects) {
    if (!r.isActive) continue;
    activeRedirectMap.set(r.sourcePath.toLowerCase(), r.destinationPath.toLowerCase());
    if (
      !isSafeInternalOrCanonicalUrl(r.destinationPath, globalConfig.canonicalDomain) ||
      isProtectedRoutePath(r.sourcePath)
    ) {
      brokenOrCyclicRedirectsCount += 1;
      issues.push({
        severity: "WARNING",
        category: "Redirects",
        entity: r.sourcePath,
        message: `Redirect "${r.sourcePath}" -> "${r.destinationPath}" references a protected or unsafe path.`,
      });
    }
  }

  for (const [src] of activeRedirectMap) {
    const visited = new Set<string>();
    let cur: string | undefined = src;
    while (cur && activeRedirectMap.has(cur)) {
      if (visited.has(cur)) {
        brokenOrCyclicRedirectsCount += 1;
        issues.push({
          severity: "WARNING",
          category: "Redirect Cycle",
          entity: src,
          message: `Redirect cycle detected starting at "${src}".`,
        });
        break;
      }
      visited.add(cur);
      cur = activeRedirectMap.get(cur);
    }
  }

  const DEMO_SEED_OWNER_EMAILS = new Set([
    "owner@bhumisetu.in",
    "broker@bhumisetu.in",
    "builder@bhumisetu.in",
    "agent@bhumisetu.in",
    "buyer@bhumisetu.in",
    "tenant@bhumisetu.in",
  ]);
  const demoPropertiesCount = activeProperties.filter(
    (p) =>
      p.owner.email.endsWith("@avenueindia.local") ||
      DEMO_SEED_OWNER_EMAILS.has(p.owner.email.toLowerCase())
  ).length;

  // Validate real JSON-LD generators
  const baseUrl = globalConfig.canonicalDomain;
  const orgValidation = validateJsonLdDocument(
    buildOrganizationAndWebSiteJsonLd(globalConfig, baseUrl)
  );

  const sampleProperty = activeProperties[0];
  const propValidation = sampleProperty
    ? validateJsonLdDocument(
        buildPropertyListingJsonLd({
          slug: sampleProperty.slug,
          title: sampleProperty.title,
          description: sampleProperty.description,
          price: Number(sampleProperty.price),
          publishedAt: sampleProperty.publishedAt,
          updatedAt: sampleProperty.updatedAt,
          locality: sampleProperty.location.locality,
          city: sampleProperty.location.city,
          state: sampleProperty.location.state,
          pincode: sampleProperty.location.pincode,
          bedrooms: sampleProperty.bedrooms,
          bathrooms: sampleProperty.bathrooms,
          carpetAreaSqft: sampleProperty.carpetAreaSqft
            ? Number(sampleProperty.carpetAreaSqft)
            : null,
          photoUrls: ["/images/marketplace-hero.jpg"],
          breadcrumbs: [
            { name: "Home", href: "/" },
            { name: sampleProperty.location.city, href: `/properties?city=${encodeURIComponent(sampleProperty.location.city.toLowerCase())}` },
            { name: sampleProperty.title, href: `/property/${sampleProperty.slug}` },
          ],
          baseUrl,
        })
      )
    : { valid: true, schemaTypes: ["RealEstateListing", "BreadcrumbList"], errors: [] };

  const sampleArticle = publishedArticles[0];
  const articleValidation = sampleArticle
    ? validateJsonLdDocument(
        buildEditorialArticleJsonLd({
          slug: sampleArticle.slug,
          contentType: sampleArticle.contentType,
          title: sampleArticle.title,
          excerpt: sampleArticle.excerpt,
          publishedAt: sampleArticle.publishedAt,
          updatedAt: sampleArticle.updatedAt,
          baseUrl,
          siteName: globalConfig.siteName,
        })
      )
    : { valid: true, schemaTypes: ["BlogPosting"], errors: [] };

  const faqDoc = buildFaqPageJsonLd([
    {
      question: "How does property25 verify listings?",
      answer: "Every listing undergoes moderation and RERA disclosure validation.",
    },
  ]);
  const faqValidation = faqDoc
    ? validateJsonLdDocument(faqDoc)
    : { valid: true, schemaTypes: ["FAQPage"], errors: [] };

  return {
    generatedAt: new Date().toISOString(),
    gscStatus: {
      connected: gscConfigured,
      siteUrl: process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL ?? null,
      guidance: gscConfigured
        ? "Google Search Console property URL is configured."
        : "Google Search Console API is not connected in this environment. Set GOOGLE_SEARCH_CONSOLE_SITE_URL and service credentials in production to ingest external impression telemetry. All internal technical SEO checks below are live from PostgreSQL.",
    },
    summary: {
      publishedCmsPagesCount: cmsPages.length,
      cmsPagesMissingSeoDescription,
      cmsPagesMissingCanonical,
      activePropertiesCount: activeProperties.length,
      demoPropertiesCount,
      propertyImagesMissingAltCount: propertyMediaMissingAlt,
      publishedArticlesCount: publishedArticles.length,
      articlesMissingSeoDescription,
      activeRedirectsCount: activeRedirectMap.size,
      brokenOrCyclicRedirectsCount,
      duplicateTitlesCount,
      locationSeoPublishedCount: locationSeoRows.length,
    },
    structuredDataValidation: [
      {
        scope: "Homepage (Organization + WebSite + SearchAction)",
        ...orgValidation,
      },
      {
        scope: "Property Detail (RealEstateListing + BreadcrumbList)",
        ...propValidation,
      },
      {
        scope: "Editorial Content (BlogPosting / Article)",
        ...articleValidation,
      },
      {
        scope: "Knowledge Center (FAQPage)",
        ...faqValidation,
      },
    ],
    issues,
  };
}
