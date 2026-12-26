import {
  BHK_OPTIONS,
  BUY_BUDGET_BRACKETS,
  PG_SHARING_OPTIONS,
  POSSESSION_OPTIONS,
  RENT_BUDGET_BRACKETS,
  SEARCH_INTENT_TABS,
} from "@/lib/constants/marketplace";
import { formatIndianPrice } from "@/lib/utils/format";
import type { LocationSuggestionItem } from "@/types";
import {
  buildSearchQueryString,
  type PgSharingValue,
  type PossessionStatusValue,
  type PropertyTypeValue,
  type SearchIntentValue,
} from "@/validations/search";
import {
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

export const ALL_INDIA = "ALL_INDIA";

export type HeroPurpose = "buy" | "rent" | "lease";
export type HeroFurnishing = AdvancedPropertySearchFilters["furnishing"][number];
export type HeroPostedBy = AdvancedPropertySearchFilters["postedBy"][number];
export type HeroPgGender = NonNullable<AdvancedPropertySearchFilters["pgGender"]>;

export interface HeroSearchState {
  intent: SearchIntentValue;
  /** Commercial can be bought, rented or leased; every other category has one purpose. */
  commercialPurpose: HeroPurpose;
  city: string;
  citySlug?: string;
  regionSlug?: string;
  state?: string;
  district?: string;
  locality: string;
  types: string[];
  minBudget?: number;
  maxBudget?: number;
  bhk: number[];
  possession?: PossessionStatusValue;
  furnishing: HeroFurnishing[];
  postedBy: HeroPostedBy[];
  minArea?: number;
  maxArea?: number;
  pgSharing?: PgSharingValue;
  pgGender?: HeroPgGender;
  verifiedOnly: boolean;
  withPhotos: boolean;
}

export interface HeroTypeOption {
  id: string;
  label: string;
  /** Property type slugs in the catalogue. */
  slugs: readonly string[];
  /** Enum used by `/search` URLs. */
  legacy?: PropertyTypeValue;
  /** Commercial only: purposes this type is listed under. */
  purposes?: readonly HeroPurpose[];
}

const HOME_TYPES: readonly HeroTypeOption[] = [
  { id: "apartment", label: "Apartment / Flat", slugs: ["apartment"], legacy: "APARTMENT" },
  { id: "builder-floor", label: "Builder Floor", slugs: ["builder-floor"], legacy: "BUILDER_FLOOR" },
  { id: "independent-house", label: "Independent House", slugs: ["independent-house"], legacy: "INDEPENDENT_HOUSE" },
  { id: "villa", label: "Villa", slugs: ["villa"], legacy: "VILLA" },
  { id: "penthouse", label: "Penthouse", slugs: ["penthouse"], legacy: "PENTHOUSE" },
  { id: "studio", label: "1 RK / Studio", slugs: ["studio-apartment"], legacy: "STUDIO" },
];
const FARMHOUSE: HeroTypeOption = { id: "farmhouse", label: "Farmhouse", slugs: ["farmhouse"], legacy: "FARMHOUSE" };

const TYPE_OPTIONS: Record<SearchIntentValue, readonly HeroTypeOption[]> = {
  buy: [...HOME_TYPES, FARMHOUSE],
  rent: HOME_TYPES,
  // Project results filter on the enum, so only types it knows are offered.
  projects: [
    HOME_TYPES[0]!,
    HOME_TYPES[3]!,
    HOME_TYPES[4]!,
    { id: "plotted", label: "Plotted Development", slugs: ["residential-plot"], legacy: "RESIDENTIAL_PLOT" },
  ],
  commercial: [
    { id: "office", label: "Office Space", slugs: ["office-space"], legacy: "COMMERCIAL_OFFICE" },
    { id: "retail", label: "Shop / Showroom", slugs: ["commercial-shop", "retail-space", "showroom"], legacy: "RETAIL_SHOP" },
    {
      id: "coworking",
      label: "Co-working Space",
      slugs: ["dedicated-desk", "hot-desk", "managed-office", "private-cabin", "shared-office"],
      legacy: "CO_WORKING",
      purposes: ["rent", "lease"],
    },
    { id: "warehouse", label: "Warehouse / Logistics", slugs: ["logistics-facility", "warehouse"], legacy: "WAREHOUSE" },
    { id: "industrial", label: "Factory / Industrial Shed", slugs: ["factory", "industrial-shed"] },
    { id: "building", label: "Commercial Building", slugs: ["commercial-building"], purposes: ["buy", "lease"] },
  ],
  pg: [
    { id: "pg", label: "PG", slugs: ["boys-pg", "girls-pg", "unisex-pg"], legacy: "PG_ACCOMMODATION" },
    { id: "coliving", label: "Co-living Space", slugs: ["coliving-space"] },
    { id: "hostel", label: "Hostel", slugs: ["hostel"] },
    { id: "shared", label: "Shared Accommodation", slugs: ["shared-accommodation"] },
  ],
  plots: [
    { id: "residential-plot", label: "Residential Plot", slugs: ["residential-plot"], legacy: "RESIDENTIAL_PLOT" },
    { id: "commercial-land", label: "Commercial Plot / Land", slugs: ["commercial-land", "commercial-plot"] },
    { id: "agricultural-land", label: "Agricultural / Farm Land", slugs: ["agricultural-land", "farm-land"] },
    { id: "industrial-plot", label: "Industrial Plot", slugs: ["industrial-plot"] },
  ],
};

export const COMMERCIAL_PURPOSES: readonly { value: HeroPurpose; label: string }[] = [
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
  { value: "lease", label: "Lease" },
];

export const FURNISHING_OPTIONS: readonly { value: HeroFurnishing; label: string }[] = [
  { value: "FULLY_FURNISHED", label: "Furnished" },
  { value: "SEMI_FURNISHED", label: "Semi-furnished" },
  { value: "UNFURNISHED", label: "Unfurnished" },
];

export const POSTED_BY_OPTIONS: readonly { value: HeroPostedBy; label: string }[] = [
  { value: "OWNER", label: "Owner" },
  { value: "BROKER", label: "Broker" },
  { value: "BUILDER", label: "Builder" },
];

export const PG_GENDER_OPTIONS: readonly { value: HeroPgGender; label: string }[] = [
  { value: "BOYS", label: "Men" },
  { value: "GIRLS", label: "Women" },
  { value: "COED", label: "Unisex" },
];

const HOME_AREAS = [500, 800, 1000, 1500, 2000, 3000, 5000];
const COMMERCIAL_AREAS = [250, 500, 1000, 2500, 5000, 10000, 25000];
const PLOT_AREAS = [600, 1000, 1500, 2500, 5000, 10000, 43560];

const PG_BUDGETS = [5_000, 8_000, 10_000, 15_000, 20_000, 30_000, 50_000];
const COMMERCIAL_RENT_BUDGETS = [15_000, 25_000, 50_000, 100_000, 200_000, 500_000, 1_000_000];

export interface HeroFields {
  bhk: boolean;
  possession: boolean;
  furnishing: boolean;
  area: "carpet" | "plot" | null;
  postedBy: boolean;
  sharing: boolean;
  gender: boolean;
  purpose: boolean;
  listingChecks: boolean;
}

export function heroPurpose(state: Pick<HeroSearchState, "intent" | "commercialPurpose">): HeroPurpose {
  if (state.intent === "commercial") return state.commercialPurpose;
  return state.intent === "rent" || state.intent === "pg" ? "rent" : "buy";
}

/** Only the filters the results page applies for this category. */
export function heroFields(state: Pick<HeroSearchState, "intent" | "commercialPurpose" | "types">): HeroFields {
  const { intent } = state;
  const home = intent === "buy" || intent === "rent";
  const project = intent === "projects";
  const studioOnly = state.types.length === 1 && state.types[0] === "studio";
  return {
    bhk: project || (home && !studioOnly),
    possession: intent === "buy" || project || (intent === "commercial" && heroPurpose(state) === "buy"),
    furnishing: home || intent === "commercial",
    area: project || intent === "pg" ? null : intent === "plots" ? "plot" : "carpet",
    postedBy: !project,
    sharing: intent === "pg",
    gender: intent === "pg",
    purpose: intent === "commercial",
    listingChecks: !project,
  };
}

export function heroTypeOptions(state: Pick<HeroSearchState, "intent" | "commercialPurpose">) {
  const purpose = heroPurpose(state);
  return TYPE_OPTIONS[state.intent].filter((option) => !option.purposes || option.purposes.includes(purpose));
}

type BudgetScale = "sale" | "home-rent" | "pg-rent" | "commercial-rent";

function budgetScale(state: Pick<HeroSearchState, "intent" | "commercialPurpose">): BudgetScale {
  if (heroPurpose(state) === "buy") return "sale";
  return state.intent === "pg" ? "pg-rent" : state.intent === "commercial" ? "commercial-rent" : "home-rent";
}

export function isMonthlyBudget(state: Pick<HeroSearchState, "intent" | "commercialPurpose">) {
  return budgetScale(state) !== "sale";
}

export function heroBudgetSteps(state: Pick<HeroSearchState, "intent" | "commercialPurpose">): number[] {
  switch (budgetScale(state)) {
    case "sale":
      return BUY_BUDGET_BRACKETS.map((item) => item.value);
    case "home-rent":
      return RENT_BUDGET_BRACKETS.map((item) => item.value);
    case "pg-rent":
      return PG_BUDGETS;
    case "commercial-rent":
      return COMMERCIAL_RENT_BUDGETS;
  }
}

export function heroAreaSteps(intent: SearchIntentValue): number[] {
  return intent === "plots" ? PLOT_AREAS : intent === "commercial" ? COMMERCIAL_AREAS : HOME_AREAS;
}

export const formatBudget = (value: number) => formatIndianPrice(value).compactFormatted;

export const formatArea = (value: number) =>
  value === 43560 ? "1 acre" : `${value.toLocaleString("en-IN")} sq ft`;

export function createHeroState(input: Partial<HeroSearchState> = {}): HeroSearchState {
  return {
    intent: "buy",
    commercialPurpose: "lease",
    city: ALL_INDIA,
    locality: "",
    types: [],
    bhk: [],
    furnishing: [],
    postedBy: [],
    verifiedOnly: false,
    withPhotos: false,
    ...input,
  };
}

/** `/search` URLs carry property type enums; the form works with option ids. */
export function typeIdsFromLegacy(intent: SearchIntentValue, types: readonly PropertyTypeValue[]): string[] {
  return TYPE_OPTIONS[intent].filter((o) => o.legacy && types.includes(o.legacy)).map((o) => o.id);
}

/** Drops anything the current category does not support, so it can never reach the URL. */
export function sanitizeHeroState(state: HeroSearchState): HeroSearchState {
  const allowed = new Set(heroTypeOptions(state).map((option) => option.id));
  const types = state.types.filter((id) => allowed.has(id));
  const fields = heroFields({ ...state, types });
  return {
    ...state,
    types,
    bhk: fields.bhk ? state.bhk : [],
    possession: fields.possession ? state.possession : undefined,
    furnishing: fields.furnishing ? state.furnishing : [],
    postedBy: fields.postedBy ? state.postedBy : [],
    minArea: fields.area ? state.minArea : undefined,
    maxArea: fields.area ? state.maxArea : undefined,
    pgSharing: fields.sharing ? state.pgSharing : undefined,
    pgGender: fields.gender ? state.pgGender : undefined,
    verifiedOnly: fields.listingChecks && state.verifiedOnly,
    withPhotos: fields.listingChecks && state.withPhotos,
  };
}

/** Applies a category or purpose change and keeps only selections that still make sense. */
export function switchHeroCategory(
  state: HeroSearchState,
  next: Partial<Pick<HeroSearchState, "intent" | "commercialPurpose">>,
): HeroSearchState {
  const merged = { ...state, ...next };
  const sameBudget = budgetScale(state) === budgetScale(merged);
  // Plot, home and commercial sizes sit on different scales even when the unit is the same.
  const sameArea =
    state.intent === merged.intent ||
    ([state.intent, merged.intent].every((intent) => intent === "buy" || intent === "rent"));
  return sanitizeHeroState({
    ...merged,
    minBudget: sameBudget ? state.minBudget : undefined,
    maxBudget: sameBudget ? state.maxBudget : undefined,
    minArea: sameArea ? state.minArea : undefined,
    maxArea: sameArea ? state.maxArea : undefined,
  });
}

const NO_PLACE = { citySlug: undefined, regionSlug: undefined, state: undefined, district: undefined } as const;

export function applyHeroCity(state: HeroSearchState, city: string): HeroSearchState {
  return { ...state, ...NO_PLACE, city };
}

/** Fills the location fields from a chosen suggestion. */
export function applyHeroSuggestion(state: HeroSearchState, item: LocationSuggestionItem): HeroSearchState {
  const base = { ...state, ...NO_PLACE, locality: "" };
  switch (item.kind) {
    case "SEARCH_REGION":
      return { ...base, city: item.city, regionSlug: item.slug };
    case "CITY":
      return { ...base, city: item.city, citySlug: item.slug };
    case "STATE":
      return { ...base, city: ALL_INDIA, state: item.state };
    case "DISTRICT":
      return { ...base, city: ALL_INDIA, state: item.state, district: item.district ?? item.city };
    case "PROJECT":
      return { ...base, city: item.city && item.city !== "India" ? item.city : ALL_INDIA, locality: item.locality };
    default:
      return { ...base, city: item.city || ALL_INDIA, locality: item.locality };
  }
}

/**
 * Someone who types a city name and presses Enter means that city. Without this, "Mumbai" would be
 * searched as a locality and find nothing.
 */
export function resolveTypedPlace(
  state: HeroSearchState,
  suggestions: readonly LocationSuggestionItem[] = [],
  cityNames: readonly string[] = [],
): HeroSearchState {
  const typed = state.locality.trim().toLowerCase();
  if (!typed) return state;
  const match = suggestions.find(
    (item) =>
      (item.kind === "CITY" || item.kind === "SEARCH_REGION") &&
      [item.city, item.matchedAlias].some((name) => name?.toLowerCase() === typed),
  );
  if (match) return applyHeroSuggestion(state, match);
  const known = cityNames.find((name) => name.toLowerCase() === typed);
  return known ? { ...applyHeroCity(state, known), locality: "" } : state;
}

const CATEGORY_SLUG = {
  buy: "residential",
  rent: "residential",
  commercial: "commercial",
  pg: "pg-coliving",
  plots: "land-plots",
} as const;

/** The results URL for the current selections. */
export function buildHeroSearchUrl(input: HeroSearchState): string {
  const state = sanitizeHeroState(input);
  const city = state.city === ALL_INDIA ? undefined : state.city;
  // `localities` is comma separated, so a comma inside one name would split it.
  const locality = state.locality.replaceAll(",", " ").replace(/\s+/g, " ").trim() || undefined;
  const options = heroTypeOptions(state).filter((option) => state.types.includes(option.id));

  if (state.intent === "projects") {
    return `/search?${buildSearchQueryString({
      intent: "projects",
      state: state.state,
      city,
      // Projects have no district filter; their text search covers city and locality names.
      locality: locality ?? state.district,
      propertyType: options.flatMap((option) => (option.legacy ? [option.legacy] : [])),
      minPrice: state.minBudget,
      maxPrice: state.maxBudget,
      // `/search` matches bedrooms exactly, so "5+" has to name each value it accepts.
      bhk: state.bhk.flatMap((n) => (n >= 5 ? [5, 6, 7, 8, 9, 10] : [n])).sort((a, b) => a - b),
      status: state.possession,
    })}`;
  }

  const fields = heroFields(state);
  const slugs = options.flatMap((option) => option.slugs);
  return serializeAdvancedSearchUrl(
    {
      purpose: heroPurpose(state),
      category: CATEGORY_SLUG[state.intent],
      type: slugs.length === 1 ? slugs[0] : undefined,
      types: slugs.length > 1 ? slugs : undefined,
      state: state.state,
      district: state.district,
      region: state.regionSlug,
      city: state.regionSlug ? undefined : city && (state.citySlug ?? city),
      localities: locality ? [locality] : undefined,
      minPrice: state.minBudget,
      maxPrice: state.maxBudget,
      bhk: state.bhk,
      areaMetric: fields.area ?? undefined,
      minArea: state.minArea,
      maxArea: state.maxArea,
      furnishing: state.furnishing,
      possession: state.possession ? [state.possession] : undefined,
      pgGender: state.pgGender,
      pgSharing: state.pgSharing ? [state.pgSharing] : undefined,
      postedBy: state.postedBy,
      verifiedOnly: state.verifiedOnly,
      hasPhotos: state.withPhotos,
    },
    "/properties",
  );
}

/** Where "Advanced Filters" leads: the results page's full filter set, with selections kept. */
export function heroAdvancedFiltersHref(state: HeroSearchState): string {
  if (state.intent !== "projects") return buildHeroSearchUrl(state);
  return state.city === ALL_INDIA ? "/projects" : `/projects?city=${encodeURIComponent(state.city)}`;
}

export interface HeroAppliedFilter {
  id: string;
  label: string;
  /** `bar`: shown in the main row on desktop. `panel`: behind "More filters". */
  place: "bar" | "panel";
  remove: (state: HeroSearchState) => HeroSearchState;
}

const without = <T,>(list: readonly T[], value: T) => list.filter((item) => item !== value);
const labelOf = <T,>(options: readonly { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? String(value);

function rangeLabel(min: number | undefined, max: number | undefined, format: (value: number) => string) {
  if (min !== undefined && max !== undefined) return `${format(min)} to ${format(max)}`;
  return min !== undefined ? `From ${format(min)}` : `Up to ${format(max!)}`;
}

export function heroAppliedFilters(state: HeroSearchState): HeroAppliedFilter[] {
  const list: HeroAppliedFilter[] = [];
  const add = (id: string, label: string, place: HeroAppliedFilter["place"], remove: HeroAppliedFilter["remove"]) =>
    list.push({ id, label, place, remove });

  for (const option of heroTypeOptions(state)) {
    if (state.types.includes(option.id)) {
      add(`type-${option.id}`, option.label, "bar", (s) => ({ ...s, types: without(s.types, option.id) }));
    }
  }
  if (state.minBudget !== undefined || state.maxBudget !== undefined) {
    add(
      "budget",
      rangeLabel(state.minBudget, state.maxBudget, formatBudget) + (isMonthlyBudget(state) ? " / month" : ""),
      "bar",
      (s) => ({ ...s, minBudget: undefined, maxBudget: undefined }),
    );
  }
  for (const value of state.bhk) {
    add(`bhk-${value}`, labelOf(BHK_OPTIONS, value as 1), "bar", (s) => ({ ...s, bhk: without(s.bhk, value) }));
  }
  if (state.pgSharing) {
    add("sharing", labelOf(PG_SHARING_OPTIONS, state.pgSharing), "bar", (s) => ({ ...s, pgSharing: undefined }));
  }
  if (state.possession) {
    add("possession", labelOf(POSSESSION_OPTIONS, state.possession), "panel", (s) => ({ ...s, possession: undefined }));
  }
  if (state.minArea !== undefined || state.maxArea !== undefined) {
    // Plot size is plots' main-row control.
    add("area", rangeLabel(state.minArea, state.maxArea, formatArea), state.intent === "plots" ? "bar" : "panel", (s) => ({
      ...s,
      minArea: undefined,
      maxArea: undefined,
    }));
  }
  for (const value of state.furnishing) {
    add(`furnishing-${value}`, labelOf(FURNISHING_OPTIONS, value), "panel", (s) => ({ ...s, furnishing: without(s.furnishing, value) }));
  }
  if (state.pgGender) {
    add("gender", `Residents: ${labelOf(PG_GENDER_OPTIONS, state.pgGender).toLowerCase()}`, "panel", (s) => ({ ...s, pgGender: undefined }));
  }
  for (const value of state.postedBy) {
    add(`posted-${value}`, `Posted by ${labelOf(POSTED_BY_OPTIONS, value).toLowerCase()}`, "panel", (s) => ({ ...s, postedBy: without(s.postedBy, value) }));
  }
  if (state.verifiedOnly) add("verified", "Verified only", "panel", (s) => ({ ...s, verifiedOnly: false }));
  if (state.withPhotos) add("photos", "With photos", "panel", (s) => ({ ...s, withPhotos: false }));
  return list;
}

export function clearHeroFilters(state: HeroSearchState): HeroSearchState {
  return createHeroState({ intent: state.intent, commercialPurpose: state.commercialPurpose, city: state.city });
}

export function describeHeroSearch(state: HeroSearchState): string {
  const tab = SEARCH_INTENT_TABS.find((item) => item.intent === state.intent)!;
  const purpose = state.intent === "commercial" ? ` (${labelOf(COMMERCIAL_PURPOSES, state.commercialPurpose)})` : "";
  const place = state.state
    ? [state.district, state.state].filter(Boolean).join(", ")
    : state.city === ALL_INDIA
      ? "All India"
      : state.city;
  const filters = heroAppliedFilters(state).map((item) => item.label);
  return [`${tab.label}${purpose}`, place, state.locality.trim(), ...filters.slice(0, 3)].filter(Boolean).join(" · ");
}
