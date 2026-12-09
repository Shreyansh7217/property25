import {
  buildLocalitySlug,
  COORDINATE_TYPES,
  DATA_VERIFICATION_STATUSES,
  detectLocalityConflict,
  LOCALITY_CLASSIFICATIONS,
  normalizeDisplayName,
  normalizeIndianPincodes,
  normalizeLocalityMatchKey,
  validateIndiaCoordinates,
  type CoordinateType,
  type DataVerificationStatus,
  type ExistingLocalityAliasSnapshot,
  type ExistingLocalitySnapshot,
  type GeoJsonPoint,
  type LocalityClassification,
} from "@/lib/locations/normalization";
import { normalizeLocationAliasText } from "@/validations/locations";

/**
 * Pure Curated Locality Enrichment Planner & Executor (BE-03 Phases 05–20, 35–36, 39, 43, 48).
 *
 * Design guarantees:
 * - Defaults strictly to DRY_RUN (zero database writes).
 * - Preserves existing canonical city/locality IDs and existing property references.
 * - Never fabricates coordinates, PIN codes, or government codes.
 * - Distinguishes official LGD units from recognized localities and user-submitted entries.
 * - Supports idempotent repeated runs and controlled non-destructive enrichment updates.
 */

export interface CuratedLocalitySourceRecord {
  sourceRecordId: string;
  name: string;
  originalDisplayName?: string | null;
  cityLgdCode?: string | null;
  citySlug?: string | null;
  cityName?: string | null;
  stateCode?: string | null;
  stateName?: string | null;
  districtName?: string | null;
  classification: LocalityClassification;
  aliases?: string[];
  pincodes?: string[] | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  coordinateType?: CoordinateType | null;
  coordinateSource?: string | null;
  sourceName: string;
  sourceUrl: string;
  sourceVersion?: string | null;
  license?: string | null;
  verificationStatus?: DataVerificationStatus | null;
  isPopular?: boolean;
  displayOrder?: number;
  wave?: 1 | 2 | 3;
}

export interface CanonicalCityRef {
  id: string;
  name: string;
  slug: string;
  stateId: string;
  stateName: string;
  stateCode: string;
  districtName?: string | null;
  lgdCode?: string | null;
  alternateLgdCodes?: string[];
  isActive: boolean;
}

export interface PlannedLocalityInsert {
  rowNumber: number;
  sourceRecordId: string;
  cityId: string;
  cityName: string;
  citySlug: string;
  stateName: string;
  name: string;
  originalDisplayName: string;
  normalizedName: string;
  slug: string;
  district: string | null;
  pincode: string | null;
  pincodes: string[];
  latitude: number | null;
  longitude: number | null;
  locationPoint: GeoJsonPoint | null;
  coordinateType: CoordinateType | null;
  coordinateSource: string | null;
  classification: LocalityClassification;
  verificationStatus: DataVerificationStatus;
  sourceName: string;
  sourceUrl: string;
  sourceVersion: string | null;
  license: string | null;
  importBatchId: string;
  isPopular: boolean;
  displayOrder: number;
  aliases: string[];
}

export interface PlannedLocalityUpdate {
  rowNumber: number;
  existingLocalityId: string;
  existingLocalityName: string;
  cityId: string;
  cityName: string;
  sourceRecordId: string;
  changes: Record<string, unknown>;
  reason: string;
  aliasesToAdd: string[];
}

export interface LocalityImportIssue {
  rowNumber: number;
  sourceRecordId: string;
  localityName: string;
  cityInput: string;
  category:
    | "MISSING_PARENT_CITY"
    | "AMBIGUOUS_PARENT"
    | "DUPLICATE_SOURCE_ID"
    | "DUPLICATE_LOCALITY_NAME"
    | "ALIAS_COLLISION"
    | "INVALID_COORDINATES"
    | "REVERSED_COORDINATES"
    | "INVALID_PROVENANCE"
    | "CLASSIFICATION_CONFLICT"
    | "INVALID_NAME"
    | "UNVERIFIED_POSTAL";
  field: string;
  error: string;
  suggestedCorrection: string;
}

export interface SourceAttributionSummary {
  sourceName: string;
  sourceUrl: string;
  sourceVersion: string | null;
  license: string | null;
  recordCount: number;
}

