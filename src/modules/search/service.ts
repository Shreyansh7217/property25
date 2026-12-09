import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { mapPropertyToSummary, PUBLIC_PROPERTY_INCLUDE } from "@/modules/properties/service";
import {
  getSearchFilters,
  type ResolvedSearchFilterSchema,
} from "@/modules/search/filter-resolver";
import {
  compileAdvancedPropertyOrderBy,
  compileAdvancedPropertyWhere,
  resolveSearchLocationScope,
  validateFiltersAgainstSchema,
  type ResolvedSearchLocationScope,
} from "@/modules/search/query-compiler";
import { resolveGeospatialLocationIds } from "@/modules/search/geo-query";
import {
  DEFAULT_SEARCH_PRESETS,
  type DefaultSearchPresetSeedItem,
} from "@/modules/search/presets-data";
import {
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";

export { DEFAULT_SEARCH_PRESETS, type DefaultSearchPresetSeedItem };

export interface PublicSearchPresetDto {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  purposeCode: string;
  categorySlug: string | null;
  propertyTypeSlug: string | null;
  citySlug: string | null;
  icon: string | null;
  filterParams: Partial<AdvancedPropertySearchFilters>;
  href: string;
  displayOrder: number;
}

export interface AdvancedPropertySearchResult {
  items: PropertySummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  appliedFilters: AdvancedPropertySearchFilters;
  filterSchema: ResolvedSearchFilterSchema;
  locationScope: ResolvedSearchLocationScope;
  validationErrors: string[];
  canonicalUrl: string;
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string;
  spatialMeta?: {
    spatialFilterType: "POLYGON" | "RADIUS" | "BOUNDS" | null;
    distanceBasis: "STRAIGHT_LINE" | null;
    polygonAreaSqKm: number | null;
  };
}

export async function getPublicSearchPresets(options?: {
  purposeCode?: string | null;
  categorySlug?: string | null;
}): Promise<{ presets: PublicSearchPresetDto[]; dbStatus: DatabaseConnectionStatus }> {
  const mapOffline = () =>
    DEFAULT_SEARCH_PRESETS.filter((p) => {
      if (options?.purposeCode && p.purposeCode !== options.purposeCode.toUpperCase()) return false;
      if (options?.categorySlug && p.categorySlug && p.categorySlug !== options.categorySlug) return false;
      return true;
    }).map((p) => ({
      id: `preset-${p.slug}`,
      ...p,
      href: serializeAdvancedSearchUrl(p.filterParams),
    }));

  if (!isDatabaseConfigured()) {
    return { presets: mapOffline(), dbStatus: "unconfigured" };
  }

  try {
    const rows = await prisma.searchPreset.findMany({
      where: {
        isPublished: true,
        isEnabled: true,
        ...(options?.purposeCode ? { purposeCode: options.purposeCode.toUpperCase() } : {}),
        ...(options?.categorySlug
          ? { OR: [{ categorySlug: options.categorySlug }, { categorySlug: null }] }
          : {}),
      },
      orderBy: [{ displayOrder: "asc" }, { label: "asc" }],
    });

    if (rows.length === 0 && !options?.purposeCode && !options?.categorySlug) {
      return { presets: mapOffline(), dbStatus: "connected" };
    }

    return {
      dbStatus: "connected",
      presets: rows.map((row) => {
        const params =
          row.filterParamsJson && typeof row.filterParamsJson === "object"
            ? (row.filterParamsJson as Partial<AdvancedPropertySearchFilters>)
            : {};
        return {
          id: row.id,
          slug: row.slug,
          label: row.label,
          description: row.description,
          purposeCode: row.purposeCode,
          categorySlug: row.categorySlug,
          propertyTypeSlug: row.propertyTypeSlug,
          citySlug: row.citySlug,
          icon: row.icon,
          filterParams: params,
          href: serializeAdvancedSearchUrl(params),
          displayOrder: row.displayOrder,
        };
      }),
    };
  } catch {
    return { presets: mapOffline(), dbStatus: "unreachable" };
  }
}

/**
 * Executes the end-to-end advanced property search query:
 * 1. Resolves active published filter schema for the selected taxonomy scope.
 * 2. Resolves region, city aliases, and validates locality-to-city consistency.
 * 3. Validates filter compatibility against taxonomy rules.
 * 4. Executes parameterized Prisma count + ordered search query.
 */
export async function executeAdvancedPropertySearch(
  filters: AdvancedPropertySearchFilters,
  options?: {
    strictValidation?: boolean;
  }
): Promise<AdvancedPropertySearchResult> {
  const purposeCode = filters.purpose?.toUpperCase() ?? null;
  const categorySlug = filters.category ?? null;
  const propertyTypeSlug = filters.type ?? null;

  const [filterSchema, locationScope, geoResolution] = await Promise.all([
    getSearchFilters({ purposeCode, categorySlug, propertyTypeSlug }),
    resolveSearchLocationScope({
      region: filters.region,
      city: filters.city,
      localities: filters.localities,
      subLocality: filters.subLocality,
    }),
    resolveGeospatialLocationIds(filters),
  ]);

  const validationErrors: string[] = [];
  if (locationScope.locationValidationError) {
    validationErrors.push(locationScope.locationValidationError);
  }
  if (geoResolution.validationError) {
    validationErrors.push(geoResolution.validationError);
  }
  const compatibilityIssues = validateFiltersAgainstSchema(filters, filterSchema);
  if (compatibilityIssues.length > 0) {
    validationErrors.push(...compatibilityIssues);
  }

  const canonicalUrl = serializeAdvancedSearchUrl(filters);

  if (validationErrors.length > 0 && options?.strictValidation) {
    return {
      items: [],
      totalCount: 0,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: 0,
      appliedFilters: filters,
      filterSchema,
      locationScope,
      validationErrors,
      canonicalUrl,
      dbStatus: filterSchema.dbStatus,
      statusMessage: validationErrors[0],
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: 0,
      appliedFilters: filters,
      filterSchema,
      locationScope,
      validationErrors,
      canonicalUrl,
      dbStatus: "unconfigured",
      statusMessage: "Property directory is not configured in this environment.",
    };
  }

  try {
    const where = compileAdvancedPropertyWhere(
      filters,
      locationScope,
      filterSchema,
      new Date(),
      geoResolution.matchingLocationIds
    );
    const orderBy = compileAdvancedPropertyOrderBy(filters.sort, filters.areaMetric);
    const skip = (filters.page - 1) * filters.pageSize;

    const [totalCount, rows] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy,
        skip,
        take: filters.pageSize,
      }),
    ]);

    let mappedItems = rows.map(mapPropertyToSummary);
    if (
      (filters.sort === "price_asc" || filters.sort === "price_desc") &&
      mappedItems.some((item) => item.price <= 0)
    ) {
      if (totalCount > filters.pageSize && filters.sort === "price_asc") {
        const pricedWhere = { AND: [where, { price: { gt: 0 } }] };
        const poaWhere = { AND: [where, { price: { lte: 0 } }] };
        const pricedCount = await prisma.property.count({ where: pricedWhere });
        if (skip < pricedCount) {
          const pricedRows = await prisma.property.findMany({
            where: pricedWhere,
            include: PUBLIC_PROPERTY_INCLUDE,
            orderBy,
            skip,
            take: filters.pageSize,
          });
          const remaining = filters.pageSize - pricedRows.length;
          const poaRows =
            remaining > 0
              ? await prisma.property.findMany({
                  where: poaWhere,
                  include: PUBLIC_PROPERTY_INCLUDE,
                  orderBy: [
                    { publishedAt: { sort: "desc", nulls: "last" } },
                    { id: "asc" },
                  ],
                  skip: 0,
                  take: remaining,
                })
              : [];
          mappedItems = [...pricedRows, ...poaRows].map(mapPropertyToSummary);
        } else {
          const poaRows = await prisma.property.findMany({
            where: poaWhere,
            include: PUBLIC_PROPERTY_INCLUDE,
            orderBy: [
              { publishedAt: { sort: "desc", nulls: "last" } },
              { id: "asc" },
            ],
            skip: skip - pricedCount,
            take: filters.pageSize,
          });
          mappedItems = poaRows.map(mapPropertyToSummary);
        }
      } else {
        mappedItems = [
          ...mappedItems.filter((item) => item.price > 0),
          ...mappedItems.filter((item) => item.price <= 0),
        ];
      }
    }

    return {
      items: mappedItems,
      totalCount,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: Math.ceil(totalCount / filters.pageSize),
      appliedFilters: filters,
      filterSchema,
      locationScope,
      validationErrors,
      canonicalUrl,
      dbStatus: "connected",
      spatialMeta: {
        spatialFilterType: geoResolution.spatialFilterType,
        distanceBasis: geoResolution.distanceBasis,
        polygonAreaSqKm: geoResolution.polygonAreaSqKm,
      },
      statusMessage:
        totalCount === 0
          ? "No published live listings currently match this filter combination."
          : undefined,
    };
  } catch (error) {
    console.error(
      "Advanced property search query failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
    return {
      items: [],
      totalCount: 0,
      page: filters.page,
      pageSize: filters.pageSize,
      totalPages: 0,
      appliedFilters: filters,
      filterSchema,
      locationScope,
      validationErrors,
      canonicalUrl,
      dbStatus: "unreachable",
      statusMessage: "Property search database is temporarily unavailable.",
    };
  }
}
