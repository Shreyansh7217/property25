import { z } from "zod";
import { parseKeepingValid } from "./salvage";

export const transactionTypeSchema = z.enum([
  "BUY",
  "RENT",
  "COMMERCIAL",
  "PG",
  "PLOT",
]);

export const searchIntentSchema = z.enum([
  "buy",
  "rent",
  "projects",
  "commercial",
  "pg",
  "plots",
]);

export const propertyCategorySchema = z.enum([
  "RESIDENTIAL",
  "COMMERCIAL",
  "PLOT_LAND",
  "PG_COLIVING",
]);

export const propertyTypeSchema = z.enum([
  "APARTMENT",
  "INDEPENDENT_HOUSE",
  "VILLA",
  "FARMHOUSE",
  "BUILDER_FLOOR",
  "PENTHOUSE",
  "STUDIO",
  "RESIDENTIAL_PLOT",
  "COMMERCIAL_OFFICE",
  "RETAIL_SHOP",
  "WAREHOUSE",
  "CO_WORKING",
  "PG_ACCOMMODATION",
]);

export const possessionStatusSchema = z.enum([
  "READY_TO_MOVE",
  "UNDER_CONSTRUCTION",
  "NEW_LAUNCH",
]);

export const furnishingStatusSchema = z.enum([
  "UNFURNISHED",
  "SEMI_FURNISHED",
  "FULLY_FURNISHED",
]);

export const pgSharingSchema = z.enum([
  "PRIVATE_ROOM",
  "TWIN_SHARING",
  "TRIPLE_SHARING",
  "COLIVING_SUITE",
]);

export const listedByFilterSchema = z.enum(["OWNER", "BROKER", "BUILDER"]);

export const sortOptionSchema = z.enum([
  "RELEVANCE",
  "PRICE_ASC",
  "PRICE_DESC",
  "AREA_ASC",
  "AREA_DESC",
  "NEWEST",
]);

export const propertySearchFilterSchema = z
  .object({
    transactionType: transactionTypeSchema.default("BUY"),
    intent: searchIntentSchema.optional(),
    state: z.string().trim().max(100).optional(),
    district: z.string().trim().max(100).optional(),
    city: z.string().trim().max(80).optional(),
    localityQuery: z.string().trim().max(140).optional(),
    propertyTypes: z.array(propertyTypeSchema).max(12).default([]),
    minBudget: z.number().nonnegative().optional(),
    maxBudget: z.number().nonnegative().optional(),
    bedrooms: z.array(z.number().int().min(1).max(10)).max(6).default([]),
    possessionStatus: possessionStatusSchema.optional(),
    furnishingStatus: furnishingStatusSchema.optional(),
    pgSharing: pgSharingSchema.optional(),
    listedBy: listedByFilterSchema.optional(),
    reraVerifiedOnly: z.boolean().default(false),
    sortBy: sortOptionSchema.default("RELEVANCE"),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(50).default(12),
  })
  .refine(
    (data) => {
      if (data.minBudget !== undefined && data.maxBudget !== undefined) {
        return data.maxBudget >= data.minBudget;
      }
      return true;
    },
    {
      message: "Maximum budget must be greater than or equal to minimum budget.",
      path: ["maxBudget"],
    }
  );

export type PropertySearchFilters = z.infer<typeof propertySearchFilterSchema>;
export type TransactionTypeValue = z.infer<typeof transactionTypeSchema>;
export type SearchIntentValue = z.infer<typeof searchIntentSchema>;
export type PropertyCategoryValue = z.infer<typeof propertyCategorySchema>;
export type PropertyTypeValue = z.infer<typeof propertyTypeSchema>;
export type PossessionStatusValue = z.infer<typeof possessionStatusSchema>;
export type FurnishingStatusValue = z.infer<typeof furnishingStatusSchema>;
export type PgSharingValue = z.infer<typeof pgSharingSchema>;
export type ListedByFilterValue = z.infer<typeof listedByFilterSchema>;
export type SortOptionValue = z.infer<typeof sortOptionSchema>;

