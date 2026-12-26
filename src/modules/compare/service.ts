import { illustrationAlt, illustrationUrl, resolveIllustrationKind } from "@/lib/property/listing-media";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { Prisma } from "@/lib/db/types";
import {
  MAX_COMPARE_PROPERTIES,
  type ComparablePropertyDto,
} from "@/lib/compare/comparison-engine";
import {
  buildPublicActivePropertyWhere,
  searchActiveProperties,
} from "@/modules/properties/service";
import { getPublicFaqs } from "@/modules/website/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import type { DatabaseConnectionStatus, PropertySummary, PublicPropertySpecs } from "@/types";
import type { FacingDirectionValue, ListingStatusValue } from "@/validations/property";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

const SAFE_IDENTIFIER_REGEX = /^[a-zA-Z0-9_-]{3,140}$/;

const COMPARE_PROPERTY_SELECT = {
  id: true,
  slug: true,
  referenceCode: true,
  title: true,
  status: true,
  transactionType: true,
  listingPurposeCode: true,
  category: true,
  propertyType: true,
  price: true,
  pricePerSqft: true,
  securityDeposit: true,
  maintenanceMonthly: true,
  isPriceNegotiable: true,
  bedrooms: true,
  bathrooms: true,
  balconies: true,
  carpetAreaSqft: true,
  builtUpAreaSqft: true,
  superBuiltUpAreaSqft: true,
  plotAreaSqft: true,
  floorNumber: true,
  totalFloors: true,
  coveredParkingCount: true,
  openParkingCount: true,
  furnishingStatus: true,
  facing: true,
  possessionStatus: true,
  availableFrom: true,
  propertyAgeYears: true,
  reraRegistrationNo: true,
  isVerified: true,
  isFeatured: true,
  publishedAt: true,
  updatedAt: true,
  advertiserDisplayName: true,
  dynamicAttributes: true,
  categoryDefinition: { select: { name: true } },
  propertyTypeDefinition: { select: { name: true } },
  project: { select: { name: true, slug: true, deletedAt: true } },
  owner: { select: { roles: true } },
  organization: { select: { name: true, type: true } },
  location: {
    select: {
      city: true,
      state: true,
      locality: true,
      subLocality: true,
      pincode: true,
      latitude: true,
      longitude: true,
    },
  },
  amenities: {
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: {
      code: true,
      name: true,
      category: true,
    },
  },
} satisfies Prisma.PropertySelect;

type CompareRowPayload = Prisma.PropertyGetPayload<{
  select: typeof COMPARE_PROPERTY_SELECT;
}>;

function toNum(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val.toString());
  return Number.isFinite(n) ? n : null;
}

function extractSpecs(raw: unknown): PublicPropertySpecs | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const attrs = raw as Record<string, unknown>;
  const specs: PublicPropertySpecs = {};
  if (typeof attrs.road_width_ft === "number") specs.roadWidthFt = attrs.road_width_ft;
  else if (typeof attrs.roadWidthFt === "number") specs.roadWidthFt = attrs.roadWidthFt;
  if (typeof attrs.workstations === "number") specs.workstations = attrs.workstations;
  if (typeof attrs.cabins === "number") specs.cabins = attrs.cabins;
  if (typeof attrs.pg_gender === "string") specs.pgGender = attrs.pg_gender;
  else if (typeof attrs.pgGender === "string") specs.pgGender = attrs.pgGender;
  if (typeof attrs.pg_sharing === "string") specs.pgSharing = attrs.pg_sharing;
  else if (typeof attrs.pgSharing === "string") specs.pgSharing = attrs.pgSharing;
  if (typeof attrs.food_included === "boolean") specs.foodIncluded = attrs.food_included;
  else if (typeof attrs.foodIncluded === "boolean") specs.foodIncluded = attrs.foodIncluded;
  if (typeof attrs.ac_available === "boolean") specs.acAvailable = attrs.ac_available;
  if (typeof attrs.wifi_available === "boolean") specs.wifiAvailable = attrs.wifi_available;
  if (typeof attrs.ownership_type === "string") specs.ownershipType = attrs.ownership_type;
  else if (typeof attrs.ownershipType === "string") specs.ownershipType = attrs.ownershipType;
  return Object.keys(specs).length > 0 ? specs : undefined;
}

