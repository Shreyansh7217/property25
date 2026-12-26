import { z } from "zod";
import { parseKeepingValid } from "./salvage";
import { safeOptionalPlainText, safePlainText } from "./taxonomy";
import {
  parsePolygonParam,
  serializePolygonParam,
  validateGeoBounds,
  validateGeoRadius,
} from "@/lib/maps/geo-validation";

export const ADVANCED_SORT_OPTIONS = [
  "relevance",
  "newest",
  "price_asc",
  "price_desc",
  "area_asc",
  "area_desc",
] as const;
export const advancedSortSchema = z.enum(ADVANCED_SORT_OPTIONS);
export type AdvancedSortValue = z.infer<typeof advancedSortSchema>;

export const AREA_METRICS = ["carpet", "built_up", "super_built_up", "plot"] as const;
export const areaMetricSchema = z.enum(AREA_METRICS);
export type AreaMetricValue = z.infer<typeof areaMetricSchema>;

export const SEARCH_AREA_UNITS = ["SQFT", "SQMT", "SQYD", "ACRE", "HECTARE"] as const;
export const searchAreaUnitSchema = z.enum(SEARCH_AREA_UNITS);
export type SearchAreaUnitValue = z.infer<typeof searchAreaUnitSchema>;

export const AREA_TO_SQFT_MULTIPLIER: Record<SearchAreaUnitValue, number> = {
  SQFT: 1,
  SQMT: 10.7639104,
  SQYD: 9,
  ACRE: 43560,
  HECTARE: 107639.104,
};

export const AGE_BRACKETS = ["NEW", "0_5", "5_10", "10_PLUS"] as const;
export const ageBracketSchema = z.enum(AGE_BRACKETS);
export type AgeBracketValue = z.infer<typeof ageBracketSchema>;

export const FLOOR_PREFERENCES = ["GROUND", "LOW", "MID", "HIGH", "TOP"] as const;
export const floorPreferenceSchema = z.enum(FLOOR_PREFERENCES);
export type FloorPreferenceValue = z.infer<typeof floorPreferenceSchema>;

export const SEARCH_FURNISHING_VALUES = [
  "UNFURNISHED",
  "SEMI_FURNISHED",
  "FULLY_FURNISHED",
] as const;
export const searchFurnishingSchema = z.enum(SEARCH_FURNISHING_VALUES);

export const SEARCH_POSSESSION_VALUES = [
  "READY_TO_MOVE",
  "UNDER_CONSTRUCTION",
  "NEW_LAUNCH",
] as const;
export const searchPossessionSchema = z.enum(SEARCH_POSSESSION_VALUES);

export const SEARCH_FACING_VALUES = [
  "NORTH",
  "SOUTH",
  "EAST",
  "WEST",
  "NORTH_EAST",
  "NORTH_WEST",
  "SOUTH_EAST",
  "SOUTH_WEST",
] as const;
export const searchFacingSchema = z.enum(SEARCH_FACING_VALUES);

export const SEARCH_POSTED_BY_VALUES = ["OWNER", "BROKER", "BUILDER"] as const;
export const searchPostedBySchema = z.enum(SEARCH_POSTED_BY_VALUES);

export const SEARCH_PG_GENDER_VALUES = ["BOYS", "GIRLS", "COED"] as const;
export const searchPgGenderSchema = z.enum(SEARCH_PG_GENDER_VALUES);

export const SEARCH_PG_SHARING_VALUES = [
  "PRIVATE_ROOM",
  "TWIN_SHARING",
  "TRIPLE_SHARING",
  "COLIVING_SUITE",
] as const;
export const searchPgSharingSchema = z.enum(SEARCH_PG_SHARING_VALUES);

export const CORE_FILTER_GROUP_KEYS = [
  "LOCATION",
  "BUDGET",
  "CONFIGURATION",
  "AREA",
  "PROPERTY_SPECS",
  "AMENITIES",
  "POSTED_BY",
  "LISTING_ATTRIBUTES",
] as const;
export const coreFilterGroupKeySchema = z.enum(CORE_FILTER_GROUP_KEYS);
export type CoreFilterGroupKeyValue = z.infer<typeof coreFilterGroupKeySchema>;

