import { normalizeLocationAliasText } from "@/validations/locations";

/**
 * BE-03 Location Normalization, Geographic Provenance, Coordinate & PIN Validation,
 * and Duplicate Detection Utilities.
 *
 * Strictly distinguishes:
 * - Official LGD administrative units vs. recognized market localities / sectors / user-submitted fallbacks
 * - Match-key normalization (for deduplication & search) vs. official display names (never overwritten silently)
 * - Missing coordinates (null) vs. invalid/zero/reversed coordinates (rejected explicitly)
 * - Multi-PIN postal associations (never forces 1:1 PIN-to-locality mapping)
 */

export const LOCALITY_CLASSIFICATIONS = [
  "OFFICIAL_ADMIN_UNIT",
  "RECOGNIZED_LOCALITY",
  "SECTOR_COLONY",
  "SUB_LOCALITY",
  "VERIFIED_GEO_REF",
  "UNVERIFIED_USER_SUBMITTED",
] as const;

export type LocalityClassification = (typeof LOCALITY_CLASSIFICATIONS)[number];

export const DATA_VERIFICATION_STATUSES = [
  "VERIFIED",
  "PARTIALLY_VERIFIED",
  "NEEDS_REVIEW",
  "REJECTED",
] as const;

export type DataVerificationStatus = (typeof DATA_VERIFICATION_STATUSES)[number];

export const COORDINATE_TYPES = [
  "VERIFIED_CENTROID",
  "APPROXIMATE_CENTER",
  "ACTUAL_POINT",
  "VERIFIED_BOUNDARY",
] as const;

export type CoordinateType = (typeof COORDINATE_TYPES)[number];

export interface GeoJsonPoint {
  type: "Point";
  coordinates: [number, number]; // Strictly [longitude, latitude]
}

export interface CoordinateValidationResult {
  status: "VALID" | "MISSING" | "REVERSED" | "OUT_OF_INDIA_BOUNDS" | "INVALID";
  valid: boolean;
  isReversed: boolean;
  latitude: number | null;
  longitude: number | null;
  geoJsonPoint: GeoJsonPoint | null;
  error: string | null;
  suggestedCorrection: string | null;
}

// Conservative bounding box enclosing mainland India + Andaman & Nicobar + Lakshadweep + Ladakh
export const INDIA_LAT_MIN = 6.0;
export const INDIA_LAT_MAX = 38.5;
export const INDIA_LNG_MIN = 67.0;
export const INDIA_LNG_MAX = 98.5;

const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

/**
 * Cleans a display name with Unicode NFKC normalization and whitespace collapsing,
 * while preserving official display casing and punctuation.
 */
