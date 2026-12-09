import mongoose from "mongoose";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  EARTH_RADIUS_KM,
  isValidGeoJsonPoint,
  isValidLatLng,
  validateGeoPolygon,
} from "@/lib/maps/geo-validation";
import { getMapProviderConfig } from "@/lib/maps/provider-config";
import { resolveNearbyPlacesProvider } from "@/lib/maps/poi-provider";
import { isRoutingProviderConfigured } from "@/lib/maps/routing-provider";

function extractPlanStage(plan: Record<string, unknown> | undefined): string {
  if (!plan) return "UNKNOWN";
  const stages: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const obj = node as Record<string, unknown>;
    if (typeof obj.stage === "string") stages.push(obj.stage);
    if (obj.inputStage) walk(obj.inputStage);
    if (Array.isArray(obj.inputStages)) {
      for (const child of obj.inputStages) walk(child);
    }
    if (obj.winningPlan) walk(obj.winningPlan);
    if (obj.queryPlanner) walk(obj.queryPlanner);
  };
  walk(plan);
  if (stages.includes("IXSCAN") || stages.includes("GEO_NEAR_2DSPHERE")) {
    return `IXSCAN / 2DSPHERE (${stages.slice(0, 3).join(" -> ")})`;
  }
  return stages.slice(0, 4).join(" -> ") || "UNKNOWN";
}

async function main() {
  await connectToMongoDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection unavailable.");

  const [props, locs, citiesTotal, localitiesTotal, subLocalitiesTotal, statesTotal, districtsTotal, poisCount] =
    await Promise.all([
      db
        .collection("properties")
        .find({ deletedAt: null })
        .project({ id: 1, slug: 1, status: 1, locationId: 1, latitude: 1, longitude: 1, locationPoint: 1 })
        .toArray(),
      db
        .collection("locations")
        .find({})
        .project({ id: 1, city: 1, locality: 1, latitude: 1, longitude: 1, locationPoint: 1 })
        .toArray(),
      db.collection("cities").countDocuments(),
      db.collection("localities").countDocuments(),
      db.collection("sub_localities").countDocuments(),
      db.collection("states").countDocuments(),
      db.collection("districts").countDocuments(),
      db.collection("locality_pois").countDocuments().catch(() => 0),
    ]);

  const locMap = new Map(locs.map((l) => [String(l.id), l]));
  const published = props.filter((p) => p.status === "ACTIVE");
  const publishedWithValidCoords = published.filter((p) => {
    const loc = locMap.get(String(p.locationId));
    return (
      isValidLatLng(p.latitude, p.longitude) ||
      isValidGeoJsonPoint(p.locationPoint) ||
      (loc && (isValidLatLng(loc.latitude, loc.longitude) || isValidGeoJsonPoint(loc.locationPoint)))
    );
  });

  // Verify live MongoDB 2dsphere index plans for Bounds, Polygon, and Radius queries
  const bengaluruPolygon = validateGeoPolygon([
    { lat: 12.88, lng: 77.58 },
    { lat: 12.88, lng: 77.82 },
    { lat: 13.05, lng: 77.82 },
    { lat: 13.05, lng: 77.58 },
  ]);

  const [boundsExplain, polygonExplain, radiusExplain, polygonMatches, radiusMatches] =
    await Promise.all([
      db
        .collection("locations")
        .find({
          locationPoint: {
            $geoWithin: {
              $geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [77.55, 12.85],
                    [77.85, 12.85],
                    [77.85, 13.08],
                    [77.55, 13.08],
                    [77.55, 12.85],
                  ],
                ],
              },
            },
          },
        })
        .explain("queryPlanner"),
      bengaluruPolygon.valid
        ? db
            .collection("locations")
            .find({
              locationPoint: { $geoWithin: { $geometry: bengaluruPolygon.geoJson } },
            })
            .explain("queryPlanner")
        : Promise.resolve(undefined),
      db
        .collection("locations")
        .find({
          locationPoint: {
            $geoWithin: {
              $centerSphere: [[77.75, 12.9698], 5 / EARTH_RADIUS_KM],
            },
          },
        })
        .explain("queryPlanner"),
      bengaluruPolygon.valid
        ? db
            .collection("locations")
            .countDocuments({
              locationPoint: { $geoWithin: { $geometry: bengaluruPolygon.geoJson } },
            })
        : Promise.resolve(0),
      db.collection("locations").countDocuments({
        locationPoint: {
          $geoWithin: {
            $centerSphere: [[77.75, 12.9698], 5 / EARTH_RADIUS_KM],
          },
        },
      }),
    ]);

  const mapConfig = getMapProviderConfig();
  const poiProvider = resolveNearbyPlacesProvider();

  console.log("\n=== BE-05 GEOSPATIAL QUALITY, INDEX & PROVIDER AUDIT ===");
  console.log(
    JSON.stringify(
      {
        auditedAt: new Date().toISOString(),
        geographyCounts: {
          states: statesTotal,
          districts: districtsTotal,
          cities: citiesTotal,
          localities: localitiesTotal,
          subLocalities: subLocalitiesTotal,
          locationsTotal: locs.length,
          locationsWithValidGeoPoint: locs.filter((l) => isValidGeoJsonPoint(l.locationPoint)).length,
          localityPoisCached: poisCount,
        },
        propertyCoverage: {
          totalProperties: props.length,
          publishedProperties: published.length,
          publishedWithValidCoords: publishedWithValidCoords.length,
          publishedMissingCoords: published.length - publishedWithValidCoords.length,
        },
        spatialQueryPlans: {
          boundsGeoWithinBox: extractPlanStage(boundsExplain as Record<string, unknown>),
          polygonGeoWithinGeometry: extractPlanStage(polygonExplain as Record<string, unknown>),
          radiusGeoWithinCenterSphere: extractPlanStage(radiusExplain as Record<string, unknown>),
          bengaluruPolygonMatchedLocations: polygonMatches,
          whitefield5kmRadiusMatchedLocations: radiusMatches,
        },
        providers: {
          mapTiles: {
            providerId: mapConfig.providerId,
            commercialProductionReady: mapConfig.isCommercialProductionReady,
            attribution: mapConfig.attributionText,
          },
          nearbyPlaces: {
            providerId: poiProvider.providerId,
            configured: poiProvider.isConfigured,
          },
          routing: {
            configured: isRoutingProviderConfigured(),
          },
        },
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[BE-05 Maps Audit Error]", err);
  process.exit(1);
});