export interface LocalityDryRunReport {
  mode: "DRY_RUN" | "APPLY";
  importBatchId: string;
  generatedAt: string;
  summary: {
    sourceRecordCount: number;
    validatedRecords: number;
    existingMatches: number;
    proposedNewRecords: number;
    proposedUpdates: number;
    duplicateCandidates: number;
    ambiguousParentLocations: number;
    missingCoordinates: number;
    invalidCoordinates: number;
    reversedCoordinates: number;
    unverifiedPostalData: number;
    needsReviewRecords: number;
    rejectedRecords: number;
  };
  byCity: Record<
    string,
    {
      cityId: string;
      cityName: string;
      stateName: string;
      existingMatches: number;
      proposedNew: number;
      proposedUpdates: number;
      withCoordinates: number;
      withPincodes: number;
    }
  >;
  sourceAttribution: SourceAttributionSummary[];
  plannedInserts: PlannedLocalityInsert[];
  plannedUpdates: PlannedLocalityUpdate[];
  existingMatchRecords: Array<{
    rowNumber: number;
    sourceRecordId: string;
    existingLocalityId: string;
    existingLocalityName: string;
    cityName: string;
    reason: string;
  }>;
  reviewQueue: LocalityImportIssue[];
  rejectedItems: LocalityImportIssue[];
}

export interface ExistingLocalityWithMeta extends ExistingLocalitySnapshot {
  pincode?: string | null;
  pincodes?: string[];
  latitude?: number | null;
  longitude?: number | null;
  district?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  manuallyVerified?: boolean;
}

function resolveParentCity(
  record: CuratedLocalitySourceRecord,
  cities: readonly CanonicalCityRef[]
): {
  status: "MATCHED" | "MISSING" | "AMBIGUOUS";
  city: CanonicalCityRef | null;
  candidates: CanonicalCityRef[];
  detail: string;
} {
  const activeCities = cities.filter((c) => c.isActive);

  // 1. Exact LGD code match (including alternate LGD codes for merged municipal corporations)
  if (record.cityLgdCode && record.cityLgdCode.trim()) {
    const code = record.cityLgdCode.trim();
    const lgdMatches = activeCities.filter(
      (c) =>
        c.lgdCode === code ||
        (Array.isArray(c.alternateLgdCodes) && c.alternateLgdCodes.includes(code))
    );
    if (lgdMatches.length === 1) {
      return { status: "MATCHED", city: lgdMatches[0]!, candidates: lgdMatches, detail: "Matched by LGD code." };
    }
    if (lgdMatches.length > 1) {
      return {
        status: "AMBIGUOUS",
        city: null,
        candidates: lgdMatches,
        detail: `Multiple active cities share LGD code "${code}".`,
      };
    }
  }

  // 2. Exact canonical city slug match
  if (record.citySlug && record.citySlug.trim()) {
    const slug = record.citySlug.trim().toLowerCase();
    const slugMatches = activeCities.filter((c) => c.slug.toLowerCase() === slug);
    if (slugMatches.length === 1) {
      return { status: "MATCHED", city: slugMatches[0]!, candidates: slugMatches, detail: "Matched by citySlug." };
    }
  }

  // 3. Name match (scoped by stateCode or stateName if provided; flags ambiguity if multiple cities share the name)
  if (record.cityName && record.cityName.trim()) {
    const normCity = normalizeLocationAliasText(record.cityName);
    const stateCode = record.stateCode?.trim().toUpperCase() || null;
    const normState = record.stateName ? normalizeLocationAliasText(record.stateName) : null;

    let nameMatches = activeCities.filter(
      (c) => normalizeLocationAliasText(c.name) === normCity
    );

    if (stateCode) {
      nameMatches = nameMatches.filter((c) => c.stateCode.toUpperCase() === stateCode);
    } else if (normState) {
      nameMatches = nameMatches.filter(
        (c) => normalizeLocationAliasText(c.stateName) === normState
      );
    }

    if (nameMatches.length === 1) {
      return {
        status: "MATCHED",
        city: nameMatches[0]!,
        candidates: nameMatches,
        detail: "Matched unambiguously by city name.",
      };
    }
    if (nameMatches.length > 1) {
      return {
        status: "AMBIGUOUS",
        city: null,
        candidates: nameMatches,
        detail: `City name "${record.cityName}" matches ${nameMatches.length} active cities (${nameMatches
          .map((c) => `${c.name}, ${c.stateName} [${c.slug}]`)
          .slice(0, 4)
          .join("; ")}).`,
      };
    }
  }

  return {
    status: "MISSING",
    city: null,
    candidates: [],
    detail: `No active canonical city matched (lgdCode=${record.cityLgdCode ?? "-"}, slug=${record.citySlug ?? "-"}, name=${record.cityName ?? "-"}).`,
  };
}