export const FILTER_PRESENTATION_CONTROLS = [
  "RANGE_BUDGET",
  "RANGE_AREA",
  "CHIP_MULTI",
  "CHECKBOX_LIST",
  "SELECT",
  "BOOLEAN_TOGGLE",
  "RANGE_NUMBER",
  "DATE",
] as const;
export const filterPresentationControlSchema = z.enum(FILTER_PRESENTATION_CONTROLS);
export type FilterPresentationControlValue = z.infer<
  typeof filterPresentationControlSchema
>;

export const quickSelectRangeSchema = z
  .object({
    label: safePlainText(1, 60),
    min: z.number().nonnegative().optional(),
    max: z.number().nonnegative().optional(),
  })
  .strict()
  .refine(
    (item) =>
      item.min === undefined ||
      item.max === undefined ||
      item.max >= item.min,
    "Quick select max value must be greater than or equal to min value."
  );
export type QuickSelectRange = z.infer<typeof quickSelectRangeSchema>;

const UNSAFE_TEXT_PATTERN = /<\s*\/?\s*[a-z!]|javascript:|on(?:error|load|click)\s*=/i;

export const safeSearchKeywordSchema = z
  .string()
  .trim()
  .max(120)
  .refine((v) => !UNSAFE_TEXT_PATTERN.test(v), "Invalid characters in search keyword.");

export const geoBoundsSchema = z
  .object({
    minLat: z.number().min(-90).max(90),
    minLng: z.number().min(-180).max(180),
    maxLat: z.number().min(-90).max(90),
    maxLng: z.number().min(-180).max(180),
  })
  .refine(
    (b) => b.maxLat >= b.minLat && b.maxLng >= b.minLng,
    "Map bounds must have valid min/max lat and lng."
  );

export const advancedPropertySearchBaseSchema = z.object({
    purpose: z.enum(["buy", "rent", "lease"]).optional(),
    category: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
    type: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
    types: z.array(z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/)).max(12).default([]),
    state: z.string().trim().min(2).max(100).optional(),
    district: z.string().trim().min(2).max(100).optional(),
    region: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    localities: z.array(safePlainText(1, 120)).max(10).default([]),
    subLocality: safeOptionalPlainText(120),
    q: safeSearchKeywordSchema.optional(),
    minPrice: z.number().nonnegative().optional(),
    maxPrice: z.number().nonnegative().optional(),
    bhk: z.array(z.number().int().min(0).max(10)).max(8).default([]),
    areaMetric: areaMetricSchema.default("carpet"),
    areaUnit: searchAreaUnitSchema.default("SQFT"),
    minArea: z.number().positive().optional(),
    maxArea: z.number().positive().optional(),
    furnishing: z.array(searchFurnishingSchema).max(3).default([]),
    possession: z.array(searchPossessionSchema).max(3).default([]),
    availableFrom: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Available from must use YYYY-MM-DD format.")
      .optional(),
    age: z.array(ageBracketSchema).max(4).default([]),
    floor: z.array(floorPreferenceSchema).max(5).default([]),
    minFloor: z.number().int().min(-3).max(150).optional(),
    maxFloor: z.number().int().min(-3).max(150).optional(),
    bathrooms: z.number().int().min(1).max(10).optional(),
    balconies: z.number().int().min(0).max(10).optional(),
    parkingSpaces: z.number().int().min(0).max(20).optional(),
    facing: z.array(searchFacingSchema).max(8).default([]),
    ownershipType: z
      .enum(["FREEHOLD", "LEASEHOLD", "COOPERATIVE", "POWER_OF_ATTORNEY"])
      .optional(),
    depositMax: z.number().nonnegative().optional(),
    roadWidthMinFt: z.number().positive().max(500).optional(),
    pgGender: searchPgGenderSchema.optional(),
    pgSharing: z.array(searchPgSharingSchema).max(4).default([]),
    foodIncluded: z.boolean().optional(),
    acAvailable: z.boolean().optional(),
    wifiAvailable: z.boolean().optional(),
    workstationsMin: z.number().int().min(1).max(5000).optional(),
    cabinsMin: z.number().int().min(1).max(500).optional(),
    amenities: z
      .array(z.string().trim().min(2).max(64).regex(/^[A-Z0-9_]+$/))
      .max(25)
      .default([]),
    postedBy: z.array(searchPostedBySchema).max(3).default([]),
    verifiedOnly: z.boolean().default(false),
    featuredOnly: z.boolean().default(false),
    hasPhotos: z.boolean().default(false),
    hasVideos: z.boolean().default(false),
    recentlyPostedDays: z.number().int().refine((d) => [7, 30, 90].includes(d)).optional(),
    dynamic: z
      .record(
        z.string().regex(/^[a-z][a-z0-9_]*$/),
        z.union([z.string().max(120), z.number().finite(), z.boolean(), z.array(z.string().max(80)).max(15)])
      )
      .default({}),
    bounds: geoBoundsSchema.optional(),
    polygon: z
      .array(
        z.object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
        })
      )
      .min(3)
      .max(24)
      .optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    radiusKm: z.number().positive().max(100).optional(),
    view: z.enum(["list", "grid", "map"]).optional(),
    sort: advancedSortSchema.default("relevance"),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(40).default(12),
  });