export function normalizeDisplayName(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strips common LGD revenue/census parenthetical suffixes like `(Rv)`, `(Ct)`, `(Og)`, `(Part)`
 * for clean real-estate display while keeping the original official display name in provenance.
 */
export function stripLgdAdminSuffix(raw: string): string {
  return normalizeDisplayName(
    raw.replace(/\s*\((?:rv|ct|og|part|rural|urban|ward|m\s*corp|mc)\)\s*$/i, "")
  );
}

/**
 * Produces a deterministic, parent-scoped matching key for Indian localities.
 * Handles:
 * - Unicode NFKC + whitespace + case + punctuation variants
 * - Common sector/phase/block formatting (`Sec 62`, `Sec-62`, `Sector-62` -> `sector 62`)
 * - Standard Indian abbreviations (`Ph 2` -> `phase 2`, `Blk A` -> `block a`, `Extn` -> `extension`, `Rd` -> `road`)
 *
 * IMPORTANT: Use ONLY for matching/deduplication within the SAME parent city.
 * Never use as a globally unique key across cities, and never overwrite official display names with it.
 */
export function normalizeLocalityMatchKey(raw: string): string {
  const nfkc = raw
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s*\((?:rv|ct|og|part)\)\s*$/i, "")
    .replace(/['’`]/g, "")
    .toLowerCase();

  // Separate letter-digit boundaries in standard sector/phase prefixes like "sec62" or "sector62"
  const separated = nfkc
    .replace(/\b(sec|sector|phase|ph|block|blk)[-_.\s]*([0-9]+[a-z]?)\b/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!separated) return "";

  const tokens = separated.split(" ").map((token) => {
    switch (token) {
      case "sec":
        return "sector";
      case "ph":
        return "phase";
      case "blk":
        return "block";
      case "ext":
      case "extn":
        return "extension";
      case "rd":
        return "road";
      case "ngr":
        return "nagar";
      case "clny":
        return "colony";
      case "indl":
        return "industrial";
      case "soc":
        return "society";
      case "marg":
        return "road";
      default:
        return token;
    }
  });

  return tokens.join(" ").trim();
}

export function buildLocalitySlug(localityName: string, citySlug: string): string {
  const cleanLocality = normalizeDisplayName(localityName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const cleanCity = citySlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = [cleanLocality || "locality", cleanCity].filter(Boolean).join("-");
  return base.slice(0, 130);
}

/**
 * Validates Indian geographic coordinates and builds a strictly `[longitude, latitude]` GeoJSON Point.
 * Explicitly distinguishes missing coordinates from invalid, zero `(0,0)`, reversed `(lng,lat)`,
 * and out-of-India coordinates.
 */
export function validateIndiaCoordinates(
  rawLatitude: unknown,
  rawLongitude: unknown
): CoordinateValidationResult {
  const latEmpty =
    rawLatitude === undefined ||
    rawLatitude === null ||
    (typeof rawLatitude === "string" && rawLatitude.trim() === "");
  const lngEmpty =
    rawLongitude === undefined ||
    rawLongitude === null ||
    (typeof rawLongitude === "string" && rawLongitude.trim() === "");

  if (latEmpty && lngEmpty) {
    return {
      status: "MISSING",
      valid: true,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: null,
      suggestedCorrection: null,
    };
  }

  if (latEmpty !== lngEmpty) {
    return {
      status: "INVALID",
      valid: false,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: "Both latitude and longitude must be provided together, or both omitted.",
      suggestedCorrection: "Supply both numeric WGS84 latitude and longitude or leave both empty.",
    };
  }

  const lat = typeof rawLatitude === "number" ? rawLatitude : Number(String(rawLatitude).trim());
  const lng = typeof rawLongitude === "number" ? rawLongitude : Number(String(rawLongitude).trim());

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return {
      status: "INVALID",
      valid: false,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: "Latitude and longitude must be valid finite numbers.",
      suggestedCorrection: "Provide decimal degrees (e.g., latitude 28.4595, longitude 77.0266).",
    };
  }

  if (lat === 0 && lng === 0) {
    return {
      status: "INVALID",
      valid: false,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: "Zero coordinates (0, 0) are invalid placeholder values.",
      suggestedCorrection: "Leave coordinates empty if verified coordinates are unavailable.",
    };
  }

  // Detect longitude/latitude swap: India's latitude is ~6..38.5 and longitude is ~67..98.5
  if (
    lat >= INDIA_LNG_MIN &&
    lat <= INDIA_LNG_MAX &&
    lng >= INDIA_LAT_MIN &&
    lng <= INDIA_LAT_MAX
  ) {
    return {
      status: "REVERSED",
      valid: false,
      isReversed: true,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: `Latitude (${lat}) and longitude (${lng}) appear reversed for India.`,
      suggestedCorrection: `Swap to latitude=${lng}, longitude=${lat} (GeoJSON stores [longitude, latitude]).`,
    };
  }

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return {
      status: "INVALID",
      valid: false,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: `Coordinates (${lat}, ${lng}) exceed WGS84 bounds.`,
      suggestedCorrection: "Use valid decimal degree WGS84 coordinates within India.",
    };
  }

  if (
    lat < INDIA_LAT_MIN ||
    lat > INDIA_LAT_MAX ||
    lng < INDIA_LNG_MIN ||
    lng > INDIA_LNG_MAX
  ) {
    return {
      status: "OUT_OF_INDIA_BOUNDS",
      valid: false,
      isReversed: false,
      latitude: null,
      longitude: null,
      geoJsonPoint: null,
      error: `Coordinates (${lat}, ${lng}) fall outside India geographic bounds (lat ${INDIA_LAT_MIN}–${INDIA_LAT_MAX}, lng ${INDIA_LNG_MIN}–${INDIA_LNG_MAX}).`,
      suggestedCorrection: "Verify coordinates against an authoritative Indian geographic source.",
    };
  }

  return {
    status: "VALID",
    valid: true,
    isReversed: false,
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    geoJsonPoint: {
      type: "Point",
      coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
    },
    error: null,
    suggestedCorrection: null,
  };
}

/**
 * Validates an individual 6-digit Indian PIN code (first digit 1–9).
 */
export function validateIndianPincode(raw: unknown): {
  valid: boolean;
  normalized: string | null;
  error: string | null;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, normalized: null, error: null };
  }
  const str = String(raw).trim();
  if (!str) {
    return { valid: true, normalized: null, error: null };
  }
  if (!INDIAN_PINCODE_REGEX.test(str)) {
    return {
      valid: false,
      normalized: null,
      error: `Invalid Indian PIN code "${str}". Must be 6 digits starting with 1–9.`,
    };
  }
  return { valid: true, normalized: str, error: null };
}

