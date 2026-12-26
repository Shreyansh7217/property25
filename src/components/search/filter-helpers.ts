import { formatIndianPrice } from "@/lib/utils/format";
import type { ResolvedSearchFilterSchema } from "@/modules/search/filter-resolver";
import type { ResolvedSearchLocationScope } from "@/modules/search/query-compiler";
import {
  ADVANCED_SORT_OPTIONS,
  AREA_METRICS,
  SEARCH_AREA_UNITS,
  type AdvancedPropertySearchFilters,
  type AdvancedSortValue,
  type AreaMetricValue,
  type SearchAreaUnitValue,
} from "@/validations/search-config";

export const SORT_OPTION_LABELS: Record<AdvancedSortValue, string> = {
  relevance: "Relevance",
  newest: "Newest Listings",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  area_desc: "Area: Largest First",
  area_asc: "Area: Smallest First",
};

export const SORT_OPTIONS_LIST: Array<{ value: AdvancedSortValue; label: string }> =
  ADVANCED_SORT_OPTIONS.map((value) => ({
    value,
    label: SORT_OPTION_LABELS[value],
  }));

export const AREA_METRIC_LABELS: Record<AreaMetricValue, string> = {
  carpet: "Carpet Area",
  built_up: "Built-up Area",
  super_built_up: "Super Built-up",
  plot: "Plot Area",
};

export const AREA_UNIT_LABELS: Record<SearchAreaUnitValue, string> = {
  SQFT: "Sq. Ft.",
  SQYD: "Sq. Yd.",
  SQMT: "Sq. Mtr.",
  ACRE: "Acres",
  HECTARE: "Hectares",
};

export interface ActiveFilterChip {
  id: string;
  key: string;
  value?: string;
  label: string;
}

export function createDefaultSearchFilters(
  overrides?: Partial<AdvancedPropertySearchFilters>
): AdvancedPropertySearchFilters {
  return {
    purpose: "buy",
    category: "residential",
    localities: [],
    bhk: [],
    types: [],
    areaMetric: "carpet",
    areaUnit: "SQFT",
    furnishing: [],
    possession: [],
    age: [],
    floor: [],
    facing: [],
    pgSharing: [],
    amenities: [],
    postedBy: [],
    verifiedOnly: false,
    featuredOnly: false,
    hasPhotos: false,
    hasVideos: false,
    dynamic: {},
    sort: "relevance",
    page: 1,
    pageSize: 12,
    ...overrides,
  };
}