/**
 * Evaluates a batch of curated locality source records against canonical cities, existing
 * localities, and approved aliases — purely in memory with ZERO database writes.
 */
export function planCuratedLocalityImport(params: {
  records: readonly CuratedLocalitySourceRecord[];
  cities: readonly CanonicalCityRef[];
  existingLocalities: readonly ExistingLocalityWithMeta[];
  existingAliases?: readonly ExistingLocalityAliasSnapshot[];
  importBatchId: string;
  allowControlledUpdates?: boolean;
}): LocalityDryRunReport {
  const {
    records,
    cities,
    existingLocalities,
    existingAliases = [],
    importBatchId,
    allowControlledUpdates = true,
  } = params;

  const plannedInserts: PlannedLocalityInsert[] = [];
  const plannedUpdates: PlannedLocalityUpdate[] = [];
  const existingMatchRecords: LocalityDryRunReport["existingMatchRecords"] = [];
  const reviewQueue: LocalityImportIssue[] = [];
  const rejectedItems: LocalityImportIssue[] = [];
  const byCity: LocalityDryRunReport["byCity"] = {};
  const attributionMap = new Map<string, SourceAttributionSummary>();

  const seenSourceRecordIds = new Set<string>();
  const seenCityMatchKeys = new Set<string>();
  const reservedSlugs = new Set(existingLocalities.map((l) => l.slug.toLowerCase()));

  let validatedRecords = 0;
  let duplicateCandidates = 0;
  let ambiguousParentLocations = 0;
  let missingCoordinates = 0;
  let invalidCoordinates = 0;
  let reversedCoordinates = 0;
  let unverifiedPostalData = 0;

  const ensureCityBucket = (city: CanonicalCityRef) => {
    if (!byCity[city.slug]) {
      byCity[city.slug] = {
        cityId: city.id,
        cityName: city.name,
        stateName: city.stateName,
        existingMatches: 0,
        proposedNew: 0,
        proposedUpdates: 0,
        withCoordinates: 0,
        withPincodes: 0,
      };
    }
    return byCity[city.slug]!;
  };

  records.forEach((record, index) => {
    const rowNumber = index + 1;
    const cleanSourceId = (record.sourceRecordId ?? "").trim();
    const displayName = normalizeDisplayName(record.name ?? "");
    const originalDisplayName = normalizeDisplayName(
      record.originalDisplayName || record.name || ""
    );
    const cityLabel =
      record.citySlug || record.cityName || record.cityLgdCode || "(unspecified)";

    // Track source attribution
    const srcName = (record.sourceName ?? "").trim();
    const srcUrl = (record.sourceUrl ?? "").trim();
    if (srcName) {
      const attrKey = `${srcName}::${srcUrl}::${record.sourceVersion ?? ""}`;
      const prev = attributionMap.get(attrKey);
      if (prev) prev.recordCount += 1;
      else {
        attributionMap.set(attrKey, {
          sourceName: srcName,
          sourceUrl: srcUrl,
          sourceVersion: record.sourceVersion ?? null,
          license: record.license ?? null,
          recordCount: 1,
        });
      }
    }

    // 1. Validate required provenance & classification (Phases 05 & 07)
    if (!cleanSourceId || !srcName || !srcUrl) {
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId || `(row-${rowNumber})`,
        localityName: displayName || "(empty)",
        cityInput: cityLabel,
        category: "INVALID_PROVENANCE",
        field: !cleanSourceId ? "sourceRecordId" : !srcName ? "sourceName" : "sourceUrl",
        error: "Source provenance is incomplete (sourceRecordId, sourceName, and sourceUrl are required).",
        suggestedCorrection: "Supply authoritative sourceName, sourceUrl, and stable sourceRecordId.",
      });
      return;
    }

    if (!LOCALITY_CLASSIFICATIONS.includes(record.classification)) {
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName || "(empty)",
        cityInput: cityLabel,
        category: "INVALID_PROVENANCE",
        field: "classification",
        error: `Unsupported locality classification "${String(record.classification)}".`,
        suggestedCorrection: `Use one of: ${LOCALITY_CLASSIFICATIONS.join(", ")}.`,
      });
      return;
    }

    if (!displayName || displayName.length < 2 || displayName.length > 120) {
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName || "(empty)",
        cityInput: cityLabel,
        category: "INVALID_NAME",
        field: "name",
        error: "Locality name must be between 2 and 120 characters.",
        suggestedCorrection: "Provide a valid verified locality display name.",
      });
      return;
    }

    // 2. Detect in-batch duplicate sourceRecordId
    if (seenSourceRecordIds.has(cleanSourceId)) {
      duplicateCandidates += 1;
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: cityLabel,
        category: "DUPLICATE_SOURCE_ID",
        field: "sourceRecordId",
        error: `Duplicate sourceRecordId "${cleanSourceId}" found within the same import batch.`,
        suggestedCorrection: "Deduplicate source records by stable sourceRecordId before importing.",
      });
      return;
    }
    seenSourceRecordIds.add(cleanSourceId);

    // 3. Resolve canonical parent city (Phase 04 & 10)
    const parentResult = resolveParentCity(record, cities);
    if (parentResult.status === "MISSING") {
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: cityLabel,
        category: "MISSING_PARENT_CITY",
        field: "citySlug",
        error: parentResult.detail,
        suggestedCorrection: "Map record to an existing active canonical citySlug or cityLgdCode.",
      });
      return;
    }
    if (parentResult.status === "AMBIGUOUS" || !parentResult.city) {
      ambiguousParentLocations += 1;
      reviewQueue.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: cityLabel,
        category: "AMBIGUOUS_PARENT",
        field: "cityName",
        error: parentResult.detail,
        suggestedCorrection: "Disambiguate parent city by specifying cityLgdCode or canonical citySlug + stateCode.",
      });
      return;
    }

    const parentCity = parentResult.city;

    // 4. Validate coordinates (Phases 14, 15, 35)
    const coordCheck = validateIndiaCoordinates(record.latitude, record.longitude);
    if (coordCheck.status === "MISSING") {
      missingCoordinates += 1;
    } else if (!coordCheck.valid) {
      invalidCoordinates += 1;
      if (coordCheck.isReversed) reversedCoordinates += 1;
      rejectedItems.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: parentCity.name,
        category: coordCheck.isReversed ? "REVERSED_COORDINATES" : "INVALID_COORDINATES",
        field: "latitude,longitude",
        error: coordCheck.error ?? "Invalid coordinates.",
        suggestedCorrection:
          coordCheck.suggestedCorrection ??
          "Supply valid India WGS84 coordinates or leave coordinates blank.",
      });
      return;
    }

    // 5. Validate optional single or multiple PIN codes (Phase 16)
    const pincodeResult = normalizeIndianPincodes(record.pincodes);
    if (pincodeResult.invalidPincodes.length > 0) {
      unverifiedPostalData += 1;
      reviewQueue.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: parentCity.name,
        category: "UNVERIFIED_POSTAL",
        field: "pincodes",
        error: `Invalid Indian PIN code(s) ignored: ${pincodeResult.invalidPincodes.join(", ")}.`,
        suggestedCorrection: "Supply valid 6-digit Indian PIN codes (e.g. 400050) or leave blank.",
      });
    }

    const normalizedName = normalizeLocalityMatchKey(displayName);
    const cityMatchKey = `${parentCity.id}::${normalizedName}`;

    // 6. Detect in-batch duplicate locality name in the SAME parent city
    if (seenCityMatchKeys.has(cityMatchKey)) {
      duplicateCandidates += 1;
      reviewQueue.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: parentCity.name,
        category: "DUPLICATE_LOCALITY_NAME",
        field: "name",
        error: `Duplicate locality "${displayName}" for city "${parentCity.name}" in the same batch.`,
        suggestedCorrection: "Merge duplicate entries or attach alternate spelling as an alias.",
      });
      return;
    }
    seenCityMatchKeys.add(cityMatchKey);

    // Prepare clean aliases (excluding exact canonical name)
    const cleanAliases = Array.from(
      new Set(
        (record.aliases ?? [])
          .map((a) => normalizeDisplayName(a))
          .filter(
            (a) =>
              normalizeLocationAliasText(a).length >= 2 &&
              normalizeLocalityMatchKey(a) !== normalizedName
          )
      )
    );

    const bucket = ensureCityBucket(parentCity);
    validatedRecords += 1;

    // 7. Reconcile against existing DB localities & approved aliases (Phases 13 & 19)
    const conflict = detectLocalityConflict({
      cityId: parentCity.id,
      name: displayName,
      sourceRecordId: cleanSourceId,
      classification: record.classification,
      existingInCity: existingLocalities,
      existingAliasesInCity: existingAliases,
    });

    if (conflict.kind === "ALIAS_COLLISION") {
      duplicateCandidates += 1;
      reviewQueue.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: parentCity.name,
        category: "ALIAS_COLLISION",
        field: "name",
        error: conflict.reason ?? "Collides with an existing approved locality alias.",
        suggestedCorrection: `Review whether "${displayName}" is an alias of existing "${conflict.matchedLocalityName}".`,
      });
      return;
    }

    if (conflict.kind === "DIFFERENT_CLASSIFICATION_OVERLAP") {
      duplicateCandidates += 1;
      reviewQueue.push({
        rowNumber,
        sourceRecordId: cleanSourceId,
        localityName: displayName,
        cityInput: parentCity.name,
        category: "CLASSIFICATION_CONFLICT",
        field: "classification",
        error: conflict.reason ?? "Classification conflict with existing locality.",
        suggestedCorrection: "Review classification difference before reconciling records.",
      });
      return;
    }

    if (
      conflict.kind === "EXISTING_SOURCE_MATCH" ||
      conflict.kind === "EXACT_CANONICAL_MATCH"
    ) {
      const existing = existingLocalities.find((l) => l.id === conflict.matchedLocalityId);
      if (!existing) return;

      // Controlled non-destructive enrichment updates ONLY (never change canonical id/slug/cityId,
      // and never overwrite manually verified metadata blindly!)
      const changes: Record<string, unknown> = {};
      if (allowControlledUpdates && !existing.manuallyVerified) {
        if (!existing.sourceRecordId) changes.sourceRecordId = cleanSourceId;
        if (!existing.sourceName) changes.sourceName = srcName;
        if (!existing.sourceUrl) changes.sourceUrl = srcUrl;
        if (!existing.classification || existing.classification === "UNVERIFIED_USER_SUBMITTED") {
          changes.classification = record.classification;
        }
        if (
          coordCheck.status === "VALID" &&
          (existing.latitude === null || existing.latitude === undefined)
        ) {
          changes.latitude = coordCheck.latitude;
          changes.longitude = coordCheck.longitude;
          changes.locationPoint = coordCheck.geoJsonPoint;
          changes.coordinateType =
            record.coordinateType && COORDINATE_TYPES.includes(record.coordinateType)
              ? record.coordinateType
              : "APPROXIMATE_CENTER";
          changes.coordinateSource = record.coordinateSource ?? srcName;
        }
        if (pincodeResult.validPincodes.length > 0) {
          const existingPins = new Set([
            ...(existing.pincodes ?? []),
            ...(existing.pincode ? [existing.pincode] : []),
          ]);
          const mergedPins = Array.from(
            new Set([...existingPins, ...pincodeResult.validPincodes])
          );
          if (mergedPins.length > existingPins.size) {
            changes.pincodes = mergedPins;
            if (!existing.pincode) changes.pincode = mergedPins[0];
          }
        }
        if (!existing.district && (record.districtName || parentCity.districtName)) {
          changes.district = record.districtName ?? parentCity.districtName ?? null;
        }
      }

      const existingAliasKeys = new Set(
        existingAliases
          .filter((a) => a.localityId === existing.id)
          .map((a) => a.normalizedAlias)
      );
      const aliasesToAdd = cleanAliases.filter(
        (a) => !existingAliasKeys.has(normalizeLocationAliasText(a))
      );

      if (Object.keys(changes).length > 0 || aliasesToAdd.length > 0) {
        plannedUpdates.push({
          rowNumber,
          existingLocalityId: existing.id,
          existingLocalityName: existing.name,
          cityId: parentCity.id,
          cityName: parentCity.name,
          sourceRecordId: cleanSourceId,
          changes,
          reason: conflict.reason ?? "Controlled metadata enrichment on existing canonical record.",
          aliasesToAdd,
        });
        bucket.proposedUpdates += 1;
      } else {
        existingMatchRecords.push({
          rowNumber,
          sourceRecordId: cleanSourceId,
          existingLocalityId: existing.id,
          existingLocalityName: existing.name,
          cityName: parentCity.name,
          reason: conflict.reason ?? "Already up to date (idempotent skip).",
        });
        bucket.existingMatches += 1;
      }
      if (coordCheck.status === "VALID") bucket.withCoordinates += 1;
      if (pincodeResult.validPincodes.length > 0) bucket.withPincodes += 1;
      return;
    }

    // 8. Clean new locality insert
    let slug = buildLocalitySlug(displayName, parentCity.slug);
    if (reservedSlugs.has(slug)) {
      const suffix = cleanSourceId
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        .slice(-6) || `r${rowNumber}`;
      slug = `${slug.slice(0, 120)}-${suffix}`;
    }
    reservedSlugs.add(slug);

    const verificationStatus: DataVerificationStatus =
      record.verificationStatus &&
      DATA_VERIFICATION_STATUSES.includes(record.verificationStatus)
        ? record.verificationStatus
        : "PARTIALLY_VERIFIED";

    plannedInserts.push({
      rowNumber,
      sourceRecordId: cleanSourceId,
      cityId: parentCity.id,
      cityName: parentCity.name,
      citySlug: parentCity.slug,
      stateName: parentCity.stateName,
      name: displayName,
      originalDisplayName,
      normalizedName,
      slug,
      district: record.districtName?.trim() || parentCity.districtName || null,
      pincode: pincodeResult.primaryPincode,
      pincodes: pincodeResult.validPincodes,
      latitude: coordCheck.latitude,
      longitude: coordCheck.longitude,
      locationPoint: coordCheck.geoJsonPoint,
      coordinateType:
        coordCheck.status === "VALID"
          ? record.coordinateType && COORDINATE_TYPES.includes(record.coordinateType)
            ? record.coordinateType
            : "APPROXIMATE_CENTER"
          : null,
      coordinateSource:
        coordCheck.status === "VALID" ? record.coordinateSource ?? srcName : null,
      classification: record.classification,
      verificationStatus,
      sourceName: srcName,
      sourceUrl: srcUrl,
      sourceVersion: record.sourceVersion ?? null,
      license: record.license ?? null,
      importBatchId,
      isPopular: Boolean(record.isPopular),
      displayOrder:
        typeof record.displayOrder === "number" && Number.isFinite(record.displayOrder)
          ? Math.max(0, Math.min(10000, Math.round(record.displayOrder)))
          : 50,
      aliases: cleanAliases,
    });

    bucket.proposedNew += 1;
    if (coordCheck.status === "VALID") bucket.withCoordinates += 1;
    if (pincodeResult.validPincodes.length > 0) bucket.withPincodes += 1;
  });

  return {
    mode: "DRY_RUN",
    importBatchId,
    generatedAt: new Date().toISOString(),
    summary: {
      sourceRecordCount: records.length,
      validatedRecords,
      existingMatches: existingMatchRecords.length,
      proposedNewRecords: plannedInserts.length,
      proposedUpdates: plannedUpdates.length,
      duplicateCandidates,
      ambiguousParentLocations,
      missingCoordinates,
      invalidCoordinates,
      reversedCoordinates,
      unverifiedPostalData,
      needsReviewRecords: reviewQueue.length,
      rejectedRecords: rejectedItems.length,
    },
    byCity,
    sourceAttribution: Array.from(attributionMap.values()),
    plannedInserts,
    plannedUpdates,
    existingMatchRecords,
    reviewQueue,
    rejectedItems,
  };
}