/**
 * Parses and validates zero, one, or multiple Indian PIN codes associated with a locality.
 * Never forces a 1:1 postal mapping and preserves missing PIN codes cleanly.
 */
export function normalizeIndianPincodes(
  input: string | readonly string[] | null | undefined
): {
  validPincodes: string[];
  invalidPincodes: string[];
  primaryPincode: string | null;
} {
  if (input === null || input === undefined) {
    return { validPincodes: [], invalidPincodes: [], primaryPincode: null };
  }
  const rawTokens = Array.isArray(input)
    ? input.flatMap((entry) => String(entry).split(/[,;|/\s]+/))
    : String(input).split(/[,;|/\s]+/);

  const validSet = new Set<string>();
  const invalidSet = new Set<string>();

  for (const token of rawTokens) {
    const clean = token.trim();
    if (!clean) continue;
    if (INDIAN_PINCODE_REGEX.test(clean)) {
      validSet.add(clean);
    } else {
      invalidSet.add(clean);
    }
  }

  const validPincodes = Array.from(validSet);
  return {
    validPincodes,
    invalidPincodes: Array.from(invalidSet),
    primaryPincode: validPincodes[0] ?? null,
  };
}

export interface ExistingLocalitySnapshot {
  id: string;
  cityId: string;
  name: string;
  slug: string;
  sourceRecordId?: string | null;
  classification?: LocalityClassification | string | null;
  verificationStatus?: DataVerificationStatus | string | null;
  isActive?: boolean;
}

export interface ExistingLocalityAliasSnapshot {
  id: string;
  localityId: string;
  cityId?: string | null;
  alias: string;
  normalizedAlias: string;
}

export type LocalityConflictKind =
  | "NONE"
  | "EXISTING_SOURCE_MATCH"
  | "EXACT_CANONICAL_MATCH"
  | "ALIAS_COLLISION"
  | "DIFFERENT_CLASSIFICATION_OVERLAP";

export interface LocalityConflictCheckResult {
  kind: LocalityConflictKind;
  matchedLocalityId: string | null;
  matchedLocalityName: string | null;
  matchedViaAlias: string | null;
  requiresReview: boolean;
  reason: string | null;
}

/**
 * Checks whether a candidate locality record within a specific `cityId` matches an existing
 * canonical record, source identifier, or approved alias.
 *
 * Notice: Matching is STRICTLY scoped to `cityId` (plus optional `sourceRecordId` within the same city)
 * so legitimate same-name localities in DIFFERENT cities (e.g. "Sector 15" in Gurugram vs Noida vs Faridabad)
 * are NEVER erroneously merged!
 */
