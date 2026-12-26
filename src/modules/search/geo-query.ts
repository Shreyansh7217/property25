import { isDatabaseConfigured } from "@/lib/db/client";
import { areaTest, findLocationIdsInArea } from "@/modules/search/map-service";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

export interface GeospatialResolutionResult {
  hasSpatialFilter: boolean;
  spatialFilterType: "POLYGON" | "RADIUS" | "BOUNDS" | null;
  matchingLocationIds: string[] | null;
  validationError: string | null;
  distanceBasis: "STRAIGHT_LINE" | null;
  polygonAreaSqKm: number | null;
}

/**
 * Turns a drawn area, radius or map view into the locations inside it.
 *
 * Areas are tested against public locality and city centres, not against listing coordinates:
 * otherwise anyone could find a private address by shrinking the area around a listing.
 * `matchingLocationIds` is null when no area was requested.
 */
export async function resolveGeospatialLocationIds(
  filters: Pick<AdvancedPropertySearchFilters, "bounds" | "polygon" | "lat" | "lng" | "radiusKm">
): Promise<GeospatialResolutionResult> {
  const area = areaTest(filters);
  const usable = area.type !== null && !area.error && isDatabaseConfigured();
  return {
    hasSpatialFilter: area.type !== null,
    spatialFilterType: area.type,
    matchingLocationIds: usable ? await findLocationIdsInArea(area.contains) : area.error ? [] : null,
    validationError: area.error,
    distanceBasis: area.type === "RADIUS" ? "STRAIGHT_LINE" : null,
    polygonAreaSqKm: area.areaSqKm,
  };
}