export interface LocalityImportWriteAdapter {
  insertLocalitiesBatch: (
    items: readonly PlannedLocalityInsert[]
  ) => Promise<{ insertedCount: number; idBySourceRecordId: Map<string, string> }>;
  applyLocalityUpdate: (update: PlannedLocalityUpdate) => Promise<{ modified: boolean }>;
  upsertLocalityAliases: (
    aliases: ReadonlyArray<{ localityId: string; alias: string; normalizedAlias: string }>
  ) => Promise<{ insertedCount: number }>;
  recordImportRun: (payload: {
    importBatchId: string;
    mode: "APPLY";
    insertedCount: number;
    updatedCount: number;
    preservedCount: number;
    aliasesInsertedCount: number;
    errorCount: number;
    summary: LocalityDryRunReport["summary"];
    sourceAttribution: SourceAttributionSummary[];
  }) => Promise<void>;
  invalidateCaches?: () => void;
}

export interface LocalityImportExecutionResult {
  mode: "DRY_RUN" | "APPLY";
  wroteToDatabase: boolean;
  insertedCount: number;
  updatedCount: number;
  preservedCount: number;
  aliasesInsertedCount: number;
  batchCount: number;
  errors: string[];
}

/**
 * Executes a planned curated locality import.
 * GUARANTEES ZERO database writes when `dryRun !== false`.
 */