export const advancedPropertySearchSchema = advancedPropertySearchBaseSchema
  .refine(
    (d) =>
      d.minPrice === undefined || d.maxPrice === undefined || d.maxPrice >= d.minPrice,
    {
      message: "Maximum price must be greater than or equal to minimum price.",
      path: ["maxPrice"],
    }
  )
  .refine(
    (d) => d.minArea === undefined || d.maxArea === undefined || d.maxArea >= d.minArea,
    {
      message: "Maximum area must be greater than or equal to minimum area.",
      path: ["maxArea"],
    }
  )
  .refine(
    (d) =>
      d.minFloor === undefined || d.maxFloor === undefined || d.maxFloor >= d.minFloor,
    {
      message: "Maximum floor must be greater than or equal to minimum floor.",
      path: ["maxFloor"],
    }
  );

export type AdvancedPropertySearchFilters = z.infer<typeof advancedPropertySearchSchema>;

function getFirstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]?.trim();
  return value?.trim();
}

function getCsvParam(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value.join(",") : value;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Parses URL searchParams cleanly into validated AdvancedPropertySearchFilters.
 * Preserves valid filters while collecting human-readable warnings for rejected parameters.
 */
export function parseAdvancedSearchUrl(
  rawParams: Record<string, string | string[] | undefined>
): {
  filters: AdvancedPropertySearchFilters;
  warnings: string[];
  hasFatalError: boolean;
} {
  const warnings: string[] = [];
  let hasFatalError = false;

  const rawPurpose = getFirstParam(rawParams.purpose)?.toLowerCase();
  let purpose: "buy" | "rent" | "lease" | undefined;
  if (rawPurpose) {
    if (rawPurpose === "buy" || rawPurpose === "rent" || rawPurpose === "lease") {
      purpose = rawPurpose;
    } else {
      warnings.push(`Ignored invalid search purpose "${rawPurpose}".`);
      hasFatalError = true;
    }
  }

  const rawCategory = getFirstParam(rawParams.category)?.toLowerCase();
  const category = rawCategory && /^[a-z0-9-]+$/.test(rawCategory) ? rawCategory : undefined;
  if (rawCategory && !category) {
    warnings.push(`Ignored invalid category slug "${rawCategory}".`);
    hasFatalError = true;
  }

  const rawType = getFirstParam(rawParams.type)?.toLowerCase();
  const type = rawType && /^[a-z0-9-]+$/.test(rawType) ? rawType : undefined;
  if (rawType && !type) {
    warnings.push(`Ignored invalid property type "${rawType}".`);
    hasFatalError = true;
  }

  const types = getCsvParam(rawParams.types)
    .map((s) => s.toLowerCase())
    .filter((s) => /^[a-z0-9-]+$/.test(s));

  const state = getFirstParam(rawParams.state) || undefined;
  const district = getFirstParam(rawParams.district) || undefined;

  const rawRegion = getFirstParam(rawParams.region)?.toLowerCase();
  const region = rawRegion && /^[a-z0-9-]+$/.test(rawRegion) ? rawRegion : undefined;
  if (rawRegion && !region) {
    warnings.push(`Ignored invalid region "${rawRegion}".`);
  }

  const city = getFirstParam(rawParams.city) || undefined;
  const localityList = [
    ...getCsvParam(rawParams.localities),
    ...getCsvParam(rawParams.locality),
  ].filter((val, idx, arr) => arr.findIndex((a) => a.toLowerCase() === val.toLowerCase()) === idx);

  const subLocality = getFirstParam(rawParams.subLocality) || undefined;

  const rawQ = getFirstParam(rawParams.q);
  let q: string | undefined;
  if (rawQ) {
    if (UNSAFE_TEXT_PATTERN.test(rawQ)) {
      warnings.push("Removed unsafe characters from search keyword.");
      hasFatalError = true;
    } else {
      q = rawQ.slice(0, 120);
    }
  }

  const parseNum = (val: string | undefined, label: string): number | undefined => {
    if (!val) return undefined;
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) {
      warnings.push(`Ignored invalid ${label} "${val}".`);
      hasFatalError = true;
      return undefined;
    }
    return n;
  };

  const minPrice = parseNum(getFirstParam(rawParams.minPrice), "minimum price");
  let maxPrice = parseNum(getFirstParam(rawParams.maxPrice), "maximum price");
  if (minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice) {
    warnings.push("Maximum price cannot be lower than minimum price; reset max budget.");
    maxPrice = undefined;
    hasFatalError = true;
  }

  const rawBhk = getCsvParam(rawParams.bhk);
  const bhk: number[] = [];
  for (const item of rawBhk) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 0 && n <= 10) {
      if (!bhk.includes(n)) bhk.push(n);
    } else {
      warnings.push(`Ignored invalid BHK filter "${item}".`);
    }
  }

  const rawAreaMetric = getFirstParam(rawParams.areaMetric)?.toLowerCase();
  const metricRes = areaMetricSchema.safeParse(rawAreaMetric);
  const areaMetric: AreaMetricValue = metricRes.success ? metricRes.data : "carpet";
  if (rawAreaMetric && !metricRes.success) {
    warnings.push(`Ignored unsupported area metric "${rawAreaMetric}".`);
  }

  const rawAreaUnit = getFirstParam(rawParams.areaUnit)?.toUpperCase();
  const unitRes = searchAreaUnitSchema.safeParse(rawAreaUnit);
  const areaUnit: SearchAreaUnitValue = unitRes.success ? unitRes.data : "SQFT";
  if (rawAreaUnit && !unitRes.success) {
    warnings.push(`Ignored unsupported area unit "${rawAreaUnit}".`);
  }

  const minAreaRaw = parseNum(getFirstParam(rawParams.minArea), "minimum area");
  let maxAreaRaw = parseNum(getFirstParam(rawParams.maxArea), "maximum area");
  const minArea = minAreaRaw && minAreaRaw > 0 ? minAreaRaw : undefined;
  let maxArea = maxAreaRaw && maxAreaRaw > 0 ? maxAreaRaw : undefined;
  if (minArea !== undefined && maxArea !== undefined && maxArea < minArea) {
    warnings.push("Maximum area must be greater than or equal to minimum area.");
    maxArea = undefined;
    maxAreaRaw = undefined;
    hasFatalError = true;
  }
  void maxAreaRaw;

  const enumArray = <T extends string>(
    rawVal: string | string[] | undefined,
    schema: z.ZodEnum<[T, ...T[]]>,
    label: string,
    upper = true
  ): T[] => {
    const out: T[] = [];
    for (const item of getCsvParam(rawVal)) {
      const candidate = upper ? item.toUpperCase() : item;
      const check = schema.safeParse(candidate);
      if (check.success) {
        if (!out.includes(check.data)) out.push(check.data);
      } else {
        warnings.push(`Ignored invalid ${label} "${item}".`);
      }
    }
    return out;
  };

  const furnishing = enumArray(rawParams.furnishing, searchFurnishingSchema, "furnishing");
  const possession = enumArray(rawParams.possession, searchPossessionSchema, "possession");
  const age = enumArray(rawParams.age, ageBracketSchema, "construction age");
  const floor = enumArray(rawParams.floor, floorPreferenceSchema, "floor preference");
  const facing = enumArray(rawParams.facing, searchFacingSchema, "facing");
  const postedBy = enumArray(rawParams.postedBy, searchPostedBySchema, "posted by");
  const pgSharing = enumArray(rawParams.pgSharing, searchPgSharingSchema, "PG sharing");

  const rawPgGender = getFirstParam(rawParams.pgGender)?.toUpperCase();
  const pgGenderRes = searchPgGenderSchema.safeParse(rawPgGender);
  const pgGender = pgGenderRes.success ? pgGenderRes.data : undefined;

  const parseBoolFlag = (v: string | undefined): boolean | undefined => {
    if (v === undefined) return undefined;
    if (v === "true" || v === "1") return true;
    if (v === "false" || v === "0") return false;
    return undefined;
  };

  const foodIncluded = parseBoolFlag(getFirstParam(rawParams.foodIncluded));
  const acAvailable = parseBoolFlag(getFirstParam(rawParams.acAvailable));
  const wifiAvailable = parseBoolFlag(getFirstParam(rawParams.wifiAvailable));
  const verifiedOnly = parseBoolFlag(getFirstParam(rawParams.verifiedOnly)) ?? false;
  const featuredOnly = parseBoolFlag(getFirstParam(rawParams.featuredOnly)) ?? false;
  const hasPhotos = parseBoolFlag(getFirstParam(rawParams.hasPhotos)) ?? false;
  const hasVideos = parseBoolFlag(getFirstParam(rawParams.hasVideos)) ?? false;

  const amenities = getCsvParam(rawParams.amenities)
    .map((a) => a.toUpperCase())
    .filter((a) => /^[A-Z0-9_]{2,64}$/.test(a));

  const rawAvailableFrom = getFirstParam(rawParams.availableFrom);
  const availableFrom =
    rawAvailableFrom && /^\d{4}-\d{2}-\d{2}$/.test(rawAvailableFrom)
      ? rawAvailableFrom
      : undefined;

  const depositMax = parseNum(getFirstParam(rawParams.depositMax), "max deposit");
  const roadWidthMinFt = parseNum(getFirstParam(rawParams.roadWidthMinFt), "road width");
  const bathroomsNum = parseNum(getFirstParam(rawParams.bathrooms), "bathrooms");
  const bathrooms =
    bathroomsNum && Number.isInteger(bathroomsNum) && bathroomsNum >= 1 && bathroomsNum <= 10
      ? bathroomsNum
      : undefined;
  const parkingNum = parseNum(getFirstParam(rawParams.parkingSpaces), "parking spaces");
  const parkingSpaces =
    parkingNum !== undefined && Number.isInteger(parkingNum) && parkingNum >= 0 && parkingNum <= 20
      ? parkingNum
      : undefined;
  const workstationsNum = parseNum(getFirstParam(rawParams.workstationsMin), "workstations");
  const workstationsMin =
    workstationsNum && Number.isInteger(workstationsNum) && workstationsNum >= 1
      ? Math.min(workstationsNum, 5000)
      : undefined;
  const cabinsNum = parseNum(getFirstParam(rawParams.cabinsMin), "cabins");
  const cabinsMin =
    cabinsNum && Number.isInteger(cabinsNum) && cabinsNum >= 1
      ? Math.min(cabinsNum, 500)
      : undefined;

  const rawOwnership = getFirstParam(rawParams.ownershipType)?.toUpperCase();
  const ownershipRes = z
    .enum(["FREEHOLD", "LEASEHOLD", "COOPERATIVE", "POWER_OF_ATTORNEY"])
    .safeParse(rawOwnership);
  const ownershipType = ownershipRes.success ? ownershipRes.data : undefined;

  const rawRecent = getFirstParam(rawParams.recentlyPostedDays);
  const recentN = rawRecent ? Number(rawRecent) : undefined;
  const recentlyPostedDays =
    recentN && [7, 30, 90].includes(recentN) ? recentN : undefined;

  const rawSort = getFirstParam(rawParams.sort)?.toLowerCase();
  const sortRes = advancedSortSchema.safeParse(rawSort);
  const sort: AdvancedSortValue = sortRes.success ? sortRes.data : "relevance";
  if (rawSort && !sortRes.success) {
    warnings.push(`Ignored unsupported sort key "${rawSort}".`);
    hasFatalError = true;
  }

  const rawPage = getFirstParam(rawParams.page);
  const parsedPage = rawPage ? Number(rawPage) : 1;
  const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const rawPageSize = getFirstParam(rawParams.pageSize);
  const parsedPageSize = rawPageSize ? Number(rawPageSize) : 12;
  const pageSize =
    Number.isInteger(parsedPageSize) && parsedPageSize >= 1 && parsedPageSize <= 40
      ? parsedPageSize
      : 12;

  const dynamic: Record<string, string | number | boolean | string[]> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    if (!k.startsWith("dyn_")) continue;
    const fieldKey = k.slice(4);
    if (!/^[a-z][a-z0-9_]*$/.test(fieldKey)) continue;
    const strVal = getFirstParam(v);
    if (!strVal || UNSAFE_TEXT_PATTERN.test(strVal)) continue;
    if (strVal.includes(",")) {
      dynamic[fieldKey] = strVal.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15);
    } else if (strVal === "true" || strVal === "false") {
      dynamic[fieldKey] = strVal === "true";
    } else if (/^-?\d+(\.\d+)?$/.test(strVal)) {
      dynamic[fieldKey] = Number(strVal);
    } else {
      dynamic[fieldKey] = strVal.slice(0, 120);
    }
  }

  let bounds: z.infer<typeof geoBoundsSchema> | undefined;
  const rawBounds = getFirstParam(rawParams.bounds);
  if (rawBounds) {
    const parts = rawBounds.split(",").map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const check = validateGeoBounds({
        minLat: parts[0],
        minLng: parts[1],
        maxLat: parts[2],
        maxLng: parts[3],
      });
      if (check.valid && !check.crossesAntimeridian) {
        bounds = check.bounds;
      } else if (!check.valid) {
        warnings.push(check.error);
        hasFatalError = true;
      }
    } else {
      warnings.push("Ignored invalid map bounds parameter.");
      hasFatalError = true;
    }
  }

  let polygon: Array<{ lat: number; lng: number }> | undefined;
  const rawPolygon = getFirstParam(rawParams.polygon);
  if (rawPolygon) {
    const polyCheck = parsePolygonParam(rawPolygon);
    if (polyCheck && polyCheck.valid) {
      polygon = polyCheck.points;
    } else if (polyCheck && !polyCheck.valid) {
      warnings.push(polyCheck.error);
      hasFatalError = true;
    }
  }

  let lat: number | undefined;
  let lng: number | undefined;
  let radiusKm: number | undefined;
  const rawLat = getFirstParam(rawParams.lat);
  const rawLng = getFirstParam(rawParams.lng);
  const rawRadiusKm = getFirstParam(rawParams.radiusKm);
  if (rawLat !== undefined || rawLng !== undefined || rawRadiusKm !== undefined) {
    const parsedLat = rawLat !== undefined ? Number(rawLat) : undefined;
    const parsedLng = rawLng !== undefined ? Number(rawLng) : undefined;
    const parsedRad = rawRadiusKm !== undefined ? Number(rawRadiusKm) : undefined;
    const rCheck = validateGeoRadius({
      lat: parsedLat,
      lng: parsedLng,
      radiusKm: parsedRad,
    });
    if (rCheck.valid) {
      lat = rCheck.query.lat;
      lng = rCheck.query.lng;
      radiusKm = rCheck.query.radiusKm;
    } else {
      warnings.push(rCheck.error);
      hasFatalError = true;
    }
  }

  const rawView = getFirstParam(rawParams.view)?.toLowerCase();
  const view: "list" | "grid" | "map" | undefined =
    rawView === "list" || rawView === "grid" || rawView === "map"
      ? rawView
      : undefined;

  const parsed = parseKeepingValid(advancedPropertySearchSchema, {
    purpose,
    category,
    type,
    types,
    state,
    district,
    region,
    city,
    localities: localityList,
    subLocality,
    q,
    minPrice,
    maxPrice,
    bhk,
    areaMetric,
    areaUnit,
    minArea,
    maxArea,
    furnishing,
    possession,
    availableFrom,
    age,
    floor,
    bathrooms,
    parkingSpaces,
    facing,
    ownershipType,
    depositMax,
    roadWidthMinFt,
    pgGender,
    pgSharing,
    foodIncluded,
    acAvailable,
    wifiAvailable,
    workstationsMin,
    cabinsMin,
    amenities,
    postedBy,
    verifiedOnly,
    featuredOnly,
    hasPhotos,
    hasVideos,
    recentlyPostedDays,
    dynamic,
    bounds,
    polygon,
    lat,
    lng,
    radiusKm,
    view,
    sort,
    page,
    pageSize,
  }, warnings);

  return { filters: parsed, warnings, hasFatalError };
}