export interface SearchUrlQueryInput {
  intent?: SearchIntentValue;
  state?: string;
  district?: string;
  city?: string;
  locality?: string;
  propertyType?: PropertyTypeValue | PropertyTypeValue[];
  minPrice?: number;
  maxPrice?: number;
  bhk?: number | number[];
  status?: PossessionStatusValue;
  sharing?: PgSharingValue;
  listedBy?: ListedByFilterValue;
  reraVerifiedOnly?: boolean;
  sort?: SortOptionValue;
  page?: number;
}

/**
 * Maps a UI search intent ("buy" | "rent" | "projects" | "commercial" | "pg" | "plots")
 * to its corresponding database TransactionType.
 */
export function intentToTransactionType(
  intent: SearchIntentValue
): TransactionTypeValue {
  switch (intent) {
    case "rent":
      return "RENT";
    case "commercial":
      return "COMMERCIAL";
    case "pg":
      return "PG";
    case "plots":
      return "PLOT";
    case "projects":
    case "buy":
    default:
      return "BUY";
  }
}

/**
 * Maps a database TransactionType to the default URL intent param.
 */
export function transactionTypeToIntent(
  transactionType: TransactionTypeValue
): SearchIntentValue {
  switch (transactionType) {
    case "RENT":
      return "rent";
    case "COMMERCIAL":
      return "commercial";
    case "PG":
      return "pg";
    case "PLOT":
      return "plots";
    case "BUY":
    default:
      return "buy";
  }
}

/**
 * Builds a clean, canonical URL query string for `/search?...`.
 * Strips irrelevant fields (e.g. omits BHK for plots, commercial, or PG).
 */
export function buildSearchQueryString(input: SearchUrlQueryInput): string {
  const params = new URLSearchParams();
  const intent: SearchIntentValue = input.intent ?? "buy";
  params.set("intent", intent);

  if (input.state && input.state.trim() !== "") {
    params.set("state", input.state.trim());
  }

  if (input.district && input.district.trim() !== "") {
    params.set("district", input.district.trim());
  }

  if (input.city && input.city.trim() !== "" && input.city !== "ALL_INDIA") {
    params.set("city", input.city.trim());
  }

  if (input.locality && input.locality.trim() !== "") {
    params.set("locality", input.locality.trim());
  }

  const types = Array.isArray(input.propertyType)
    ? input.propertyType
    : input.propertyType
      ? [input.propertyType]
      : [];
  if (types.length > 0) {
    params.set("propertyType", types.join(","));
  }

  if (
    input.minPrice !== undefined &&
    Number.isFinite(input.minPrice) &&
    input.minPrice > 0
  ) {
    params.set("minPrice", String(Math.round(input.minPrice)));
  }

  if (
    input.maxPrice !== undefined &&
    Number.isFinite(input.maxPrice) &&
    input.maxPrice > 0
  ) {
    params.set("maxPrice", String(Math.round(input.maxPrice)));
  }

  // Only include BHK for residential Buy / Rent / Projects intents (never for plots, commercial, or PG)
  const supportsBhk =
    intent === "buy" || intent === "rent" || intent === "projects";
  if (supportsBhk && input.bhk !== undefined) {
    const bhkList = (Array.isArray(input.bhk) ? input.bhk : [input.bhk]).filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= 10
    );
    if (bhkList.length > 0) {
      params.set("bhk", bhkList.join(","));
    }
  }

  if (input.status && intent !== "pg") {
    params.set("status", input.status);
  }

  if (input.sharing && intent === "pg") {
    params.set("sharing", input.sharing);
  }

  if (input.listedBy) {
    params.set("listedBy", input.listedBy);
  }

  if (input.reraVerifiedOnly) {
    params.set("rera", "true");
  }

  if (input.sort && input.sort !== "RELEVANCE") {
    params.set("sort", input.sort);
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  return params.toString();
}

export interface ParsedSearchUrlResult {
  filters: PropertySearchFilters;
  intent: SearchIntentValue;
  isValid: boolean;
  validationErrors: string[];
}

/**
 * Safely parses and validates raw URL search parameters from Next.js `searchParams`.
 */