export async function executeCuratedLocalityImport(
  plan: LocalityDryRunReport,
  adapter: LocalityImportWriteAdapter,
  options: { dryRun: boolean; batchSize?: number } = { dryRun: true }
): Promise<LocalityImportExecutionResult> {
  if (options.dryRun !== false) {
    return {
      mode: "DRY_RUN",
      wroteToDatabase: false,
      insertedCount: 0,
      updatedCount: 0,
      preservedCount: plan.summary.existingMatches,
      aliasesInsertedCount: 0,
      batchCount: 0,
      errors: [],
    };
  }

  const batchSize = Math.min(Math.max(options.batchSize ?? 50, 1), 100);
  let insertedCount = 0;
  let updatedCount = 0;
  let aliasesInsertedCount = 0;
  let batchCount = 0;
  const errors: string[] = [];
  const pendingAliases: Array<{
    localityId: string;
    alias: string;
    normalizedAlias: string;
  }> = [];

  for (let i = 0; i < plan.plannedInserts.length; i += batchSize) {
    const chunk = plan.plannedInserts.slice(i, i + batchSize);
    batchCount += 1;
    try {
      const res = await adapter.insertLocalitiesBatch(chunk);
      insertedCount += res.insertedCount;
      for (const item of chunk) {
        const newId = res.idBySourceRecordId.get(item.sourceRecordId);
        if (!newId) continue;
        for (const alias of item.aliases) {
          pendingAliases.push({
            localityId: newId,
            alias,
            normalizedAlias: normalizeLocationAliasText(alias),
          });
        }
      }
    } catch (err) {
      errors.push(
        `Batch ${batchCount} insert failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  for (const update of plan.plannedUpdates) {
    try {
      if (Object.keys(update.changes).length > 0) {
        const res = await adapter.applyLocalityUpdate(update);
        if (res.modified) updatedCount += 1;
      }
      for (const alias of update.aliasesToAdd) {
        pendingAliases.push({
          localityId: update.existingLocalityId,
          alias,
          normalizedAlias: normalizeLocationAliasText(alias),
        });
      }
    } catch (err) {
      errors.push(
        `Update failed for locality ${update.existingLocalityId}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  if (pendingAliases.length > 0) {
    for (let i = 0; i < pendingAliases.length; i += batchSize) {
      const chunk = pendingAliases.slice(i, i + batchSize);
      try {
        const res = await adapter.upsertLocalityAliases(chunk);
        aliasesInsertedCount += res.insertedCount;
      } catch (err) {
        errors.push(
          `Alias upsert batch failed: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  await adapter.recordImportRun({
    importBatchId: plan.importBatchId,
    mode: "APPLY",
    insertedCount,
    updatedCount,
    preservedCount: plan.summary.existingMatches,
    aliasesInsertedCount,
    errorCount: errors.length,
    summary: plan.summary,
    sourceAttribution: plan.sourceAttribution,
  });

  adapter.invalidateCaches?.();

  return {
    mode: "APPLY",
    wroteToDatabase: insertedCount > 0 || updatedCount > 0 || aliasesInsertedCount > 0,
    insertedCount,
    updatedCount,
    preservedCount: plan.summary.existingMatches,
    aliasesInsertedCount,
    batchCount,
    errors,
  };
}
