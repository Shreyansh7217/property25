/**
 * property25 — Geospatial Validation, GeoJSON Normalization, Privacy Precision
 * & Geodesic Distance Engine (BE-05 Phases 09, 10, 12, 18, 19, 20, 30, 40).
 *
 * 100% isomorphic (safe in both Node.js server handlers and React browser components).
 */

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface GeoJsonPoint {
  type: "Point";
  coordinates: [number, number]; // Strictly [longitude, latitude]
}

export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: Array<Array<[number, number]>>; // Closed linear ring in [lng, lat] order
}

export interface GeoBoundingBox {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface GeoRadiusQuery {
  lat: number;
  lng: number;
  radiusKm: number;
  distanceBasis: "STRAIGHT_LINE";
}

export type PublicLocationPrecision =
  | "EXACT_PUBLIC"
  | "APPROXIMATE_PUBLIC"
  | "LOCALITY_LEVEL"
  | "MISSING";

export interface PublicMapCoordinate {
  lat: number;
  lng: number;
  precision: Exclude<PublicLocationPrecision, "MISSING">;
  precisionLabel: string;
}

export const EARTH_RADIUS_KM = 6371.0088;
export const MIN_POLYGON_VERTICES = 3;
export const MAX_POLYGON_VERTICES = 24;
export const MAX_POLYGON_AREA_SQ_KM = 250_000;
export const MIN_RADIUS_KM = 0.25;
export const MAX_RADIUS_KM = 100;

/**
 * Validates WGS84 latitude & longitude.
 * Strictly rejects NaN, Infinity, out-of-range coordinates, and Null Island [0, 0].
 */
export function isValidLatLng(
  lat: unknown,
  lng: unknown
): lat is number {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

/**
 * Constructs a strictly valid GeoJSON Point in [longitude, latitude] order.
 * Returns null if coordinates are missing or invalid (never substitutes [0, 0]).
 */
export function toGeoJsonPoint(
  lat: unknown,
  lng: unknown
): GeoJsonPoint | null {
  if (!isValidLatLng(lat, lng)) return null;
  const nLat = lat as number;
  const nLng = lng as number;
  return {
    type: "Point",
    coordinates: [Number(nLng.toFixed(6)), Number(nLat.toFixed(6))],
  };
}

/**
 * Validates an existing GeoJSON Point object ([lng, lat] order).
 */
export function isValidGeoJsonPoint(value: unknown): value is GeoJsonPoint {
  if (!value || typeof value !== "object") return false;
  const candidate = value as { type?: unknown; coordinates?: unknown };
  if (candidate.type !== "Point") return false;
  if (!Array.isArray(candidate.coordinates) || candidate.coordinates.length !== 2) {
    return false;
  }
  const [lng, lat] = candidate.coordinates;
  return isValidLatLng(lat, lng);
}

/**
 * Validates and normalizes a bounding box.
 * Supports detecting antimeridian-crossing queries safely without crashing.
 */
export function validateGeoBounds(
  input: Partial<GeoBoundingBox>
):
  | { valid: true; bounds: GeoBoundingBox; crossesAntimeridian: boolean }
  | { valid: false; error: string } {
  const { minLat, minLng, maxLat, maxLng } = input;
  if (
    typeof minLat !== "number" ||
    typeof minLng !== "number" ||
    typeof maxLat !== "number" ||
    typeof maxLng !== "number" ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(minLng) ||
    !Number.isFinite(maxLat) ||
    !Number.isFinite(maxLng)
  ) {
    return { valid: false, error: "Bounding box coordinates must be finite numbers." };
  }
  if (minLat < -90 || maxLat > 90 || minLng < -180 || maxLng > 180) {
    return { valid: false, error: "Bounding box coordinates are outside WGS84 bounds." };
  }
  if (maxLat <= minLat) {
    return { valid: false, error: "Bounding box maxLat must be strictly greater than minLat." };
  }
  const crossesAntimeridian = maxLng < minLng;
  if (!crossesAntimeridian && maxLng === minLng) {
    return { valid: false, error: "Bounding box longitude span must be positive." };
  }
  const latSpan = maxLat - minLat;
  const lngSpan = crossesAntimeridian ? 360 - minLng + maxLng : maxLng - minLng;
  if (latSpan > 65 || lngSpan > 90) {
    return {
      valid: false,
      error: "Selected map bounds cover too large an area. Zoom in to search a focused region.",
    };
  }
  return {
    valid: true,
    crossesAntimeridian,
    bounds: {
      minLat: Number(minLat.toFixed(6)),
      minLng: Number(minLng.toFixed(6)),
      maxLat: Number(maxLat.toFixed(6)),
      maxLng: Number(maxLng.toFixed(6)),
    },
  };
}

/**
 * Checks whether two 2D line segments intersect strictly (excluding shared endpoints).
 */
function segmentsStrictlyIntersect(
  a1: LatLngPoint,
  a2: LatLngPoint,
  b1: LatLngPoint,
  b2: LatLngPoint
): boolean {
  const orient = (p: LatLngPoint, q: LatLngPoint, r: LatLngPoint) => {
    const v = (q.lng - p.lng) * (r.lat - p.lat) - (q.lat - p.lat) * (r.lng - p.lng);
    if (Math.abs(v) < 1e-12) return 0;
    return v > 0 ? 1 : -1;
  };
  const onSeg = (p: LatLngPoint, q: LatLngPoint, r: LatLngPoint) =>
    Math.min(p.lng, r.lng) - 1e-12 <= q.lng &&
    q.lng <= Math.max(p.lng, r.lng) + 1e-12 &&
    Math.min(p.lat, r.lat) - 1e-12 <= q.lat &&
    q.lat <= Math.max(p.lat, r.lat) + 1e-12;

  const o1 = orient(a1, a2, b1);
  const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1);
  const o4 = orient(b1, b2, a2);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSeg(a1, b1, a2)) return true;
  if (o2 === 0 && onSeg(a1, b2, a2)) return true;
  if (o3 === 0 && onSeg(b1, a1, b2)) return true;
  if (o4 === 0 && onSeg(b1, a2, b2)) return true;
  return false;
}