export function parseSearchUrlParams(
  rawParams: Record<string, string | string[] | undefined>
): ParsedSearchUrlResult {
  const validationErrors: string[] = [];

  const getFirst = (val: string | string[] | undefined): string | undefined =>
    Array.isArray(val) ? val[0] : val;

  const rawIntent = getFirst(rawParams.intent)?.toLowerCase();
  const rawTransactionType = getFirst(rawParams.transactionType)?.toUpperCase();

  let intent: SearchIntentValue = "buy";
  if (rawIntent) {
    const parsedIntent = searchIntentSchema.safeParse(rawIntent);
    if (parsedIntent.success) {
      intent = parsedIntent.data;
    } else {
      validationErrors.push(`Unsupported search intent "${rawIntent}". Defaulted to Buy.`);
    }
  } else if (rawTransactionType) {
    const parsedTx = transactionTypeSchema.safeParse(rawTransactionType);
    if (parsedTx.success) {
      intent = transactionTypeToIntent(parsedTx.data);
    }
  }

  const transactionType = intentToTransactionType(intent);

  const state = getFirst(rawParams.state)?.trim() || undefined;
  const district = getFirst(rawParams.district)?.trim() || undefined;
  const city = getFirst(rawParams.city)?.trim() || undefined;
  const localityQuery =
    (getFirst(rawParams.locality) ?? getFirst(rawParams.localityQuery))?.trim() ||
    undefined;

  const rawPropertyType = getFirst(rawParams.propertyType);
  const propertyTypes: PropertyTypeValue[] = [];
  if (rawPropertyType) {
    for (const token of rawPropertyType.split(",")) {
      const check = propertyTypeSchema.safeParse(token.trim().toUpperCase());
      if (check.success) {
        propertyTypes.push(check.data);
      } else if (token.trim() !== "") {
        validationErrors.push(`Ignored invalid propertyType "${token.trim()}".`);
      }
    }
  }

  const parsePriceParam = (
    raw: string | undefined,
    label: string
  ): number | undefined => {
    if (!raw || raw.trim() === "") return undefined;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
      validationErrors.push(`Invalid ${label} parameter "${raw}".`);
      return undefined;
    }
    return num;
  };

  const minBudget = parsePriceParam(
    getFirst(rawParams.minPrice) ?? getFirst(rawParams.minBudget),
    "minimum price"
  );
  const maxBudget = parsePriceParam(
    getFirst(rawParams.maxPrice) ?? getFirst(rawParams.maxBudget),
    "maximum price"
  );

  const bedrooms: number[] = [];
  const rawBhk = getFirst(rawParams.bhk);
  if (rawBhk && (intent === "buy" || intent === "rent" || intent === "projects")) {
    for (const part of rawBhk.split(",")) {
      const n = Number(part.trim());
      if (Number.isInteger(n) && n >= 1 && n <= 10) {
        bedrooms.push(n);
      } else if (part.trim() !== "") {
        validationErrors.push(`Ignored invalid BHK value "${part.trim()}".`);
      }
    }
  }

  let possessionStatus: PossessionStatusValue | undefined;
  const rawStatus = getFirst(rawParams.status)?.toUpperCase();
  if (rawStatus) {
    const check = possessionStatusSchema.safeParse(rawStatus);
    if (check.success) {
      possessionStatus = check.data;
    } else {
      validationErrors.push(`Ignored invalid status "${rawStatus}".`);
    }
  }

  let pgSharing: PgSharingValue | undefined;
  const rawSharing = getFirst(rawParams.sharing)?.toUpperCase();
  if (rawSharing) {
    const check = pgSharingSchema.safeParse(rawSharing);
    if (check.success) {
      pgSharing = check.data;
    } else {
      validationErrors.push(`Ignored invalid PG sharing option "${rawSharing}".`);
    }
  }

  let listedBy: ListedByFilterValue | undefined;
  const rawListedBy = getFirst(rawParams.listedBy)?.toUpperCase();
  if (rawListedBy) {
    const check = listedByFilterSchema.safeParse(rawListedBy);
    if (check.success) {
      listedBy = check.data;
    } else {
      validationErrors.push(`Ignored invalid lister filter "${rawListedBy}".`);
    }
  }

  const reraParam =
    getFirst(rawParams.rera) ?? getFirst(rawParams.reraVerifiedOnly);
  const reraVerifiedOnly = reraParam === "true" || reraParam === "1";

  let sortBy: SortOptionValue = "RELEVANCE";
  const rawSort = (
    getFirst(rawParams.sort) ?? getFirst(rawParams.sortBy)
  )?.toUpperCase();
  if (rawSort) {
    const check = sortOptionSchema.safeParse(rawSort);
    if (check.success) {
      sortBy = check.data;
    } else {
      validationErrors.push(`Ignored invalid sort option "${rawSort}".`);
    }
  }

  let page = 1;
  const rawPage = getFirst(rawParams.page);
  if (rawPage) {
    const parsedPage = Number(rawPage);
    if (Number.isInteger(parsedPage) && parsedPage >= 1) {
      page = parsedPage;
    } else {
      validationErrors.push(`Invalid page "${rawPage}". Defaulted to page 1.`);
    }
  }

  const candidate = {
    transactionType,
    intent,
    state,
    district,
    city,
    localityQuery,
    propertyTypes,
    minBudget,
    maxBudget,
    bedrooms,
    possessionStatus,
    pgSharing,
    listedBy,
    reraVerifiedOnly,
    sortBy,
    page,
    pageSize: 12,
  };

  const validated = propertySearchFilterSchema.safeParse(candidate);
  if (validated.success) {
    return { filters: validated.data, intent, isValid: validationErrors.length === 0, validationErrors };
  }

  // A reversed budget says nothing reliable about either end, so both are dropped.
  const reversedBudget =
    minBudget !== undefined && maxBudget !== undefined && maxBudget < minBudget;
  if (reversedBudget) {
    validationErrors.push("Maximum budget must be greater than or equal to minimum budget.");
  }
  return {
    filters: parseKeepingValid(
      propertySearchFilterSchema,
      reversedBudget ? { ...candidate, minBudget: undefined, maxBudget: undefined } : candidate,
      validationErrors
    ),
    intent,
    isValid: false,
    validationErrors,
  };
}

