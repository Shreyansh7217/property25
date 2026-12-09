import type { ResolvedSearchFilterSchema } from "@/lib/search/types";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

/**
 * Pure client- and server-safe filter incompatibility pruner:
 * preserves shared selections (location, budget, amenities, postedBy, sort, facing)
 * and strips incompatible category/type filters cleanly.
 */
export function pruneIncompatibleFilters(
  current: AdvancedPropertySearchFilters,
  nextSchema: ResolvedSearchFilterSchema
): {
  filters: AdvancedPropertySearchFilters;
  removedKeys: string[];
} {
  const activeFilterKeys = new Set(
    nextSchema.filters.filter((f) => f.isEnabled).map((f) => f.filterKey)
  );
  const removedKeys: string[] = [];
  const next: AdvancedPropertySearchFilters = { ...current };

  if (!activeFilterKeys.has("bhk") && next.bhk.length > 0) {
    next.bhk = [];
    removedKeys.push("bhk");
  }
  if (!activeFilterKeys.has("furnishing") && next.furnishing.length > 0) {
    next.furnishing = [];
    removedKeys.push("furnishing");
  }
  if (!activeFilterKeys.has("possession") && next.possession.length > 0) {
    next.possession = [];
    removedKeys.push("possession");
  }
  if (!activeFilterKeys.has("available_from") && next.availableFrom) {
    next.availableFrom = undefined;
    removedKeys.push("availableFrom");
  }
  if (!activeFilterKeys.has("age") && next.age.length > 0) {
    next.age = [];
    removedKeys.push("age");
  }
  if (!activeFilterKeys.has("floor") && next.floor.length > 0) {
    next.floor = [];
    removedKeys.push("floor");
  }
  if (!activeFilterKeys.has("road_width_ft") && next.roadWidthMinFt !== undefined) {
    next.roadWidthMinFt = undefined;
    removedKeys.push("roadWidthMinFt");
  }
  if (
    !activeFilterKeys.has("pg_gender") &&
    (next.pgGender ||
      next.pgSharing.length > 0 ||
      next.foodIncluded !== undefined ||
      next.acAvailable !== undefined ||
      next.wifiAvailable !== undefined)
  ) {
    next.pgGender = undefined;
    next.pgSharing = [];
    next.foodIncluded = undefined;
    next.acAvailable = undefined;
    next.wifiAvailable = undefined;
    removedKeys.push("pg");
  }
  if (
    !activeFilterKeys.has("workstations_min") &&
    (next.workstationsMin !== undefined || next.cabinsMin !== undefined)
  ) {
    next.workstationsMin = undefined;
    next.cabinsMin = undefined;
    removedKeys.push("commercialSpecs");
  }
  if (!activeFilterKeys.has("ownership_type") && next.ownershipType) {
    next.ownershipType = undefined;
    removedKeys.push("ownershipType");
  }
  if (!activeFilterKeys.has("deposit_max") && next.depositMax !== undefined) {
    next.depositMax = undefined;
    removedKeys.push("depositMax");
  }
  if (!activeFilterKeys.has("bathrooms") && next.bathrooms !== undefined) {
    next.bathrooms = undefined;
    removedKeys.push("bathrooms");
  }
  if (!activeFilterKeys.has("parking_spaces") && next.parkingSpaces !== undefined) {
    next.parkingSpaces = undefined;
    removedKeys.push("parkingSpaces");
  }

  const cleanedDynamic: AdvancedPropertySearchFilters["dynamic"] = {};
  for (const [dynKey, dynVal] of Object.entries(next.dynamic)) {
    if (activeFilterKeys.has(dynKey)) {
      cleanedDynamic[dynKey] = dynVal;
    } else {
      removedKeys.push(`dyn_${dynKey}`);
    }
  }
  next.dynamic = cleanedDynamic;

  if (nextSchema.supportsPlot && next.areaMetric !== "plot") {
    next.areaMetric = "plot";
  } else if (!nextSchema.supportsPlot && next.areaMetric === "plot") {
    next.areaMetric = nextSchema.defaultAreaMetric;
  }

  next.page = 1;
  return { filters: next, removedKeys };
}