/**
 * Estimates spherical polygon area in square kilometers using the spherical excess / equirectangular
 * shoelace approximation (accurate for regional/city/corridor real estate polygons).
 */
export function estimatePolygonAreaSqKm(ring: readonly LatLngPoint[]): number {
  if (ring.length < 3) return 0;
  const meanLatRad =
    (ring.reduce((acc, p) => acc + p.lat, 0) / ring.length) * (Math.PI / 180);
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos(meanLatRad);

  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const p1 = ring[i]!;
    const p2 = ring[(i + 1) % ring.length]!;
    const x1 = p1.lng * kmPerDegLng;
    const y1 = p1.lat * kmPerDegLat;
    const x2 = p2.lng * kmPerDegLng;
    const y2 = p2.lat * kmPerDegLat;
    area2 += x1 * y2 - x2 * y1;
  }
  return Math.abs(area2) / 2;
}

/**
 * Validates a user-drawn polygon ring:
 * - Minimum 3 unique vertices, maximum 24 vertices.
 * - Valid WGS84 coordinates (no NaN, no [0, 0]).
 * - Rejects self-intersecting rings.
 * - Enforces maximum geographic area limit.
 * - Normalizes to counterclockwise winding & closed GeoJSON Polygon in [lng, lat] order.
 */