export function detectLocalityConflict(params: {
  cityId: string;
  name: string;
  sourceRecordId?: string | null;
  classification?: LocalityClassification;
  existingInCity: readonly ExistingLocalitySnapshot[];
  existingAliasesInCity?: readonly ExistingLocalityAliasSnapshot[];
}): LocalityConflictCheckResult {
  const {
    cityId,
    name,
    sourceRecordId,
    classification,
    existingInCity,
    existingAliasesInCity = [],
  } = params;

  const sameCityRecords = existingInCity.filter((loc) => loc.cityId === cityId);
  const candidateMatchKey = normalizeLocalityMatchKey(name);
  const candidateAliasKey = normalizeLocationAliasText(name);

  // 1. Exact source record identifier match within same city (deterministic idempotent match)
  if (sourceRecordId) {
    const cleanSourceId = sourceRecordId.trim();
    const bySource = sameCityRecords.find(
      (loc) => loc.sourceRecordId && loc.sourceRecordId.trim() === cleanSourceId
    );
    if (bySource) {
      return {
        kind: "EXISTING_SOURCE_MATCH",
        matchedLocalityId: bySource.id,
        matchedLocalityName: bySource.name,
        matchedViaAlias: null,
        requiresReview: false,
        reason: `Matched existing locality "${bySource.name}" via sourceRecordId "${cleanSourceId}".`,
      };
    }
  }

  // 2. Normalized canonical name match within the SAME city
  const byName = sameCityRecords.find(
    (loc) =>
      normalizeLocalityMatchKey(loc.name) === candidateMatchKey ||
      normalizeLocationAliasText(loc.name) === candidateAliasKey
  );
  if (byName) {
    if (
      classification &&
      byName.classification &&
      byName.classification !== classification &&
      byName.classification !== "UNVERIFIED_USER_SUBMITTED"
    ) {
      return {
        kind: "DIFFERENT_CLASSIFICATION_OVERLAP",
        matchedLocalityId: byName.id,
        matchedLocalityName: byName.name,
        matchedViaAlias: null,
        requiresReview: true,
        reason: `Locality "${name}" matches existing "${byName.name}" in the same city with a different classification (${byName.classification} vs ${classification}).`,
      };
    }
    return {
      kind: "EXACT_CANONICAL_MATCH",
      matchedLocalityId: byName.id,
      matchedLocalityName: byName.name,
      matchedViaAlias: null,
      requiresReview: false,
      reason: `Normalized name matches existing canonical locality "${byName.name}" in the same city.`,
    };
  }

  // 3. Approved alias match within the SAME city
  const sameCityIds = new Set(sameCityRecords.map((l) => l.id));
  const aliasMatch = existingAliasesInCity.find(
    (a) =>
      sameCityIds.has(a.localityId) &&
      (a.normalizedAlias === candidateAliasKey ||
        normalizeLocalityMatchKey(a.alias) === candidateMatchKey)
  );
  if (aliasMatch) {
    const target = sameCityRecords.find((l) => l.id === aliasMatch.localityId);
    return {
      kind: "ALIAS_COLLISION",
      matchedLocalityId: aliasMatch.localityId,
      matchedLocalityName: target?.name ?? null,
      matchedViaAlias: aliasMatch.alias,
      requiresReview: true,
      reason: `Input "${name}" collides with approved alias "${aliasMatch.alias}" for "${target?.name ?? aliasMatch.localityId}".`,
    };
  }

  return {
    kind: "NONE",
    matchedLocalityId: null,
    matchedLocalityName: null,
    matchedViaAlias: null,
    requiresReview: false,
    reason: null,
  };
}

/**
 * Verified canonical Indian city name ↔ historical/official alias groups.
 * Strictly maps identical geographic cities (never merges distinct locations) so
 * queries for "Bengaluru" match active listings tagged "Bangalore", "Gurugram" matches
 * "Gurgaon", "Mumbai" matches "Bombay", etc.
 */
const VERIFIED_CITY_ALIAS_GROUPS: readonly (readonly string[])[] = [
  ["Bengaluru", "Bangalore"],
  ["Gurugram", "Gurgaon"],
  ["Mumbai", "Bombay", "Greater Mumbai", "Brihanmumbai"],
  ["Delhi", "New Delhi"],
  ["Chennai", "Madras"],
  ["Kolkata", "Calcutta"],
  ["Prayagraj", "Allahabad"],
  ["Vadodara", "Baroda"],
  ["Kochi", "Cochin"],
  ["Thiruvananthapuram", "Trivandrum"],
  ["Mysuru", "Mysore"],
  ["Mangaluru", "Mangalore"],
  ["Hubballi", "Hubli"],
  ["Belagavi", "Belgaum"],
  ["Puducherry", "Pondicherry"],
  ["Shimla", "Simla"],
  ["Visakhapatnam", "Vizag"],
  ["Varanasi", "Benares", "Banaras"],
  ["Chhatrapati Sambhajinagar", "Aurangabad"],
  ["Port Blair", "Sri Vijaya Puram"],
  ["Greater Noida", "Gr Noida"],
];

export function getVerifiedCityAliasVariants(
  cityName: string,
  extraAliases: readonly string[] = []
): string[] {
  const trimmed = normalizeDisplayName(cityName);
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase();
  const variants = new Map<string, string>();
  variants.set(lower, trimmed);

  for (const group of VERIFIED_CITY_ALIAS_GROUPS) {
    if (group.some((item) => item.toLowerCase() === lower)) {
      for (const item of group) {
        variants.set(item.toLowerCase(), item);
      }
    }
  }

  for (const alias of extraAliases) {
    const clean = normalizeDisplayName(alias);
    if (clean) {
      variants.set(clean.toLowerCase(), clean);
    }
  }

  return Array.from(variants.values());
}