function mapCompareRow(row: CompareRowPayload): ComparablePropertyDto {
  const txType = row.transactionType as TransactionTypeValue;
  const purposeCode =
    row.listingPurposeCode?.toUpperCase() ||
    (txType === "RENT" || txType === "PG"
      ? "RENT"
      : txType === "COMMERCIAL"
        ? "LEASE"
        : "BUY");
  const illustrationKind = resolveIllustrationKind({
    transactionType: txType,
    category: row.category as PropertyCategoryValue,
    propertyType: row.propertyType as PropertyTypeValue,
    propertyTypeName: row.propertyTypeDefinition?.name,
  });
  const listerType: ComparablePropertyDto["listerType"] =
    row.organization?.type === "BUILDER_DEVELOPER"
      ? "BUILDER"
      : row.organization?.type === "BROKER_AGENCY" || row.owner?.roles?.includes("BROKER")
        ? "BROKER"
        : "OWNER";

  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode ?? row.id.slice(0, 8).toUpperCase(),
    title: row.title,
    status: row.status as ListingStatusValue,
    transactionType: txType,
    listingPurposeCode: purposeCode,
    category: row.category as PropertyCategoryValue,
    categoryName: row.categoryDefinition?.name ?? null,
    propertyType: row.propertyType as PropertyTypeValue,
    propertyTypeName: row.propertyTypeDefinition?.name ?? null,
    price: toNum(row.price) ?? 0,
    pricePerSqft: toNum(row.pricePerSqft),
    securityDeposit: toNum(row.securityDeposit),
    maintenanceMonthly: toNum(row.maintenanceMonthly),
    isPriceNegotiable: Boolean(row.isPriceNegotiable),
    bedrooms: row.bedrooms ?? null,
    bathrooms: row.bathrooms ?? null,
    balconies: row.balconies ?? null,
    carpetAreaSqft: toNum(row.carpetAreaSqft),
    builtUpAreaSqft: toNum(row.builtUpAreaSqft),
    superBuiltUpAreaSqft: toNum(row.superBuiltUpAreaSqft),
    plotAreaSqft: toNum(row.plotAreaSqft),
    floorNumber: row.floorNumber ?? null,
    totalFloors: row.totalFloors ?? null,
    coveredParkingCount: row.coveredParkingCount ?? 0,
    openParkingCount: row.openParkingCount ?? 0,
    furnishingStatus: (row.furnishingStatus as FurnishingStatusValue | null) ?? null,
    facing: (row.facing as FacingDirectionValue | null) ?? null,
    possessionStatus: row.possessionStatus as PossessionStatusValue,
    availableFrom: row.availableFrom
      ? new Date(row.availableFrom).toISOString().split("T")[0] ?? null
      : null,
    propertyAgeYears: row.propertyAgeYears ?? null,
    reraRegistrationNo: row.reraRegistrationNo ?? null,
    isVerified: Boolean(row.isVerified),
    isFeatured: Boolean(row.isFeatured),
    publishedAt: row.publishedAt ? new Date(row.publishedAt).toISOString() : null,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
    projectName: row.project && !row.project.deletedAt ? row.project.name : null,
    projectSlug: row.project && !row.project.deletedAt ? row.project.slug : null,
    listerName:
      row.organization?.name ??
      row.advertiserDisplayName ??
      // A private lister's name is never published, here or on the listing cards.
      (listerType === "BROKER" ? "Real Estate Professional" : "Property Owner"),
    listerType,
    // Listing photos are private; the comparison shows the drawing for this kind of property.
    coverImageUrl: illustrationUrl(illustrationKind),
    coverImageAlt: illustrationAlt(illustrationKind),
    location: {
      city: row.location?.city ?? "",
      state: row.location?.state ?? "",
      locality: row.location?.locality ?? "",
      subLocality: null,
      pincode: null,
      latitude: null,
      longitude: null,
    },
    amenities: Array.isArray(row.amenities)
      ? row.amenities.map((a) => ({
          code: a.code,
          name: a.name,
          category: a.category ?? "GENERAL",
        }))
      : [],
    publicSpecs: extractSpecs(row.dynamicAttributes),
  };
}

/**
 * Sanitizes, deduplicates, and caps incoming public comparison identifiers (IDs or slugs) to MAX_COMPARE_PROPERTIES (4).
 */