export function validateGeoPolygon(
  rawPoints: readonly LatLngPoint[]
):
  | {
      valid: true;
      points: LatLngPoint[];
      geoJson: GeoJsonPolygon;
      bounds: GeoBoundingBox;
      areaSqKm: number;
    }
  | { valid: false; error: string } {
  if (!Array.isArray(rawPoints) || rawPoints.length < MIN_POLYGON_VERTICES) {
    return {
      valid: false,
      error: `A drawn search polygon requires at least ${MIN_POLYGON_VERTICES} points.`,
    };
  }

  // Strip duplicate closing vertex if provided so we check unique vertices cleanly
  const cleaned: LatLngPoint[] = [];
  for (const pt of rawPoints) {
    if (!pt || !isValidLatLng(pt.lat, pt.lng)) {
      return { valid: false, error: "Polygon contains invalid WGS84 coordinates." };
    }
    const lat = Number(pt.lat.toFixed(5));
    const lng = Number(pt.lng.toFixed(5));
    const prev = cleaned[cleaned.length - 1];
    if (prev && Math.abs(prev.lat - lat) < 1e-6 && Math.abs(prev.lng - lng) < 1e-6) {
      continue;
    }
    cleaned.push({ lat, lng });
  }

  if (
    cleaned.length > 1 &&
    Math.abs(cleaned[0]!.lat - cleaned[cleaned.length - 1]!.lat) < 1e-6 &&
    Math.abs(cleaned[0]!.lng - cleaned[cleaned.length - 1]!.lng) < 1e-6
  ) {
    cleaned.pop();
  }

  if (cleaned.length < MIN_POLYGON_VERTICES) {
    return {
      valid: false,
      error: `A drawn search polygon requires at least ${MIN_POLYGON_VERTICES} distinct vertices.`,
    };
  }

  if (cleaned.length > MAX_POLYGON_VERTICES) {
    return {
      valid: false,
      error: `A search polygon cannot exceed ${MAX_POLYGON_VERTICES} vertices.`,
    };
  }

  // Reject self-intersecting non-adjacent edges
  const n = cleaned.length;
  for (let i = 0; i < n; i++) {
    const a1 = cleaned[i]!;
    const a2 = cleaned[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent wrap-around edge
      const b1 = cleaned[j]!;
      const b2 = cleaned[(j + 1) % n]!;
      if (segmentsStrictlyIntersect(a1, a2, b1, b2)) {
        return {
          valid: false,
          error: "Drawn polygon edges cannot cross each other. Please draw a non-intersecting shape.",
        };
      }
    }
  }

  const areaSqKm = estimatePolygonAreaSqKm(cleaned);
  if (areaSqKm < 0.005) {
    return {
      valid: false,
      error: "Drawn polygon area is too small or collinear. Please outline a broader neighborhood.",
    };
  }
  if (areaSqKm > MAX_POLYGON_AREA_SQ_KM) {
    return {
      valid: false,
      error: `Drawn polygon exceeds the maximum allowed search area (${MAX_POLYGON_AREA_SQ_KM.toLocaleString("en-IN")} sq.km).`,
    };
  }

  // Normalize winding to counterclockwise (GeoJSON RFC 7946 exterior ring requirement for MongoDB $geoWithin)
  let signedArea2 = 0;
  for (let i = 0; i < n; i++) {
    const p1 = cleaned[i]!;
    const p2 = cleaned[(i + 1) % n]!;
    signedArea2 += p1.lng * p2.lat - p2.lng * p1.lat;
  }
  const normalized = signedArea2 < 0 ? [...cleaned].reverse() : cleaned;

  const ringCoords: Array<[number, number]> = normalized.map((p) => [p.lng, p.lat]);
  ringCoords.push([normalized[0]!.lng, normalized[0]!.lat]);

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of normalized) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  return {
    valid: true,
    points: normalized,
    geoJson: {
      type: "Polygon",
      coordinates: [ringCoords],
    },
    bounds: { minLat, minLng, maxLat, maxLng },
    areaSqKm: Number(areaSqKm.toFixed(2)),
  };
}

/**
 * Exact point-in-polygon check (inclusive of polygon edges & vertices).
 */
export function isPointInPolygon(
  lat: number,
  lng: number,
  polygon: readonly LatLngPoint[]
): boolean {
  if (!isValidLatLng(lat, lng) || polygon.length < 3) return false;

  // Boundary check first
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const p1 = polygon[j]!;
    const p2 = polygon[i]!;
    const cross =
      (lng - p1.lng) * (p2.lat - p1.lat) - (lat - p1.lat) * (p2.lng - p1.lng);
    if (Math.abs(cross) < 1e-10) {
      const withinLng =
        lng >= Math.min(p1.lng, p2.lng) - 1e-10 &&
        lng <= Math.max(p1.lng, p2.lng) + 1e-10;
      const withinLat =
        lat >= Math.min(p1.lat, p2.lat) - 1e-10 &&
        lat <= Math.max(p1.lat, p2.lat) + 1e-10;
      if (withinLng && withinLat) return true;
    }
  }

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const yi = polygon[i]!.lat;
    const xi = polygon[i]!.lng;
    const yj = polygon[j]!.lat;
    const xj = polygon[j]!.lng;

    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Parses compact URL polygon string ("lat,lng;lat,lng;lat,lng") into validated vertices.
 */
export function parsePolygonParam(
  raw: string | undefined
):
  | { valid: true; points: LatLngPoint[]; geoJson: GeoJsonPolygon; areaSqKm: number }
  | { valid: false; error: string }
  | null {
  if (!raw || !raw.trim()) return null;
  const pairs = raw
    .trim()
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  if (pairs.length < MIN_POLYGON_VERTICES) {
    return {
      valid: false,
      error: "Polygon query parameter requires at least 3 lat,lng vertices separated by ';'.",
    };
  }
  const pts: LatLngPoint[] = [];
  for (const pair of pairs) {
    const [latStr, lngStr] = pair.split(",");
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { valid: false, error: `Invalid polygon coordinate pair "${pair}".` };
    }
    pts.push({ lat, lng });
  }
  const check = validateGeoPolygon(pts);
  if (!check.valid) return check;
  return {
    valid: true,
    points: check.points,
    geoJson: check.geoJson,
    areaSqKm: check.areaSqKm,
  };
}