/**
 * Serializes validated search filters into a clean, canonical, shareable URL.
 */
export function serializeAdvancedSearchUrl(
  filters: Partial<AdvancedPropertySearchFilters>,
  basePath = "/properties"
): string {
  const params = new URLSearchParams();
  if (filters.purpose) params.set("purpose", filters.purpose);
  if (filters.category) params.set("category", filters.category);
  if (filters.type) params.set("type", filters.type);
  if (filters.types && filters.types.length > 0) {
    params.set("types", [...filters.types].sort().join(","));
  }
  if (filters.state) params.set("state", filters.state);
  if (filters.district) params.set("district", filters.district);
  if (filters.region) params.set("region", filters.region);
  if (filters.city) params.set("city", filters.city);
  if (filters.localities && filters.localities.length > 0) {
    params.set("localities", filters.localities.join(","));
  }
  if (filters.subLocality) params.set("subLocality", filters.subLocality);
  if (filters.q) params.set("q", filters.q);
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.bhk && filters.bhk.length > 0) {
    params.set("bhk", [...filters.bhk].sort((a, b) => a - b).join(","));
  }
  if (filters.minArea !== undefined || filters.maxArea !== undefined) {
    if (filters.areaMetric && filters.areaMetric !== "carpet") {
      params.set("areaMetric", filters.areaMetric);
    }
    if (filters.areaUnit && filters.areaUnit !== "SQFT") {
      params.set("areaUnit", filters.areaUnit);
    }
  }
  if (filters.minArea !== undefined) params.set("minArea", String(filters.minArea));
  if (filters.maxArea !== undefined) params.set("maxArea", String(filters.maxArea));
  if (filters.furnishing && filters.furnishing.length > 0) {
    params.set("furnishing", filters.furnishing.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.possession && filters.possession.length > 0) {
    params.set("possession", filters.possession.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.availableFrom) params.set("availableFrom", filters.availableFrom);
  if (filters.age && filters.age.length > 0) {
    params.set("age", filters.age.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.floor && filters.floor.length > 0) {
    params.set("floor", filters.floor.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.bathrooms !== undefined) params.set("bathrooms", String(filters.bathrooms));
  if (filters.parkingSpaces !== undefined) {
    params.set("parkingSpaces", String(filters.parkingSpaces));
  }
  if (filters.facing && filters.facing.length > 0) {
    params.set("facing", filters.facing.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.ownershipType) params.set("ownershipType", filters.ownershipType.toLowerCase());
  if (filters.depositMax !== undefined) params.set("depositMax", String(filters.depositMax));
  if (filters.roadWidthMinFt !== undefined) {
    params.set("roadWidthMinFt", String(filters.roadWidthMinFt));
  }
  if (filters.pgGender) params.set("pgGender", filters.pgGender.toLowerCase());
  if (filters.pgSharing && filters.pgSharing.length > 0) {
    params.set("pgSharing", filters.pgSharing.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.foodIncluded !== undefined) params.set("foodIncluded", String(filters.foodIncluded));
  if (filters.acAvailable !== undefined) params.set("acAvailable", String(filters.acAvailable));
  if (filters.wifiAvailable !== undefined) {
    params.set("wifiAvailable", String(filters.wifiAvailable));
  }
  if (filters.workstationsMin !== undefined) {
    params.set("workstationsMin", String(filters.workstationsMin));
  }
  if (filters.cabinsMin !== undefined) params.set("cabinsMin", String(filters.cabinsMin));
  if (filters.amenities && filters.amenities.length > 0) {
    params.set("amenities", filters.amenities.join(","));
  }
  if (filters.postedBy && filters.postedBy.length > 0) {
    params.set("postedBy", filters.postedBy.map((v) => v.toLowerCase()).join(","));
  }
  if (filters.verifiedOnly) params.set("verifiedOnly", "true");
  if (filters.featuredOnly) params.set("featuredOnly", "true");
  if (filters.hasPhotos) params.set("hasPhotos", "true");
  if (filters.hasVideos) params.set("hasVideos", "true");
  if (filters.recentlyPostedDays) {
    params.set("recentlyPostedDays", String(filters.recentlyPostedDays));
  }
  if (filters.dynamic) {
    for (const key of Object.keys(filters.dynamic).sort()) {
      const val = filters.dynamic[key];
      if (val === undefined) continue;
      params.set(
        `dyn_${key}`,
        Array.isArray(val) ? val.join(",") : String(val)
      );
    }
  }
  if (filters.bounds) {
    params.set(
      "bounds",
      [
        filters.bounds.minLat.toFixed(5),
        filters.bounds.minLng.toFixed(5),
        filters.bounds.maxLat.toFixed(5),
        filters.bounds.maxLng.toFixed(5),
      ].join(",")
    );
  }
  if (filters.polygon && filters.polygon.length >= 3) {
    params.set("polygon", serializePolygonParam(filters.polygon));
  }
  if (
    filters.lat !== undefined &&
    filters.lng !== undefined &&
    filters.radiusKm !== undefined
  ) {
    params.set("lat", filters.lat.toFixed(5));
    params.set("lng", filters.lng.toFixed(5));
    params.set("radiusKm", String(filters.radiusKm));
  }
  if (filters.view && filters.view !== "list") {
    params.set("view", filters.view);
  }
  if (filters.sort && filters.sort !== "relevance") {
    params.set("sort", filters.sort);
  }
  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.pageSize && filters.pageSize !== 12) {
    params.set("pageSize", String(filters.pageSize));
  }

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

// ---------------------------------------------------------------------------
// Admin Search Filter Config, Preset & User Saved Search Schemas
// ---------------------------------------------------------------------------

export const searchFilterItemConfigSchema = z
  .object({
    filterKey: z.string().trim().min(2).max(64).regex(/^[a-z][a-z0-9_]*$/),
    fieldDefinitionId: z.string().cuid().optional().nullable(),
    groupKey: coreFilterGroupKeySchema,
    displayLabel: safePlainText(1, 80),
    helpText: safeOptionalPlainText(240),
    controlType: filterPresentationControlSchema,
    displayOrder: z.number().int().min(0).max(500),
    isEnabled: z.boolean().default(true),
    isVisibleInBasic: z.boolean().default(true),
    isDefaultExpanded: z.boolean().default(false),
    defaultValueJson: z.unknown().optional().nullable(),
    quickSelectRangesJson: z.array(quickSelectRangeSchema).max(12).optional().nullable(),
    allowedOptionValues: z.array(z.string().trim().max(80)).max(40).default([]),
  })
  .strict();
export type SearchFilterItemConfigInput = z.infer<typeof searchFilterItemConfigSchema>;

export const adminSaveSearchFiltersSchema = z
  .object({
    purposeCode: z.enum(["BUY", "RENT", "LEASE"]).optional().nullable(),
    categorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
    propertyTypeSlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
    items: z.array(searchFilterItemConfigSchema).min(1).max(60),
  })
  .strict();

export const adminPublishSearchFiltersSchema = z
  .object({
    purposeCode: z.enum(["BUY", "RENT", "LEASE"]).optional().nullable(),
    categorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
    propertyTypeSlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
  })
  .strict();

export const searchPresetInputSchema = z
  .object({
    slug: z.string().trim().min(2).max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    label: safePlainText(2, 80),
    description: safeOptionalPlainText(240),
    purposeCode: z.enum(["BUY", "RENT", "LEASE"]),
    categorySlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
    propertyTypeSlug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional().nullable(),
    citySlug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/).optional().nullable(),
    icon: safeOptionalPlainText(40),
    filterParamsJson: advancedPropertySearchBaseSchema.partial(),
    displayOrder: z.number().int().min(0).max(500).default(0),
    isEnabled: z.boolean().default(true),
    isPublished: z.boolean().default(true),
  })
  .strict();

export const searchPresetUpdateSchema = searchPresetInputSchema.partial();

export const savedSearchCreateSchema = z
  .object({
    name: safePlainText(2, 80),
    filters: advancedPropertySearchBaseSchema.partial().strict(),
    alertFrequency: z.enum(["INSTANT", "DAILY", "WEEKLY", "OFF"]).default("OFF"),
  })
  .strict();

export const savedSearchUpdateSchema = z
  .object({
    name: safePlainText(2, 80).optional(),
    filters: advancedPropertySearchBaseSchema.partial().strict().optional(),
    alertFrequency: z.enum(["INSTANT", "DAILY", "WEEKLY", "OFF"]).optional(),
  })
  .strict()
  .refine(
    (v) => v.name !== undefined || v.filters !== undefined || v.alertFrequency !== undefined,
    "Provide at least one saved search field to update (name, filters, or alertFrequency)."
  );