// ---------------------------------------------------------------------------
// Prompt 05 -> Prompt 06 Typed Discovery & Advanced Filter Readiness Contract
// ---------------------------------------------------------------------------

export const propertyDiscoveryQuerySchema = z.object({
  purpose: z.enum(["buy", "rent", "lease"]).optional(),
  category: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/i).optional(),
  type: z.string().trim().min(2).max(100).regex(/^[a-z0-9-_]+$/i).optional(),
  region: z.string().trim().min(2).max(120).optional(),
  city: z.string().trim().min(2).max(120).optional(),
  locality: z.string().trim().min(2).max(140).optional(),
  subLocality: z.string().trim().min(2).max(140).optional(),
  minBudget: z.coerce.number().nonnegative().optional(),
  maxBudget: z.coerce.number().nonnegative().optional(),
  bhk: z.array(z.coerce.number().int().min(1).max(10)).max(6).optional(),
  minAreaSqft: z.coerce.number().positive().optional(),
  maxAreaSqft: z.coerce.number().positive().optional(),
  furnishing: furnishingStatusSchema.optional(),
  possession: possessionStatusSchema.optional(),
  amenities: z.array(z.string().trim().max(64)).max(25).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type PropertyDiscoveryQuery = z.infer<typeof propertyDiscoveryQuerySchema>;

export function buildPropertyDiscoveryUrl(input: {
  purpose?: string | null;
  category?: string | null;
  type?: string | null;
  region?: string | null;
  city?: string | null;
  locality?: string | null;
  subLocality?: string | null;
}): string {
  const params = new URLSearchParams();
  if (input.purpose) params.set("purpose", input.purpose.toLowerCase());
  if (input.category) params.set("category", input.category.toLowerCase());
  if (input.type) params.set("type", input.type.toLowerCase());
  if (input.region) params.set("region", input.region.toLowerCase());
  if (input.city) params.set("city", input.city.toLowerCase());
  if (input.locality) params.set("locality", input.locality.toLowerCase());
  if (input.subLocality) params.set("subLocality", input.subLocality.toLowerCase());
  const qs = params.toString();
  return qs ? `/properties?${qs}` : "/properties";
}