export function normalizeCompareIdentifiers(raw: readonly string[]): {
  identifiers: string[];
  truncatedCount: number;
  invalidCount: number;
} {
  const unique: string[] = [];
  const seen = new Set<string>();
  let invalidCount = 0;

  for (const token of raw) {
    const cleaned = token.trim();
    if (!cleaned) continue;
    if (!SAFE_IDENTIFIER_REGEX.test(cleaned)) {
      invalidCount += 1;
      continue;
    }
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(cleaned);
  }

  const truncatedCount = Math.max(0, unique.length - MAX_COMPARE_PROPERTIES);
  return {
    identifiers: unique.slice(0, MAX_COMPARE_PROPERTIES),
    truncatedCount,
    invalidCount,
  };
}

export interface CompareFetchResult {
  items: ComparablePropertyDto[];
  unavailableIdentifiers: string[];
  truncatedCount: number;
  invalidCount: number;
  maxAllowed: number;
  dbStatus: DatabaseConnectionStatus;
}

/**
 * Batched server-side comparison loader:
 * - Strictly enforces public active status (never exposes DRAFT, REJECTED, SOLD, RENTED, PAUSED, EXPIRED, or deleted properties).
 * - Preserves caller order and explicitly reports unavailable/unpublished IDs.
 * - Never leaks private seller contact details or internal admin fields.
 */
export async function getComparablePropertiesByIdentifiers(
  rawIdentifiers: readonly string[]
): Promise<CompareFetchResult> {
  const { identifiers, truncatedCount, invalidCount } =
    normalizeCompareIdentifiers(rawIdentifiers);

  if (identifiers.length === 0) {
    return {
      items: [],
      unavailableIdentifiers: [],
      truncatedCount,
      invalidCount,
      maxAllowed: MAX_COMPARE_PROPERTIES,
      dbStatus: isDatabaseConfigured() ? "connected" : "unconfigured",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      unavailableIdentifiers: identifiers,
      truncatedCount,
      invalidCount,
      maxAllowed: MAX_COMPARE_PROPERTIES,
      dbStatus: "unconfigured",
    };
  }

  try {
    const lowerIdentifiers = identifiers.map((s) => s.toLowerCase());
    const rows = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        OR: [
          { id: { in: identifiers } },
          { slug: { in: lowerIdentifiers } },
        ],
      }),
      select: COMPARE_PROPERTY_SELECT,
      take: MAX_COMPARE_PROPERTIES,
    });

    const mapped = rows.map(mapCompareRow);
    const byId = new Map<string, ComparablePropertyDto>();
    const bySlug = new Map<string, ComparablePropertyDto>();
    for (const item of mapped) {
      byId.set(item.id.toLowerCase(), item);
      bySlug.set(item.slug.toLowerCase(), item);
    }

    const ordered: ComparablePropertyDto[] = [];
    const seenResultIds = new Set<string>();
    const unavailableIdentifiers: string[] = [];

    for (const token of identifiers) {
      const lower = token.toLowerCase();
      const hit = byId.get(lower) ?? bySlug.get(lower);
      if (!hit) {
        unavailableIdentifiers.push(token);
      } else if (!seenResultIds.has(hit.id)) {
        seenResultIds.add(hit.id);
        ordered.push(hit);
      }
    }

    return {
      items: ordered,
      unavailableIdentifiers,
      truncatedCount,
      invalidCount,
      maxAllowed: MAX_COMPARE_PROPERTIES,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      unavailableIdentifiers: [],
      truncatedCount,
      invalidCount,
      maxAllowed: MAX_COMPARE_PROPERTIES,
      dbStatus: "unreachable",
    };
  }
}

export interface ComparePageBootstrapData {
  result: CompareFetchResult;
  suggestedProperties: PropertySummary[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  siteName: string;
  canonicalBaseUrl: string;
}

export async function getComparePageBootstrapData(
  rawIdentifiers: readonly string[]
): Promise<ComparePageBootstrapData> {
  const [result, discoveryFeed, faqFeed, globalSeo] = await Promise.all([
    getComparablePropertiesByIdentifiers(rawIdentifiers),
    searchActiveProperties({ sortBy: "RELEVANCE", page: 1, pageSize: 8 }),
    getPublicFaqs({ featuredOnly: true }),
    getPublishedSeoGlobalConfig(),
  ]);

  const selectedIds = new Set(result.items.map((item) => item.id));
  const suggestedProperties = discoveryFeed.items
    .filter((item) => !selectedIds.has(item.id))
    .slice(0, 6);

  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  return {
    result,
    suggestedProperties,
    faqs: faqFeed.items.slice(0, 4).map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    })),
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };
}