export function formatBudgetLabel(amountInr: number): string {
  return formatIndianPrice(amountInr).compactFormatted;
}

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function extractActiveFilterChips(
  filters: AdvancedPropertySearchFilters,
  schema: ResolvedSearchFilterSchema,
  locationScope?: ResolvedSearchLocationScope | null
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (filters.q) {
    chips.push({ id: "q", key: "q", label: `Keyword: "${filters.q}"` });
  }
  if (filters.state) {
    chips.push({ id: "state", key: "state", label: filters.state });
  }
  if (filters.district) {
    chips.push({
      id: "district",
      key: "district",
      label: `${filters.district} District`,
    });
  }
  if (filters.region) {
    const regionLabel =
      locationScope?.canonicalRegionName ?? formatSlugLabel(filters.region);
    chips.push({ id: "region", key: "region", label: regionLabel });
  }
  if (filters.city) {
    const cityLabel =
      locationScope?.canonicalCityName ??
      (filters.city.includes("-") ? formatSlugLabel(filters.city) : filters.city);
    chips.push({ id: "city", key: "city", label: cityLabel });
  }
  for (const loc of filters.localities) {
    chips.push({ id: `loc:${loc}`, key: "locality", value: loc, label: loc });
  }
  if (filters.bounds) {
    chips.push({ id: "bounds", key: "bounds", label: "Selected Map Area" });
  }
  if (filters.polygon && filters.polygon.length >= 3) {
    chips.push({
      id: "polygon",
      key: "polygon",
      label: `Drawn Area (${filters.polygon.length} pts)`,
    });
  }
  if (
    filters.lat !== undefined &&
    filters.lng !== undefined &&
    filters.radiusKm !== undefined
  ) {
    chips.push({
      id: "radius",
      key: "radius",
      label: `Within ${filters.radiusKm} km (straight-line)`,
    });
  }
  if (filters.type && !filters.types.includes(filters.type)) {
    chips.push({
      id: `singleType:${filters.type}`,
      key: "singleType",
      value: filters.type,
      label: formatSlugLabel(filters.type),
    });
  }
  for (const t of filters.types) {
    chips.push({
      id: `type:${t}`,
      key: "types",
      value: t,
      label: formatSlugLabel(t),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const minStr =
      filters.minPrice !== undefined ? formatBudgetLabel(filters.minPrice) : "Any";
    const maxStr =
      filters.maxPrice !== undefined ? formatBudgetLabel(filters.maxPrice) : "Any";
    chips.push({
      id: "budget",
      key: "budget",
      label:
        filters.minPrice !== undefined && filters.maxPrice !== undefined
          ? `${minStr} – ${maxStr}`
          : filters.minPrice !== undefined
            ? `From ${minStr}`
            : `Up to ${maxStr}`,
    });
  }
  for (const b of filters.bhk) {
    chips.push({
      id: `bhk:${b}`,
      key: "bhk",
      value: String(b),
      label: b === 0 ? "Studio / 1 RK" : b >= 5 ? "5+ BHK" : `${b} BHK`,
    });
  }
  if (filters.minArea !== undefined || filters.maxArea !== undefined) {
    const unit = AREA_UNIT_LABELS[filters.areaUnit];
    const metric = AREA_METRIC_LABELS[filters.areaMetric];
    chips.push({
      id: "area",
      key: "area",
      label: `${metric}: ${filters.minArea ?? "0"}–${filters.maxArea ?? "Any"} ${unit}`,
    });
  }
  for (const val of filters.furnishing) {
    chips.push({
      id: `furnishing:${val}`,
      key: "furnishing",
      value: val,
      label: formatEnumLabel(val),
    });
  }
  for (const val of filters.possession) {
    chips.push({
      id: `possession:${val}`,
      key: "possession",
      value: val,
      label: formatEnumLabel(val),
    });
  }
  if (filters.availableFrom) {
    chips.push({
      id: "availableFrom",
      key: "availableFrom",
      label: `Available by ${filters.availableFrom}`,
    });
  }
  for (const val of filters.age) {
    chips.push({
      id: `age:${val}`,
      key: "age",
      value: val,
      label: `Age: ${formatEnumLabel(val)}`,
    });
  }
  for (const val of filters.floor) {
    chips.push({
      id: `floor:${val}`,
      key: "floor",
      value: val,
      label: `Floor: ${formatEnumLabel(val)}`,
    });
  }
  for (const val of filters.facing) {
    chips.push({
      id: `facing:${val}`,
      key: "facing",
      value: val,
      label: `${formatEnumLabel(val)} Facing`,
    });
  }
  if (filters.ownershipType) {
    chips.push({
      id: "ownershipType",
      key: "ownershipType",
      label: formatEnumLabel(filters.ownershipType),
    });
  }
  if (filters.bathrooms !== undefined) {
    chips.push({
      id: "bathrooms",
      key: "bathrooms",
      label: `${filters.bathrooms}+ Baths`,
    });
  }
  if (filters.parkingSpaces !== undefined) {
    chips.push({
      id: "parkingSpaces",
      key: "parkingSpaces",
      label: `${filters.parkingSpaces}+ Parking`,
    });
  }
  if (filters.depositMax !== undefined) {
    chips.push({
      id: "depositMax",
      key: "depositMax",
      label: `Deposit ≤ ${formatBudgetLabel(filters.depositMax)}`,
    });
  }
  if (filters.roadWidthMinFt !== undefined) {
    chips.push({
      id: "roadWidthMinFt",
      key: "roadWidthMinFt",
      label: `Road ≥ ${filters.roadWidthMinFt} ft`,
    });
  }
  if (filters.pgGender) {
    chips.push({
      id: "pgGender",
      key: "pgGender",
      label: `PG: ${formatEnumLabel(filters.pgGender)}`,
    });
  }
  for (const val of filters.pgSharing) {
    chips.push({
      id: `pgSharing:${val}`,
      key: "pgSharing",
      value: val,
      label: formatEnumLabel(val),
    });
  }
  if (filters.foodIncluded) {
    chips.push({ id: "foodIncluded", key: "foodIncluded", label: "Meals Included" });
  }
  if (filters.acAvailable) {
    chips.push({ id: "acAvailable", key: "acAvailable", label: "AC Rooms" });
  }
  if (filters.wifiAvailable) {
    chips.push({ id: "wifiAvailable", key: "wifiAvailable", label: "High-Speed Wi-Fi" });
  }
  if (filters.workstationsMin !== undefined) {
    chips.push({
      id: "workstationsMin",
      key: "workstationsMin",
      label: `${filters.workstationsMin}+ Workstations`,
    });
  }
  if (filters.cabinsMin !== undefined) {
    chips.push({
      id: "cabinsMin",
      key: "cabinsMin",
      label: `${filters.cabinsMin}+ Cabins`,
    });
  }
  const amenityFilter = schema.filters.find((f) => f.filterKey === "amenities");
  for (const code of filters.amenities) {
    const label =
      amenityFilter?.options.find((o) => o.value === code)?.label ??
      formatEnumLabel(code);
    chips.push({ id: `amenity:${code}`, key: "amenities", value: code, label });
  }
  for (const val of filters.postedBy) {
    chips.push({
      id: `postedBy:${val}`,
      key: "postedBy",
      value: val,
      label: `Posted by ${formatEnumLabel(val)}`,
    });
  }
  if (filters.verifiedOnly) {
    chips.push({ id: "verifiedOnly", key: "verifiedOnly", label: "Verified Only" });
  }
  if (filters.featuredOnly) {
    chips.push({ id: "featuredOnly", key: "featuredOnly", label: "Featured Only" });
  }
  if (filters.hasPhotos) {
    chips.push({ id: "hasPhotos", key: "hasPhotos", label: "With Photos" });
  }
  if (filters.hasVideos) {
    chips.push({ id: "hasVideos", key: "hasVideos", label: "With Videos" });
  }
  if (filters.recentlyPostedDays) {
    chips.push({
      id: "recentlyPostedDays",
      key: "recentlyPostedDays",
      label: `Last ${filters.recentlyPostedDays} Days`,
    });
  }
  for (const [dynKey, dynVal] of Object.entries(filters.dynamic)) {
    const label =
      schema.filters.find((f) => f.filterKey === dynKey)?.displayLabel ?? dynKey;
    chips.push({
      id: `dyn:${dynKey}`,
      key: `dyn:${dynKey}`,
      label: `${label}: ${Array.isArray(dynVal) ? dynVal.join(", ") : String(dynVal)}`,
    });
  }

  return chips;
}

export function clearFilterChip(
  filters: AdvancedPropertySearchFilters,
  chip: ActiveFilterChip
): AdvancedPropertySearchFilters {
  const next: AdvancedPropertySearchFilters = { ...filters, page: 1 };
  if (chip.key === "q") next.q = undefined;
  else if (chip.key === "state") {
    next.state = undefined;
    next.district = undefined;
  } else if (chip.key === "district") next.district = undefined;
  else if (chip.key === "region") next.region = undefined;
  else if (chip.key === "city") {
    next.city = undefined;
    next.localities = [];
  } else if (chip.key === "locality" && chip.value) {
    next.localities = next.localities.filter((l) => l !== chip.value);
  } else if (chip.key === "bounds") {
    next.bounds = undefined;
  } else if (chip.key === "polygon") {
    next.polygon = undefined;
  } else if (chip.key === "radius") {
    next.lat = undefined;
    next.lng = undefined;
    next.radiusKm = undefined;
  } else if (chip.key === "singleType") {
    next.type = undefined;
  } else if (chip.key === "types" && chip.value) {
    next.types = next.types.filter((t) => t !== chip.value);
  } else if (chip.key === "budget") {
    next.minPrice = undefined;
    next.maxPrice = undefined;
  } else if (chip.key === "bhk" && chip.value !== undefined) {
    const num = Number(chip.value);
    next.bhk = next.bhk.filter((v) => v !== num);
  } else if (chip.key === "area") {
    next.minArea = undefined;
    next.maxArea = undefined;
  } else if (chip.key === "furnishing" && chip.value) {
    next.furnishing = next.furnishing.filter((v) => v !== chip.value);
  } else if (chip.key === "possession" && chip.value) {
    next.possession = next.possession.filter((v) => v !== chip.value);
  } else if (chip.key === "availableFrom") next.availableFrom = undefined;
  else if (chip.key === "age" && chip.value) {
    next.age = next.age.filter((v) => v !== chip.value);
  } else if (chip.key === "floor" && chip.value) {
    next.floor = next.floor.filter((v) => v !== chip.value);
  } else if (chip.key === "facing" && chip.value) {
    next.facing = next.facing.filter((v) => v !== chip.value);
  } else if (chip.key === "ownershipType") next.ownershipType = undefined;
  else if (chip.key === "bathrooms") next.bathrooms = undefined;
  else if (chip.key === "parkingSpaces") next.parkingSpaces = undefined;
  else if (chip.key === "depositMax") next.depositMax = undefined;
  else if (chip.key === "roadWidthMinFt") next.roadWidthMinFt = undefined;
  else if (chip.key === "pgGender") next.pgGender = undefined;
  else if (chip.key === "pgSharing" && chip.value) {
    next.pgSharing = next.pgSharing.filter((v) => v !== chip.value);
  } else if (chip.key === "foodIncluded") next.foodIncluded = undefined;
  else if (chip.key === "acAvailable") next.acAvailable = undefined;
  else if (chip.key === "wifiAvailable") next.wifiAvailable = undefined;
  else if (chip.key === "workstationsMin") next.workstationsMin = undefined;
  else if (chip.key === "cabinsMin") next.cabinsMin = undefined;
  else if (chip.key === "amenities" && chip.value) {
    next.amenities = next.amenities.filter((v) => v !== chip.value);
  } else if (chip.key === "postedBy" && chip.value) {
    next.postedBy = next.postedBy.filter((v) => v !== chip.value);
  } else if (chip.key === "verifiedOnly") next.verifiedOnly = false;
  else if (chip.key === "featuredOnly") next.featuredOnly = false;
  else if (chip.key === "hasPhotos") next.hasPhotos = false;
  else if (chip.key === "hasVideos") next.hasVideos = false;
  else if (chip.key === "recentlyPostedDays") next.recentlyPostedDays = undefined;
  else if (chip.key.startsWith("dyn:")) {
    const dynKey = chip.key.slice(4);
    const updatedDyn = { ...next.dynamic };
    delete updatedDyn[dynKey];
    next.dynamic = updatedDyn;
  }
  return next;
}

export function clearAllSearchFilters(
  filters: AdvancedPropertySearchFilters
): AdvancedPropertySearchFilters {
  return createDefaultSearchFilters({
    // No purpose or category means every kind, and clearing filters must not narrow that.
    purpose: filters.purpose,
    category: filters.category,
    type: undefined,
    sort: filters.sort,
  });
}

export function countActiveSearchFilters(
  filters: AdvancedPropertySearchFilters,
  schema: ResolvedSearchFilterSchema,
  locationScope?: ResolvedSearchLocationScope | null
): number {
  return extractActiveFilterChips(filters, schema, locationScope).length;
}

export { AREA_METRICS, SEARCH_AREA_UNITS };