export function serializePolygonParam(points: readonly LatLngPoint[]): string {
  return points
    .map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`)
    .join(";");
}

/**
 * Validates radius search parameters (center point + distance in km, straight-line geodesic).
 */
export function validateGeoRadius(input: {
  lat?: number;
  lng?: number;
  radiusKm?: number;
}): { valid: true; query: GeoRadiusQuery } | { valid: false; error: string } {
  if (!isValidLatLng(input.lat, input.lng)) {
    return { valid: false, error: "Radius search requires a valid center latitude and longitude." };
  }
  if (
    typeof input.radiusKm !== "number" ||
    !Number.isFinite(input.radiusKm) ||
    input.radiusKm < MIN_RADIUS_KM ||
    input.radiusKm > MAX_RADIUS_KM
  ) {
    return {
      valid: false,
      error: `Search radius must be between ${MIN_RADIUS_KM} km and ${MAX_RADIUS_KM} km.`,
    };
  }
  return {
    valid: true,
    query: {
      lat: Number((input.lat as number).toFixed(6)),
      lng: Number((input.lng as number).toFixed(6)),
      radiusKm: Number(input.radiusKm.toFixed(2)),
      distanceBasis: "STRAIGHT_LINE",
    },
  };
}

/**
 * Geodesic straight-line distance between two WGS84 points using the Haversine formula (in km).
 * Strictly represents straight-line ("as-the-crow-flies") distance — NEVER road/driving distance.
 */
export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Formats distances transparently with explicit distance basis.
 * Never labels straight-line distance as driving distance and never invents travel times.
 */
export function formatGeoDistance(
  distanceKm: number,
  basis: "STRAIGHT_LINE" | "ROAD" | "WALKING" = "STRAIGHT_LINE"
): string {
  const safeKm = Math.max(0, distanceKm);
  const amount =
    safeKm < 1
      ? `${Math.round(safeKm * 1000)} m`
      : `${safeKm.toFixed(safeKm < 10 ? 1 : 0)} km`;
  if (basis === "ROAD") return `${amount} road route`;
  if (basis === "WALKING") return `${amount} walking route`;
  return `Approx. ${amount} (straight-line)`;
}

function deterministicHash32(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Deterministic, privacy-safe public map coordinate resolver (BE-05 Phase 09).
 * - Never exposes exact private residential coordinates unless explicitly authorized as EXACT_PUBLIC.
 * - Uses deterministic FNV-1a micro-rounding/offset (~80m–240m stable zone for co-located locality pins)
 *   so pins remain visually distinct and stable across page reloads without random jitter.
 */
export function resolvePublicMapLocation(input: {
  entityId: string;
  latitude?: number | null;
  longitude?: number | null;
  precision?: PublicLocationPrecision;
}): PublicMapCoordinate | null {
  if (!isValidLatLng(input.latitude, input.longitude)) return null;
  const rawLat = input.latitude as number;
  const rawLng = input.longitude as number;
  const precision = input.precision ?? "APPROXIMATE_PUBLIC";

  if (precision === "EXACT_PUBLIC") {
    return {
      lat: Number(rawLat.toFixed(5)),
      lng: Number(rawLng.toFixed(5)),
      precision: "EXACT_PUBLIC",
      precisionLabel: "Verified public project/commercial location",
    };
  }

  const h1 = deterministicHash32(`lsf-pin-angle:${input.entityId}`);
  const h2 = deterministicHash32(`lsf-pin-radius:${input.entityId}`);
  const angle = ((h1 & 0xffff) / 65535) * Math.PI * 2;
  const radiusDeg = 0.0007 + ((h2 & 0xffff) / 65535) * 0.0015;

  const baseLat = Math.round(rawLat * 1000) / 1000;
  const baseLng = Math.round(rawLng * 1000) / 1000;

  return {
    lat: Number(Math.max(-85, Math.min(85, baseLat + Math.sin(angle) * radiusDeg)).toFixed(5)),
    lng: Number(Math.max(-180, Math.min(180, baseLng + Math.cos(angle) * radiusDeg)).toFixed(5)),
    precision: precision === "LOCALITY_LEVEL" ? "LOCALITY_LEVEL" : "APPROXIMATE_PUBLIC",
    precisionLabel:
      precision === "LOCALITY_LEVEL"
        ? "Locality-level approximate zone"
        : "Approximate public location (exact address private)",
  };
}
