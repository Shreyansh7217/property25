import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import { getMongooseModel } from "@/models/registry";
import {
  calculateHaversineKm,
  EARTH_RADIUS_KM,
  isPointInPolygon,
  isValidLatLng,
  validateGeoBounds,
  validateGeoPolygon,
  validateGeoRadius,
} from "@/lib/maps/geo-validation";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

const LocationModel = getMongooseModel("Location");

export interface GeospatialResolutionResult {
  hasSpatialFilter: boolean;
  spatialFilterType: "POLYGON" | "RADIUS" | "BOUNDS" | null;
  matchingLocationIds: string[] | null;
  validationError: string | null;
  distanceBasis: "STRAIGHT_LINE" | null;
  polygonAreaSqKm: number | null;
}

/**
 * Resolves geospatial filters (Polygon, Radius, or Bounding Box) directly against
 * MongoDB Atlas's `locations.locationPoint_2dsphere` index (BE-05 Phases 11, 12, 19, 20).
 *
 * - Never executes unvalidated raw MongoDB operators from client payloads.
 * - Enforces exact polygon containment (`$geoWithin` `$geometry` + `isPointInPolygon`) rather
 *   than approximating polygons with a bounding box.
 * - Enforces straight-line geodesic radius (`$geoWithin` `$centerSphere` + Haversine verification).
 * - Returns `matchingLocationIds: null` when no spatial filter is requested so non-map queries
 *   incur zero additional database round trips.
 */
export async function resolveGeospatialLocationIds(
  filters: Pick<
    AdvancedPropertySearchFilters,
    "bounds" | "polygon" | "lat" | "lng" | "radiusKm"
  >
): Promise<GeospatialResolutionResult> {
  // 1. Polygon filter (highest spatial precedence when explicitly drawn)
  if (filters.polygon && filters.polygon.length > 0) {
    const check = validateGeoPolygon(filters.polygon);
    if (!check.valid) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "POLYGON",
        matchingLocationIds: [],
        validationError: check.error,
        distanceBasis: null,
        polygonAreaSqKm: null,
      };
    }

    if (!isMongoConfigured()) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "POLYGON",
        matchingLocationIds: null,
        validationError: null,
        distanceBasis: null,
        polygonAreaSqKm: check.areaSqKm,
      };
    }

    await connectToMongoDB();
    const docs = await LocationModel.find({
      locationPoint: {
        $geoWithin: {
          $geometry: check.geoJson,
        },
      },
    })
      .select("id latitude longitude locationPoint")
      .lean();

    const verifiedIds = docs
      .filter((doc) => {
        const lat =
          typeof doc.latitude === "number"
            ? doc.latitude
            : Array.isArray((doc.locationPoint as { coordinates?: number[] } | undefined)?.coordinates)
              ? (doc.locationPoint as { coordinates: number[] }).coordinates[1]
              : null;
        const lng =
          typeof doc.longitude === "number"
            ? doc.longitude
            : Array.isArray((doc.locationPoint as { coordinates?: number[] } | undefined)?.coordinates)
              ? (doc.locationPoint as { coordinates: number[] }).coordinates[0]
              : null;
        return isValidLatLng(lat, lng) && isPointInPolygon(lat as number, lng as number, check.points);
      })
      .map((doc) => String(doc.id));

    return {
      hasSpatialFilter: true,
      spatialFilterType: "POLYGON",
      matchingLocationIds: verifiedIds,
      validationError: null,
      distanceBasis: null,
      polygonAreaSqKm: check.areaSqKm,
    };
  }

  // 2. Radius filter (center point + straight-line geodesic distance)
  if (
    filters.lat !== undefined ||
    filters.lng !== undefined ||
    filters.radiusKm !== undefined
  ) {
    const check = validateGeoRadius({
      lat: filters.lat,
      lng: filters.lng,
      radiusKm: filters.radiusKm,
    });
    if (!check.valid) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "RADIUS",
        matchingLocationIds: [],
        validationError: check.error,
        distanceBasis: "STRAIGHT_LINE",
        polygonAreaSqKm: null,
      };
    }

    if (!isMongoConfigured()) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "RADIUS",
        matchingLocationIds: null,
        validationError: null,
        distanceBasis: "STRAIGHT_LINE",
        polygonAreaSqKm: null,
      };
    }

    await connectToMongoDB();
    const radiusRadians = check.query.radiusKm / EARTH_RADIUS_KM;
    const docs = await LocationModel.find({
      locationPoint: {
        $geoWithin: {
          $centerSphere: [[check.query.lng, check.query.lat], radiusRadians],
        },
      },
    })
      .select("id latitude longitude locationPoint")
      .lean();

    const verifiedIds = docs
      .filter((doc) => {
        const lat =
          typeof doc.latitude === "number"
            ? doc.latitude
            : Array.isArray((doc.locationPoint as { coordinates?: number[] } | undefined)?.coordinates)
              ? (doc.locationPoint as { coordinates: number[] }).coordinates[1]
              : null;
        const lng =
          typeof doc.longitude === "number"
            ? doc.longitude
            : Array.isArray((doc.locationPoint as { coordinates?: number[] } | undefined)?.coordinates)
              ? (doc.locationPoint as { coordinates: number[] }).coordinates[0]
              : null;
        if (!isValidLatLng(lat, lng)) return false;
        return (
          calculateHaversineKm(check.query.lat, check.query.lng, lat as number, lng as number) <=
          check.query.radiusKm + 0.05
        );
      })
      .map((doc) => String(doc.id));

    return {
      hasSpatialFilter: true,
      spatialFilterType: "RADIUS",
      matchingLocationIds: verifiedIds,
      validationError: null,
      distanceBasis: "STRAIGHT_LINE",
      polygonAreaSqKm: null,
    };
  }

  // 3. Bounding box filter (viewport "Search This Area")
  if (filters.bounds) {
    const check = validateGeoBounds(filters.bounds);
    if (!check.valid) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "BOUNDS",
        matchingLocationIds: [],
        validationError: check.error,
        distanceBasis: null,
        polygonAreaSqKm: null,
      };
    }

    if (!isMongoConfigured()) {
      return {
        hasSpatialFilter: true,
        spatialFilterType: "BOUNDS",
        matchingLocationIds: null,
        validationError: null,
        distanceBasis: null,
        polygonAreaSqKm: null,
      };
    }

    await connectToMongoDB();
    const { minLat, minLng, maxLat, maxLng } = check.bounds;
    const query = check.crossesAntimeridian
      ? {
          latitude: { $gte: minLat, $lte: maxLat },
          $or: [
            { longitude: { $gte: minLng, $lte: 180 } },
            { longitude: { $gte: -180, $lte: maxLng } },
          ],
        }
      : {
          locationPoint: {
            $geoWithin: {
              $geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [minLng, minLat],
                    [maxLng, minLat],
                    [maxLng, maxLat],
                    [minLng, maxLat],
                    [minLng, minLat],
                  ],
                ],
              },
            },
          },
        };

    const docs = await LocationModel.find(query).select("id").lean();
    return {
      hasSpatialFilter: true,
      spatialFilterType: "BOUNDS",
      matchingLocationIds: docs.map((d) => String(d.id)),
      validationError: null,
      distanceBasis: null,
      polygonAreaSqKm: null,
    };
  }

  return {
    hasSpatialFilter: false,
    spatialFilterType: null,
    matchingLocationIds: null,
    validationError: null,
    distanceBasis: null,
    polygonAreaSqKm: null,
  };
}
