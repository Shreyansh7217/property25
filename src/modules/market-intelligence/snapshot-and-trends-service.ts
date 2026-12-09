import { randomUUID } from "node:crypto";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  LocalityMarketSnapshotModel,
  MarketIntelligenceJobRunModel,
  PropertyPriceSnapshotModel,
  type NormalizedAreaBasis,
  type NormalizedListingPurpose,
  type PricingDataCategory,
  type PricingSourceType,
  type SnapshotEventType,
} from "@/models/MarketIntelligence";
import { ProjectModel } from "@/models/Property";
import {
  MarketIntelligenceNotFoundError,
  MarketIntelligenceValidationError,
} from "@/modules/market-intelligence/errors";
import {
  calculateObservedPricePerSqft,
  computeMedian,
  computePercentile,
  evaluateListingOutliers,
  extractPreferredPropertyArea,
  normalizeAreaToSqft,
  normalizePriceInr,
  resolveNormalizedPurpose,
  slugifyMarketKey,
} from "@/modules/market-intelligence/normalization";
import {
  DATA_SUFFICIENCY_POLICY,
  estimatePropertyValueBaseline,
  evaluateFairnessDiagnostics,
  evaluateValuationBacktesting,
  getFutureMlReadinessContract,
  selectComparableProperties,
  type ComparableCandidate,
  type PropertyValuationResult,
} from "@/modules/market-intelligence/valuation-engine";
import type {
  LocalityTrendsQueryInput,
  MarketDataImportRequestInput,
  ValuationEstimateRequestInput,
} from "@/validations/market-intelligence";

/**
 * property25 — BE-11 Historical Price Snapshots, Periodic Locality Aggregations,
 * Property Price Insights, Authorized Market Data Import & Super Admin Business Intelligence
 * (Phases 06–08, 21–25, 32–41).
 */

const AGGREGATION_VERSION = "LSF_LOC_AGG_V1";
const MIN_PERIOD_OBSERVATIONS_FOR_TREND_CHANGE = 3;

function toUtcMonthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function enumerateUtcMonths(fromMonth: string, toMonth: string, maxMonths: number): string[] {
  const [fy, fm] = fromMonth.split("-").map(Number);
  const [ty, tm] = toMonth.split("-").map(Number);
  if (!fy || !fm || !ty || !tm) return [];
  const startTotal = fy * 12 + (fm - 1);
  const endTotal = ty * 12 + (tm - 1);
  if (endTotal < startTotal) return [];
  const span = endTotal - startTotal + 1;
  if (span > maxMonths) {
    throw new MarketIntelligenceValidationError(
      `Requested time window (${span} months) exceeds maximum allowed bounded window (${maxMonths} months).`
    );
  }
  const months: string[] = [];
  for (let i = startTotal; i <= endTotal; i++) {
    const year = Math.floor(i / 12);
    const month = (i % 12) + 1;
    months.push(`${year}-${String(month).padStart(2, "0")}`);
  }
  return months;
}

function buildMonthBoundsUtc(periodKey: string): { periodStart: Date; periodEnd: Date } {
  const [y, m] = periodKey.split("-").map(Number);
  const periodStart = new Date(Date.UTC(y!, m! - 1, 1, 0, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(y!, m!, 0, 23, 59, 59, 999));
  return { periodStart, periodEnd };
}

export interface SnapshotPropertySourceInput {
  id: string;
  slug?: string | null;
  organizationId?: string | null;
  status: string;
  transactionType?: string | null;
  listingPurposeCode?: string | null;
  category?: string | null;
  propertyType?: string | null;
  price?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  bedrooms?: number | null;
  location?: {
    city?: string | null;
    locality?: string | null;
    cityRefId?: string | null;
    localityRefId?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
}

/**
 * Phase 06 & 07 — Append-Only Property Price Snapshot Capture.
 * - Never overwrites historical prices when a listing is later edited.
 * - Uses deterministic `dedupKey` so repeated runs on the same day with unchanged price/status do not duplicate rows.
 */
export async function capturePropertyPriceSnapshot(input: {
  property: SnapshotPropertySourceInput;
  eventType: SnapshotEventType;
  observationTimestamp?: Date;
  sourceReference?: string;
}): Promise<{
  captured: boolean;
  duplicateSkipped: boolean;
  snapshotId: string | null;
  outlierFlags: string[];
}> {
  if (!isMongoConfigured()) {
    throw new MarketIntelligenceValidationError("MongoDB is not configured.");
  }
  await connectToMongoDB();

  const { property, eventType } = input;
  const obsDate = input.observationTimestamp ?? new Date();
  const purpose = resolveNormalizedPurpose(property);
  const rawPrice = Number(property.price ?? 0);

  if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
    return {
      captured: false,
      duplicateSkipped: false,
      snapshotId: null,
      outlierFlags: ["MISSING_OR_NON_POSITIVE_PRICE"],
    };
  }

  const area = extractPreferredPropertyArea(property);
  const cityName = property.location?.city?.trim() || "Unknown";
  const localityName = property.location?.locality?.trim() || "Unknown";
  const citySlug = slugifyMarketKey(cityName) || "unknown";
  const localitySlug = slugifyMarketKey(localityName) || "unknown";
  const propertyCategory = (property.category || "RESIDENTIAL").toUpperCase();
  const propertyType = (property.propertyType || "APARTMENT").toUpperCase();

  const dataCategory: PricingDataCategory =
    purpose === "SALE" ? "LISTING_ASKING_PRICE" : "RENTAL_ASKING_PRICE";

  const pricePerSqftInr =
    purpose === "SALE" && area && area.areaSqft > 0
      ? Math.round(rawPrice / area.areaSqft)
      : null;
  const monthlyRentPerSqftInr =
    purpose !== "SALE" && area && area.areaSqft > 0
      ? Number((rawPrice / area.areaSqft).toFixed(2))
      : null;

  const outlierEval = evaluateListingOutliers({
    id: property.id,
    listingPurpose: purpose,
    propertyCategory,
    propertyType,
    askingPriceInr: rawPrice,
    normalizedAreaSqft: area?.areaSqft ?? null,
    areaBasis: area?.areaBasis ?? null,
    cityName: cityName === "Unknown" ? null : cityName,
    localityName: localityName === "Unknown" ? null : localityName,
    pricePerSqftInr,
  });

  const dayKey = toUtcDayKey(obsDate);
  const dedupKey = [
    property.id,
    dayKey,
    eventType,
    Math.round(rawPrice),
    property.status,
    area?.areaBasis ?? "NO_AREA",
    Math.round(area?.areaSqft ?? 0),
  ].join("|");

  const existing = await PropertyPriceSnapshotModel.findOne({ dedupKey })
    .select({ snapshotId: 1 })
    .lean();
  if (existing) {
    return {
      captured: false,
      duplicateSkipped: true,
      snapshotId: existing.snapshotId,
      outlierFlags: outlierEval.flags,
    };
  }

  const snapshotId = `pps_${randomUUID()}`;
  const doc = await PropertyPriceSnapshotModel.create({
    snapshotId,
    dedupKey,
    propertyId: property.id,
    propertySlug: property.slug ?? null,
    organizationId: property.organizationId ?? null,
    observationTimestamp: obsDate,
    observationMonth: toUtcMonthKey(obsDate),
    eventType,
    dataCategory,
    askingPriceInr: Math.round(rawPrice),
    priceUnit: purpose === "SALE" ? "TOTAL_SALE_INR" : "MONTHLY_RENT_INR",
    normalizedSalePriceInr: purpose === "SALE" ? Math.round(rawPrice) : null,
    normalizedMonthlyRentInr: purpose !== "SALE" ? Math.round(rawPrice) : null,
    listingPurpose: purpose,
    propertyCategory,
    propertyType,
    areaBasis: area?.areaBasis ?? null,
    rawAreaValue: area?.areaSqft ?? null,
    rawAreaUnit: area ? "SQFT" : null,
    normalizedAreaSqft: area?.areaSqft ?? null,
    pricePerSqftInr,
    monthlyRentPerSqftInr,
    bedrooms: property.bedrooms ?? null,
    cityName,
    citySlug,
    localityName,
    localitySlug,
    canonicalCityId: property.location?.cityRefId ?? null,
    canonicalLocalityId: property.location?.localityRefId ?? null,
    latitude: property.location?.latitude ?? null,
    longitude: property.location?.longitude ?? null,
    publicationStatus: property.status,
    snapshotVersion: 1,
    isFlaggedOutlier: outlierEval.isFlaggedOutlier,
    outlierFlags: outlierEval.flags,
    provenance: {
      sourceType: "FIRST_PARTY_LISTING",
      sourceName: "property25 Property Engine",
      sourceReference: input.sourceReference ?? `property:${property.id}`,
      originalRecordRef: property.id,
      observationDate: obsDate,
      acquiredAt: new Date(),
      verificationStatus: outlierEval.isFlaggedOutlier
        ? "FLAGGED_REVIEW"
        : "OBSERVED_LISTING",
      dataQualityFlags: outlierEval.flags,
      licenseUsageRights: "First-party owned marketplace listing observation.",
      attributionText: "property25 Published Listing Observation",
    },
  });

  return {
    captured: true,
    duplicateSkipped: false,
    snapshotId: doc.snapshotId,
    outlierFlags: outlierEval.flags,
  };
}

/**
 * Phase 08 — Non-Destructive Historical Backfill Readiness Inspection.
 * Strictly refuses to interpolate current asking prices backward into synthetic past months!
 */
export async function runHistoricalBackfillCheck(options?: {
  dryRun?: boolean;
  triggeredBy?: string;
}) {
  const dryRun = options?.dryRun ?? true;
  const startedAt = new Date();
  const activeCount = isDatabaseConfigured()
    ? await prisma.property.count({ where: { deletedAt: null } })
    : 0;
  const existingSnapshotsCount = isMongoConfigured()
    ? (await connectToMongoDB(), await PropertyPriceSnapshotModel.countDocuments({}))
    : 0;

  return {
    mode: dryRun ? "DRY_RUN" : "APPLY",
    status: "NO_AUTHENTIC_HISTORICAL_PRICE_LEDGER",
    inspectedPropertiesCount: activeCount,
    existingSnapshotsCount,
    syntheticBackfillProhibited: true,
    durationMs: Date.now() - startedAt.getTime(),
    explanation:
      "Existing Property documents store only current advertised asking price and updatedAt timestamps (no immutable historical price audit ledger). Backward interpolation of current prices into prior months is strictly prohibited; genuine append-only snapshots begin forward from actual system observation timestamps.",
  };
}

/**
 * Phase 22 & 23 — Idempotent Batched Property Snapshot Sweep + Periodic Locality Market Aggregation.
 */
export async function runScheduledMarketSnapshotPipeline(input: {
  dryRun: boolean;
  batchSize?: number;
  runLocalityAggregation?: boolean;
  periodKey?: string;
  triggeredBy: string;
}) {
  if (!isDatabaseConfigured() || !isMongoConfigured()) {
    throw new MarketIntelligenceValidationError("Database is not configured.");
  }
  await connectToMongoDB();

  const startedAt = new Date();
  const batchSize = Math.min(200, Math.max(1, input.batchSize ?? 50));
  const periodKey = input.periodKey ?? toUtcMonthKey(startedAt);
  const runId = `mijob_${randomUUID()}`;

  const rawProperties = await prisma.property.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    include: { location: true },
    orderBy: { id: "asc" },
    take: batchSize,
  });

  let insertedCount = 0;
  let skippedDuplicateCount = 0;
  let flaggedQualityCount = 0;
  const previewRows: Array<{
    propertyId: string;
    city: string;
    locality: string;
    purpose: NormalizedListingPurpose;
    priceInr: number;
    areaBasis: NormalizedAreaBasis | null;
    outlierFlags: string[];
  }> = [];

  for (const prop of rawProperties) {
    const src: SnapshotPropertySourceInput = {
      id: prop.id,
      slug: prop.slug,
      organizationId: prop.organizationId,
      status: prop.status,
      transactionType: prop.transactionType,
      listingPurposeCode: prop.listingPurposeCode,
      category: prop.category,
      propertyType: prop.propertyType,
      price: Number(prop.price),
      carpetAreaSqft: prop.carpetAreaSqft,
      builtUpAreaSqft: prop.builtUpAreaSqft,
      superBuiltUpAreaSqft: prop.superBuiltUpAreaSqft,
      plotAreaSqft: prop.plotAreaSqft,
      bedrooms: prop.bedrooms,
      location: prop.location
        ? {
            city: prop.location.city,
            locality: prop.location.locality,
            cityRefId: prop.location.cityRefId,
            localityRefId: prop.location.localityRefId,
            latitude: prop.location.latitude,
            longitude: prop.location.longitude,
          }
        : null,
    };

    if (input.dryRun) {
      const purpose = resolveNormalizedPurpose(src);
      const area = extractPreferredPropertyArea(src);
      const outlier = evaluateListingOutliers({
        id: src.id,
        listingPurpose: purpose,
        propertyCategory: src.category,
        propertyType: src.propertyType,
        askingPriceInr: src.price,
        normalizedAreaSqft: area?.areaSqft ?? null,
        areaBasis: area?.areaBasis ?? null,
        cityName: src.location?.city ?? null,
        localityName: src.location?.locality ?? null,
      });
      if (outlier.isFlaggedOutlier) flaggedQualityCount += 1;
      previewRows.push({
        propertyId: src.id,
        city: src.location?.city ?? "Unknown",
        locality: src.location?.locality ?? "Unknown",
        purpose,
        priceInr: Number(src.price ?? 0),
        areaBasis: area?.areaBasis ?? null,
        outlierFlags: outlier.flags,
      });
    } else {
      const res = await capturePropertyPriceSnapshot({
        property: src,
        eventType: "SCHEDULED_OBSERVATION",
        observationTimestamp: startedAt,
        sourceReference: `job:${runId}`,
      });
      if (res.captured) insertedCount += 1;
      if (res.duplicateSkipped) skippedDuplicateCount += 1;
      if (res.outlierFlags.length > 0) flaggedQualityCount += 1;
    }
  }

  let localityAggregationResult: {
    periodKey: string;
    groupsEvaluated: number;
    snapshotsUpserted: number;
  } | null = null;

  if (input.runLocalityAggregation !== false) {
    localityAggregationResult = await runLocalityMarketAggregation({
      periodKey,
      dryRun: input.dryRun,
    });
  }

  const durationMs = Date.now() - startedAt.getTime();
  const lastCursor =
    rawProperties.length > 0 ? rawProperties[rawProperties.length - 1]!.id : null;

  if (!input.dryRun) {
    await MarketIntelligenceJobRunModel.create({
      runId,
      jobType: "PROPERTY_SNAPSHOT_SWEEP",
      mode: "APPLY",
      status: "COMPLETED",
      checkpointCursor: lastCursor,
      processedCount: rawProperties.length,
      insertedCount,
      skippedDuplicateCount,
      flaggedQualityCount,
      durationMs,
      triggeredBy: input.triggeredBy,
      summary: {
        periodKey,
        localityAggregation: localityAggregationResult,
      },
      errorSummary: null,
      startedAt,
      completedAt: new Date(),
    });
  }

  return {
    runId,
    mode: input.dryRun ? "DRY_RUN" : "APPLY",
    periodKey,
    processedCount: rawProperties.length,
    insertedCount,
    skippedDuplicateCount,
    flaggedQualityCount,
    checkpointCursor: lastCursor,
    durationMs,
    localityAggregation: localityAggregationResult,
    ...(input.dryRun ? { previewSample: previewRows.slice(0, 20) } : {}),
  };
}

/**
 * Phase 22 — Periodic Locality Market Snapshot Aggregation.
 * Strictly aggregates genuine stored `property_price_snapshots` for `periodKey` (YYYY-MM).
 * Empty periods remain empty; outliers are tracked in `excludedOutlierCount` and excluded from medians.
 */
export async function runLocalityMarketAggregation(input: {
  periodKey: string;
  dryRun: boolean;
}) {
  await connectToMongoDB();
  const { periodStart, periodEnd } = buildMonthBoundsUtc(input.periodKey);

  const snapshots = await PropertyPriceSnapshotModel.find({
    observationMonth: input.periodKey,
    publicationStatus: "ACTIVE",
    areaBasis: { $in: ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"] },
  }).lean();

  const grouped = new Map<
    string,
    {
      citySlug: string;
      cityName: string;
      localitySlug: string;
      localityName: string;
      canonicalLocalityId: string | null;
      propertyCategory: string;
      listingPurpose: NormalizedListingPurpose;
      areaBasis: NormalizedAreaBasis;
      dataCategory: PricingDataCategory;
      rows: typeof snapshots;
    }
  >();

  for (const row of snapshots) {
    if (!row.areaBasis) continue;
    const key = [
      row.citySlug,
      row.localitySlug,
      row.propertyCategory,
      row.listingPurpose,
      row.areaBasis,
      row.dataCategory,
    ].join("|");
    const bucket = grouped.get(key) ?? {
      citySlug: row.citySlug,
      cityName: row.cityName,
      localitySlug: row.localitySlug,
      localityName: row.localityName,
      canonicalLocalityId: row.canonicalLocalityId ?? null,
      propertyCategory: row.propertyCategory,
      listingPurpose: row.listingPurpose,
      areaBasis: row.areaBasis,
      dataCategory: row.dataCategory,
      rows: [],
    };
    bucket.rows.push(row);
    grouped.set(key, bucket);
  }

  let snapshotsUpserted = 0;

  for (const bucket of grouped.values()) {
    const cleanRows = bucket.rows.filter((r) => !r.isFlaggedOutlier);
    const excludedOutlierCount = bucket.rows.length - cleanRows.length;
    const uniqueProps = new Set(cleanRows.map((r) => r.propertyId));

    const ppsfList = cleanRows
      .map((r) => r.pricePerSqftInr)
      .filter((v): v is number => typeof v === "number" && v > 0)
      .sort((a, b) => a - b);

    const salePrices = cleanRows
      .map((r) => r.normalizedSalePriceInr)
      .filter((v): v is number => typeof v === "number" && v > 0)
      .sort((a, b) => a - b);

    const rentPrices = cleanRows
      .map((r) => r.normalizedMonthlyRentInr)
      .filter((v): v is number => typeof v === "number" && v > 0)
      .sort((a, b) => a - b);

    const sourceMap = new Map<PricingSourceType, number>();
    for (const r of cleanRows) {
      const st = r.provenance?.sourceType ?? "FIRST_PARTY_LISTING";
      sourceMap.set(st, (sourceMap.get(st) ?? 0) + 1);
    }

    const obsCount = cleanRows.length;
    const qualityStatus =
      obsCount >= DATA_SUFFICIENCY_POLICY.minIndependentComparables
        ? "SUFFICIENT_SAMPLE"
        : obsCount >= 3
          ? "LIMITED_SAMPLE"
          : "INSUFFICIENT_VERIFIED_DATA";

    if (!input.dryRun && obsCount > 0) {
      const filter = {
        citySlug: bucket.citySlug,
        localitySlug: bucket.localitySlug,
        propertyCategory: bucket.propertyCategory,
        listingPurpose: bucket.listingPurpose,
        areaBasis: bucket.areaBasis,
        dataCategory: bucket.dataCategory,
        periodKey: input.periodKey,
      };

      await LocalityMarketSnapshotModel.findOneAndUpdate(
        filter,
        {
          $setOnInsert: { snapshotId: `lms_${randomUUID()}` },
          $set: {
            cityName: bucket.cityName,
            localityName: bucket.localityName,
            canonicalLocalityId: bucket.canonicalLocalityId,
            periodStart,
            periodEnd,
            observationCount: obsCount,
            uniquePropertyCount: uniqueProps.size,
            excludedOutlierCount,
            medianPricePerSqftInr:
              ppsfList.length > 0 ? Math.round(computeMedian(ppsfList)) : null,
            p25PricePerSqftInr:
              ppsfList.length > 0 ? Math.round(computePercentile(ppsfList, 0.25)) : null,
            p75PricePerSqftInr:
              ppsfList.length > 0 ? Math.round(computePercentile(ppsfList, 0.75)) : null,
            minPricePerSqftInr: ppsfList.length > 0 ? ppsfList[0]! : null,
            maxPricePerSqftInr: ppsfList.length > 0 ? ppsfList[ppsfList.length - 1]! : null,
            medianAskingPriceInr:
              salePrices.length > 0 ? Math.round(computeMedian(salePrices)) : null,
            medianMonthlyRentInr:
              rentPrices.length > 0 ? Math.round(computeMedian(rentPrices)) : null,
            dataQualityStatus: qualityStatus,
            sourceComposition: Array.from(sourceMap.entries()).map(
              ([sourceType, count]) => ({ sourceType, count })
            ),
            generatedAt: new Date(),
            aggregationVersion: AGGREGATION_VERSION,
          },
        },
        { upsert: true, new: true }
      );
      snapshotsUpserted += 1;
    }
  }

  return {
    periodKey: input.periodKey,
    groupsEvaluated: grouped.size,
    snapshotsUpserted,
  };
}

/**
 * Phase 21, 24 & 25 — Truthful Historical Locality Market Trend Series.
 * - Never fabricates missing periods; returns `missingPeriods[]` explicitly.
 * - Strictly separates Asking Price changes from Verified Transaction appreciation.
 * - Refuses to compute period-over-period % change unless >= 2 periods meet sample threshold.
 */
export async function getLocalityMarketTrendSeries(query: LocalityTrendsQueryInput) {
  await connectToMongoDB();

  const now = new Date();
  const toMonth = query.toMonth ?? toUtcMonthKey(now);
  const fromMonth =
    query.fromMonth ??
    (() => {
      const [y, m] = toMonth.split("-").map(Number);
      const total = y! * 12 + (m! - 1) - (query.maxMonths - 1);
      const sy = Math.floor(total / 12);
      const sm = (total % 12) + 1;
      return `${sy}-${String(sm).padStart(2, "0")}`;
    })();

  const requestedMonths = enumerateUtcMonths(fromMonth, toMonth, query.maxMonths);

  const docs = await LocalityMarketSnapshotModel.find({
    citySlug: query.citySlug,
    localitySlug: query.localitySlug,
    propertyCategory: query.propertyCategory.toUpperCase(),
    listingPurpose: query.listingPurpose,
    areaBasis: query.areaBasis,
    dataCategory: query.dataCategory,
    periodKey: { $in: requestedMonths },
  })
    .sort({ periodKey: 1 })
    .lean();

  const docByMonth = new Map(docs.map((d) => [d.periodKey, d]));

  const series = requestedMonths.map((month) => {
    const snap = docByMonth.get(month);
    if (!snap) {
      return {
        periodKey: month,
        available: false,
        observationCount: 0,
        uniquePropertyCount: 0,
        medianPricePerSqftInr: null,
        p25PricePerSqftInr: null,
        p75PricePerSqftInr: null,
        medianAskingPriceInr: null,
        medianMonthlyRentInr: null,
        dataQualityStatus: "INSUFFICIENT_VERIFIED_DATA" as const,
      };
    }
    return {
      periodKey: month,
      available: true,
      observationCount: snap.observationCount,
      uniquePropertyCount: snap.uniquePropertyCount,
      medianPricePerSqftInr: snap.medianPricePerSqftInr,
      p25PricePerSqftInr: snap.p25PricePerSqftInr,
      p75PricePerSqftInr: snap.p75PricePerSqftInr,
      medianAskingPriceInr: snap.medianAskingPriceInr,
      medianMonthlyRentInr: snap.medianMonthlyRentInr,
      dataQualityStatus: snap.dataQualityStatus,
    };
  });

  const populatedPoints = series.filter((s) => s.available);
  const missingPeriods = series.filter((s) => !s.available).map((s) => s.periodKey);

  // Phase 25 — Only compute asking-price change if >= 2 periods each have >= 3 valid observations
  const qualifiedForChange = populatedPoints.filter(
    (p) =>
      p.observationCount >= MIN_PERIOD_OBSERVATIONS_FOR_TREND_CHANGE &&
      p.medianPricePerSqftInr !== null &&
      p.medianPricePerSqftInr > 0
  );

  let periodChangeMetric: {
    available: boolean;
    metricType:
      | "OBSERVED_MEDIAN_ASKING_PRICE_CHANGE"
      | "VERIFIED_TRANSACTION_MEDIAN_CHANGE";
    fromPeriod: string | null;
    toPeriod: string | null;
    changePct: number | null;
    disclosure: string;
  };

  if (qualifiedForChange.length >= 2) {
    const first = qualifiedForChange[0]!;
    const last = qualifiedForChange[qualifiedForChange.length - 1]!;
    const pct = Number(
      (
        ((last.medianPricePerSqftInr! - first.medianPricePerSqftInr!) /
          first.medianPricePerSqftInr!) *
        100
      ).toFixed(2)
    );
    const isTx = query.dataCategory === "VERIFIED_TRANSACTION_PRICE";
    periodChangeMetric = {
      available: true,
      metricType: isTx
        ? "VERIFIED_TRANSACTION_MEDIAN_CHANGE"
        : "OBSERVED_MEDIAN_ASKING_PRICE_CHANGE",
      fromPeriod: first.periodKey,
      toPeriod: last.periodKey,
      changePct: pct,
      disclosure: isTx
        ? "Median change across recorded transactions. Mix of unit sizes/quality may vary across periods; not a hedonic quality-adjusted index."
        : "Change in observed median advertised asking price per sq.ft. Asking-price shifts are NOT verified capital appreciation or registered sale returns.",
    };
  } else {
    periodChangeMetric = {
      available: false,
      metricType:
        query.dataCategory === "VERIFIED_TRANSACTION_PRICE"
          ? "VERIFIED_TRANSACTION_MEDIAN_CHANGE"
          : "OBSERVED_MEDIAN_ASKING_PRICE_CHANGE",
      fromPeriod: null,
      toPeriod: null,
      changePct: null,
      disclosure: `Insufficient multi-period coverage: at least 2 distinct periods with >= ${MIN_PERIOD_OBSERVATIONS_FOR_TREND_CHANGE} eligible observations each are required before computing period change.`,
    };
  }

  return {
    query: {
      citySlug: query.citySlug,
      localitySlug: query.localitySlug,
      propertyCategory: query.propertyCategory.toUpperCase(),
      listingPurpose: query.listingPurpose,
      areaBasis: query.areaBasis,
      dataCategory: query.dataCategory,
      fromMonth,
      toMonth,
    },
    hasSufficientMultiPeriodTrend: populatedPoints.length >= 2,
    populatedPeriodsCount: populatedPoints.length,
    missingPeriodsCount: missingPeriods.length,
    missingPeriods,
    series,
    periodChangeMetric,
    methodologyNote:
      "Displays strictly observed periodic snapshots without interpolation across empty periods. Asking prices are separated from verified transaction records.",
  };
}

/**
 * Loads eligible public comparable candidates from live ACTIVE properties and
 * verified `property_price_snapshots` (strictly excluding unpublished or restricted listings).
 */
async function loadPublicComparableCandidates(citySlug: string): Promise<ComparableCandidate[]> {
  const candidates: ComparableCandidate[] = [];
  const seenPropertyIds = new Set<string>();

  if (isDatabaseConfigured()) {
    const activeProps = await prisma.property.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
      },
      include: { location: true },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      take: 250,
    });

    for (const p of activeProps) {
      const pCitySlug = slugifyMarketKey(p.location?.city ?? "");
      if (pCitySlug !== citySlug.toLowerCase()) continue;
      const area = extractPreferredPropertyArea(p);
      const price = Number(p.price ?? 0);
      if (!area || !Number.isFinite(price) || price <= 0) continue;
      const purpose = resolveNormalizedPurpose(p);

      seenPropertyIds.add(p.id);
      candidates.push({
        id: p.id,
        propertySlug: p.slug,
        publicationStatus: p.status,
        listingPurpose: purpose,
        propertyCategory: p.category,
        propertyType: p.propertyType,
        dataCategory:
          purpose === "SALE" ? "LISTING_ASKING_PRICE" : "RENTAL_ASKING_PRICE",
        sourceType: "FIRST_PARTY_LISTING",
        askingPriceInr: price,
        normalizedAreaSqft: area.areaSqft,
        areaBasis: area.areaBasis,
        bedrooms: p.bedrooms ?? null,
        citySlug: pCitySlug,
        cityName: p.location?.city ?? "",
        localitySlug: slugifyMarketKey(p.location?.locality ?? ""),
        localityName: p.location?.locality ?? "",
        latitude: p.location?.latitude ?? null,
        longitude: p.location?.longitude ?? null,
        observationTimestamp: p.publishedAt ?? p.updatedAt ?? p.createdAt,
        sellerOrOrgFingerprint: p.organizationId ?? p.ownerId ?? p.id,
      });
    }
  }

  if (isMongoConfigured()) {
    await connectToMongoDB();
    const cutoff = new Date(
      Date.now() - DATA_SUFFICIENCY_POLICY.maxRecencyDays * 24 * 60 * 60 * 1000
    );
    const snapshots = await PropertyPriceSnapshotModel.find({
      citySlug: citySlug.toLowerCase(),
      publicationStatus: "ACTIVE",
      isFlaggedOutlier: false,
      observationTimestamp: { $gte: cutoff },
      areaBasis: { $in: ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"] },
    })
      .sort({ observationTimestamp: -1 })
      .limit(250)
      .lean();

    for (const s of snapshots) {
      if (seenPropertyIds.has(s.propertyId)) continue;
      if (!s.areaBasis || !s.normalizedAreaSqft || s.normalizedAreaSqft <= 0) continue;
      seenPropertyIds.add(s.propertyId);
      candidates.push({
        id: s.propertyId,
        propertySlug: s.propertySlug ?? null,
        publicationStatus: s.publicationStatus,
        listingPurpose: s.listingPurpose,
        propertyCategory: s.propertyCategory,
        propertyType: s.propertyType,
        dataCategory: s.dataCategory,
        sourceType: s.provenance?.sourceType ?? "FIRST_PARTY_LISTING",
        askingPriceInr: s.askingPriceInr,
        normalizedAreaSqft: s.normalizedAreaSqft,
        areaBasis: s.areaBasis,
        bedrooms: s.bedrooms ?? null,
        citySlug: s.citySlug,
        cityName: s.cityName,
        localitySlug: s.localitySlug,
        localityName: s.localityName,
        latitude: s.latitude ?? null,
        longitude: s.longitude ?? null,
        observationTimestamp: new Date(s.observationTimestamp),
        sellerOrOrgFingerprint: s.organizationId ?? s.propertyId,
      });
    }
  }

  return candidates;
}

/**
 * Phase 19 — Server-side Valuation API orchestrator.
 */
export async function estimatePropertyValueFromDatabase(
  request: ValuationEstimateRequestInput
): Promise<PropertyValuationResult> {
  const candidates = await loadPublicComparableCandidates(request.citySlug);
  return estimatePropertyValueBaseline({ request, candidates });
}

/**
 * Phase 10, 11 & 49 — Public Property Asking-Price Insights (strictly ACTIVE listings only!).
 */
export async function getPublicPropertyPriceInsights(propertyIdOrSlug: string) {
  if (!isDatabaseConfigured()) {
    throw new MarketIntelligenceValidationError("Database is not configured.");
  }

  const prop = await prisma.property.findFirst({
    where: {
      deletedAt: null,
      status: "ACTIVE", // Strictly exclude DRAFT / PENDING_MODERATION / PRIVATE listings!
      OR: [{ id: propertyIdOrSlug }, { slug: propertyIdOrSlug }],
    },
    include: { location: true },
  });

  if (!prop) {
    throw new MarketIntelligenceNotFoundError(
      "Active published property was not found for market price insights."
    );
  }

  const purpose = resolveNormalizedPurpose(prop);
  const price = Number(prop.price ?? 0);
  const cityName = prop.location?.city ?? "Unknown";
  const localityName = prop.location?.locality ?? "Unknown";
  const citySlug = slugifyMarketKey(cityName);
  const localitySlug = slugifyMarketKey(localityName);

  const areaMeasurements: Array<{
    areaBasis: NormalizedAreaBasis;
    areaSqft: number;
    observedPricePerSqftInr: number | null;
    observedMonthlyRentPerSqftInr: number | null;
  }> = [];

  const basisCandidates: Array<{ basis: NormalizedAreaBasis; val: number | null }> = [
    { basis: "CARPET", val: prop.carpetAreaSqft },
    { basis: "BUILT_UP", val: prop.builtUpAreaSqft },
    { basis: "SUPER_BUILT_UP", val: prop.superBuiltUpAreaSqft },
    { basis: "PLOT", val: prop.plotAreaSqft },
  ];

  for (const item of basisCandidates) {
    if (item.val && item.val > 0) {
      if (purpose === "SALE" && price > 0) {
        const calc = calculateObservedPricePerSqft({
          salePriceInr: price,
          areaValue: item.val,
          areaUnit: "SQFT",
          areaBasis: item.basis,
          listingPurpose: "SALE",
          dataCategory: "LISTING_ASKING_PRICE",
        });
        areaMeasurements.push({
          areaBasis: item.basis,
          areaSqft: calc.areaSqft,
          observedPricePerSqftInr: calc.pricePerSqftInr,
          observedMonthlyRentPerSqftInr: null,
        });
      } else if (price > 0) {
        areaMeasurements.push({
          areaBasis: item.basis,
          areaSqft: item.val,
          observedPricePerSqftInr: null,
          observedMonthlyRentPerSqftInr: Number((price / item.val).toFixed(2)),
        });
      }
    }
  }

  const preferredArea = extractPreferredPropertyArea(prop);
  let snapshotHistory: Array<{
    observationTimestamp: string;
    askingPriceInr: number;
    pricePerSqftInr: number | null;
    eventType: string;
    dataCategory: string;
  }> = [];

  if (isMongoConfigured()) {
    await connectToMongoDB();
    const snaps = await PropertyPriceSnapshotModel.find({ propertyId: prop.id })
      .sort({ observationTimestamp: -1 })
      .limit(24)
      .lean();
    snapshotHistory = snaps.map((s) => ({
      observationTimestamp: new Date(s.observationTimestamp).toISOString(),
      askingPriceInr: s.askingPriceInr,
      pricePerSqftInr: s.pricePerSqftInr,
      eventType: s.eventType,
      dataCategory: s.dataCategory,
    }));
  }

  let comparableSummary: {
    eligibleCount: number;
    status: "SUFFICIENT_COMPARABLES" | "INSUFFICIENT_VERIFIED_DATA";
    medianComparablePpsfInr: number | null;
    areaBasis: NormalizedAreaBasis | null;
  } = {
    eligibleCount: 0,
    status: "INSUFFICIENT_VERIFIED_DATA",
    medianComparablePpsfInr: null,
    areaBasis: preferredArea?.areaBasis ?? null,
  };

  if (preferredArea && citySlug && localitySlug) {
    const allCandidates = (await loadPublicComparableCandidates(citySlug)).filter(
      (c) => c.id !== prop.id
    );
    const compResult = selectComparableProperties({
      subject: {
        citySlug,
        localitySlug,
        propertyCategory: prop.category,
        propertyType: prop.propertyType,
        listingPurpose: purpose,
        normalizedAreaSqft: preferredArea.areaSqft,
        areaBasis: preferredArea.areaBasis,
        bedrooms: prop.bedrooms ?? null,
        latitude: prop.location?.latitude ?? null,
        longitude: prop.location?.longitude ?? null,
        valuationDate: new Date(),
        maxComparables: 10,
      },
      candidates: allCandidates,
    });
    const compRates = compResult.eligibleComparables.map(
      (c) => c.observedPricePerSqftInr
    );
    comparableSummary = {
      eligibleCount: compResult.eligibleComparables.length,
      status:
        compResult.eligibleComparables.length >=
        DATA_SUFFICIENCY_POLICY.minIndependentComparables
          ? "SUFFICIENT_COMPARABLES"
          : "INSUFFICIENT_VERIFIED_DATA",
      medianComparablePpsfInr:
        compResult.eligibleComparables.length >=
        DATA_SUFFICIENCY_POLICY.minIndependentComparables
          ? Math.round(computeMedian(compRates))
          : null,
      areaBasis: preferredArea.areaBasis,
    };
  }

  return {
    property: {
      id: prop.id,
      slug: prop.slug,
      title: prop.title,
      category: prop.category,
      propertyType: prop.propertyType,
      listingPurpose: purpose,
      askingPriceInr: price,
      city: cityName,
      locality: localityName,
      bedrooms: prop.bedrooms,
    },
    dataCategory:
      purpose === "SALE" ? "LISTING_ASKING_PRICE" : "RENTAL_ASKING_PRICE",
    sourceLabel: "property25 Active Published Asking Listing",
    areaMeasurements,
    missingAreaWarning:
      areaMeasurements.length === 0
        ? "Verified area measurement unavailable — price per sq.ft. is not calculated."
        : null,
    snapshotHistory,
    comparableSummary,
    disclosure:
      "Observed asking-price density is derived solely from this published listing's advertised price and area basis. It does not represent a completed sale registration or formal appraisal.",
  };
}

/**
 * Phase 41 — Safe Authorized Market Data Import (DRY_RUN by default; idempotent writes).
 */
export async function runAuthorizedMarketDataImport(
  input: MarketDataImportRequestInput,
  triggeredBy: string
) {
  await connectToMongoDB();
  const startedAt = new Date();
  const runId = `miimp_${randomUUID()}`;

  let validCount = 0;
  let duplicateCount = 0;
  let insertedCount = 0;
  let flaggedQualityCount = 0;
  const validationErrors: Array<{ index: number; recordRef: string; reason: string }> = [];

  for (let i = 0; i < input.records.length; i++) {
    const row = input.records[i]!;
    try {
      const obsDate = new Date(row.observationTimestamp);
      if (Number.isNaN(obsDate.getTime())) {
        throw new Error("Invalid observationTimestamp.");
      }

      const normPrice = normalizePriceInr({
        amount: row.priceAmountInr,
        unit:
          row.priceUnit === "TOTAL_SALE_INR"
            ? "INR"
            : row.priceUnit === "ANNUAL_RENT_INR"
              ? "ANNUAL_RENT_INR"
              : "MONTHLY_RENT_INR",
        listingPurpose: row.listingPurpose,
        dataCategoryOverride: row.dataCategory,
      });

      const normArea = normalizeAreaToSqft({
        areaValue: row.areaValue,
        areaUnit: row.areaUnit,
        areaBasis: row.areaBasis,
      });

      const ppsf =
        row.listingPurpose === "SALE" && normPrice.normalizedSalePriceInr
          ? Math.round(normPrice.normalizedSalePriceInr / normArea.normalizedAreaSqft)
          : null;
      const rentPerSqft =
        row.listingPurpose !== "SALE" && normPrice.normalizedMonthlyRentInr
          ? Number(
              (normPrice.normalizedMonthlyRentInr / normArea.normalizedAreaSqft).toFixed(2)
            )
          : null;

      const outlier = evaluateListingOutliers({
        id: row.propertyId,
        listingPurpose: row.listingPurpose,
        propertyCategory: row.propertyCategory,
        propertyType: row.propertyType,
        askingPriceInr:
          normPrice.normalizedSalePriceInr ?? normPrice.normalizedMonthlyRentInr ?? 0,
        normalizedAreaSqft: normArea.normalizedAreaSqft,
        areaBasis: normArea.areaBasis,
        cityName: row.cityName,
        localityName: row.localityName,
        pricePerSqftInr: ppsf,
      });

      const dedupKey = [
        "IMPORT",
        input.sourceType,
        row.originalRecordRef,
        toUtcDayKey(obsDate),
        row.dataCategory,
        Math.round(
          normPrice.normalizedSalePriceInr ?? normPrice.normalizedMonthlyRentInr ?? 0
        ),
      ].join("|");

      const exists = await PropertyPriceSnapshotModel.findOne({ dedupKey })
        .select({ snapshotId: 1 })
        .lean();

      if (exists) {
        duplicateCount += 1;
        continue;
      }

      validCount += 1;
      if (outlier.isFlaggedOutlier) flaggedQualityCount += 1;

      if (input.mode === "APPLY") {
        await PropertyPriceSnapshotModel.create({
          snapshotId: `pps_${randomUUID()}`,
          dedupKey,
          propertyId: row.propertyId,
          propertySlug: null,
          organizationId: null,
          observationTimestamp: obsDate,
          observationMonth: toUtcMonthKey(obsDate),
          eventType: "AUTHORIZED_IMPORT",
          dataCategory: row.dataCategory,
          askingPriceInr:
            normPrice.normalizedSalePriceInr ?? normPrice.normalizedMonthlyRentInr ?? 0,
          priceUnit: normPrice.priceUnit,
          normalizedSalePriceInr: normPrice.normalizedSalePriceInr,
          normalizedMonthlyRentInr: normPrice.normalizedMonthlyRentInr,
          listingPurpose: row.listingPurpose,
          propertyCategory: row.propertyCategory.toUpperCase(),
          propertyType: row.propertyType.toUpperCase(),
          areaBasis: normArea.areaBasis,
          rawAreaValue: row.areaValue,
          rawAreaUnit: row.areaUnit,
          normalizedAreaSqft: normArea.normalizedAreaSqft,
          pricePerSqftInr: ppsf,
          monthlyRentPerSqftInr: rentPerSqft,
          bedrooms: row.bedrooms ?? null,
          cityName: row.cityName,
          citySlug: row.citySlug,
          localityName: row.localityName,
          localitySlug: row.localitySlug,
          canonicalCityId: null,
          canonicalLocalityId: null,
          latitude: row.latitude ?? null,
          longitude: row.longitude ?? null,
          publicationStatus: "ACTIVE",
          snapshotVersion: 1,
          isFlaggedOutlier: outlier.isFlaggedOutlier,
          outlierFlags: outlier.flags,
          provenance: {
            sourceType: input.sourceType,
            sourceName: input.sourceName,
            sourceReference: input.sourceReference,
            originalRecordRef: row.originalRecordRef,
            observationDate: obsDate,
            acquiredAt: new Date(),
            verificationStatus: outlier.isFlaggedOutlier
              ? "FLAGGED_REVIEW"
              : input.verificationStatus,
            dataQualityFlags: outlier.flags,
            licenseUsageRights: input.licenseUsageRights,
            attributionText: input.attributionText,
          },
        });
        insertedCount += 1;
      }
    } catch (err) {
      validationErrors.push({
        index: i,
        recordRef: row.originalRecordRef,
        reason: err instanceof Error ? err.message : "Validation failed",
      });
    }
  }

  const durationMs = Date.now() - startedAt.getTime();
  await MarketIntelligenceJobRunModel.create({
    runId,
    jobType: "AUTHORIZED_MARKET_IMPORT",
    mode: input.mode,
    status: "COMPLETED",
    checkpointCursor: null,
    processedCount: input.records.length,
    insertedCount,
    skippedDuplicateCount: duplicateCount,
    flaggedQualityCount,
    durationMs,
    triggeredBy,
    summary: {
      sourceType: input.sourceType,
      sourceName: input.sourceName,
      validCount,
      validationErrorCount: validationErrors.length,
    },
    errorSummary:
      validationErrors.length > 0
        ? `${validationErrors.length} rows failed validation.`
        : null,
    startedAt,
    completedAt: new Date(),
  });

  return {
    runId,
    mode: input.mode,
    processedCount: input.records.length,
    validCount,
    insertedCount,
    duplicateCount,
    flaggedQualityCount,
    validationErrors,
    durationMs,
  };
}

/**
 * Phase 32, 33, 34, 35, 40, 42, 43 — Complete 15-Section Super Admin Business Intelligence
 * & Data Quality Scorecard (strictly factual, PII-free, RBAC & Feature-Gate protected).
 */
export async function getSuperAdminBusinessIntelligenceReport() {
  if (!isDatabaseConfigured() || !isMongoConfigured()) {
    throw new MarketIntelligenceValidationError("Database is not configured.");
  }
  await connectToMongoDB();

  const [
    allProps,
    totalCities,
    totalLocalities,
    totalSnapshots,
    flaggedSnapshots,
    verifiedTxSnapshots,
    localitySnapshotCount,
    recentJobs,
    publishedProjectsCount,
    dailyAnalyticsAgg,
    enquiriesCount,
  ] = await Promise.all([
    prisma.property.findMany({
      where: { deletedAt: null },
      include: { location: true },
      take: 1000,
    }),
    prisma.city.count({ where: { isActive: true } }),
    prisma.locality.count({ where: { isActive: true } }),
    PropertyPriceSnapshotModel.countDocuments({}),
    PropertyPriceSnapshotModel.countDocuments({ isFlaggedOutlier: true }),
    PropertyPriceSnapshotModel.countDocuments({
      dataCategory: "VERIFIED_TRANSACTION_PRICE",
    }),
    LocalityMarketSnapshotModel.countDocuments({}),
    MarketIntelligenceJobRunModel.find({}).sort({ startedAt: -1 }).limit(15).lean(),
    ProjectModel.countDocuments({ status: "PUBLISHED" }),
    prisma.propertyAnalyticsDaily.count({}),
    prisma.enquiry.count({}),
  ]);

  let activeCount = 0;
  let saleCount = 0;
  let rentCount = 0;
  let missingPrice = 0;
  let missingArea = 0;
  let invalidAreaType = 0;
  let missingCoords = 0;
  let missingLocality = 0;
  let staleObservations = 0;
  let totalViews = 0;
  let totalUniqueViews = 0;

  const cityMap = new Map<string, { city: string; total: number; active: number; sale: number; rent: number }>();
  const localityMap = new Map<
    string,
    { city: string; locality: string; total: number; active: number; sale: number; rent: number }
  >();
  const categoryBreakdown = new Map<string, number>();
  const duplicateFpSet = new Set<string>();
  let duplicateCandidates = 0;

  const salePrices: number[] = [];
  const rentPrices: number[] = [];
  const fairnessRecords: Array<{
    citySlug: string;
    localitySlug: string;
    listingPurpose: NormalizedListingPurpose;
    askingPriceInr: number;
    propertyCategory: string;
    areaBasis: NormalizedAreaBasis | null;
  }> = [];

  const staleCutoffMs = Date.now() - DATA_SUFFICIENCY_POLICY.maxRecencyDays * 86_400_000;

  for (const p of allProps) {
    const isActive = p.status === "ACTIVE";
    if (isActive) activeCount += 1;

    const purpose = resolveNormalizedPurpose(p);
    const price = Number(p.price ?? 0);
    const area = extractPreferredPropertyArea(p);
    const city = p.location?.city?.trim() || null;
    const locality = p.location?.locality?.trim() || null;

    if (purpose === "SALE") {
      saleCount += 1;
      if (isActive && price > 0) salePrices.push(price);
    } else {
      rentCount += 1;
      if (isActive && price > 0) rentPrices.push(price);
    }

    if (!(price > 0)) missingPrice += 1;
    if (!area) {
      missingArea += 1;
      invalidAreaType += 1;
    }
    if (!p.location?.latitude || !p.location?.longitude) missingCoords += 1;
    if (!city || !locality) missingLocality += 1;

    const lastObs = (p.updatedAt ?? p.createdAt).getTime();
    if (lastObs < staleCutoffMs) staleObservations += 1;

    totalViews += Number(p.viewsTotal ?? 0);
    totalUniqueViews += Number(p.uniqueViewsTotal ?? 0);

    const catKey = p.category || "UNKNOWN";
    categoryBreakdown.set(catKey, (categoryBreakdown.get(catKey) ?? 0) + 1);

    const dupFp = `${city ?? "na"}|${locality ?? "na"}|${p.propertyType}|${Math.round(price)}|${Math.round(area?.areaSqft ?? 0)}`;
    if (duplicateFpSet.has(dupFp)) duplicateCandidates += 1;
    duplicateFpSet.add(dupFp);

    if (city) {
      const ce = cityMap.get(city) ?? { city, total: 0, active: 0, sale: 0, rent: 0 };
      ce.total += 1;
      if (isActive) ce.active += 1;
      if (purpose === "SALE") ce.sale += 1;
      else ce.rent += 1;
      cityMap.set(city, ce);
    }
    if (city && locality) {
      const lk = `${city} / ${locality}`;
      const le = localityMap.get(lk) ?? {
        city,
        locality,
        total: 0,
        active: 0,
        sale: 0,
        rent: 0,
      };
      le.total += 1;
      if (isActive) le.active += 1;
      if (purpose === "SALE") le.sale += 1;
      else le.rent += 1;
      localityMap.set(lk, le);
    }

    if (isActive && city && locality && price > 0) {
      fairnessRecords.push({
        citySlug: slugifyMarketKey(city),
        localitySlug: slugifyMarketKey(locality),
        listingPurpose: purpose,
        askingPriceInr: price,
        propertyCategory: catKey,
        areaBasis: area?.areaBasis ?? null,
      });
    }
  }

  salePrices.sort((a, b) => a - b);
  rentPrices.sort((a, b) => a - b);

  const fairness = evaluateFairnessDiagnostics(fairnessRecords);
  const backtesting = evaluateValuationBacktesting({
    historicalCandidates: [],
    heldOutTransactions: [],
  });
  const mlReadiness = getFutureMlReadinessContract();

  return {
    generatedAtIso: new Date().toISOString(),
    coverageDisclaimer:
      "All metrics describe property25's observed inventory and captured snapshots — not total Indian real estate market volume or verified registry transactions.",
    platformInventory: {
      totalProperties: allProps.length,
      activePublishedProperties: activeCount,
      nonActiveProperties: allProps.length - activeCount,
      saleListingsCount: saleCount,
      rentalListingsCount: rentCount,
      categoryBreakdown: Array.from(categoryBreakdown.entries()).map(
        ([category, count]) => ({ category, count })
      ),
    },
    cityCoverage: {
      canonicalCitiesInRegistry: totalCities,
      citiesWithListingsCount: cityMap.size,
      rows: Array.from(cityMap.values()).sort((a, b) => b.total - a.total),
    },
    localityCoverage: {
      canonicalLocalitiesInRegistry: totalLocalities,
      localitiesWithListingsCount: localityMap.size,
      rows: Array.from(localityMap.values()).sort((a, b) => b.total - a.total),
    },
    priceDistributions: {
      saleAskingPriceInr:
        salePrices.length > 0
          ? {
              sampleCount: salePrices.length,
              min: salePrices[0]!,
              median: Math.round(computeMedian(salePrices)),
              max: salePrices[salePrices.length - 1]!,
              dataCategory: "LISTING_ASKING_PRICE",
            }
          : null,
      monthlyRentalAskingInr:
        rentPrices.length > 0
          ? {
              sampleCount: rentPrices.length,
              min: rentPrices[0]!,
              median: Math.round(computeMedian(rentPrices)),
              max: rentPrices[rentPrices.length - 1]!,
              dataCategory: "RENTAL_ASKING_PRICE",
            }
          : null,
    },
    historicalSnapshots: {
      propertyPriceSnapshotsCount: totalSnapshots,
      flaggedOutlierSnapshotsCount: flaggedSnapshots,
      verifiedTransactionSnapshotsCount: verifiedTxSnapshots,
      localityMarketSnapshotsCount: localitySnapshotCount,
    },
    dataQualityScorecard: {
      propertiesMissingPrice: missingPrice,
      propertiesMissingArea: missingArea,
      invalidOrUnknownAreaBasis: invalidAreaType,
      duplicateListingCandidates: duplicateCandidates,
      propertiesMissingCoordinates: missingCoords,
      propertiesMissingLocality: missingLocality,
      stalePriceObservations: staleObservations,
      poorComparableCoverageLocalities:
        fairness.localitiesCoveredCount -
        fairness.localitiesMeetingValuationThresholdCount,
      verifiedTransactionsAvailable: verifiedTxSnapshots,
      completenessScorePct:
        allProps.length > 0
          ? Number(
              (
                ((allProps.length * 4 -
                  missingPrice -
                  missingArea -
                  missingCoords -
                  missingLocality) /
                  (allProps.length * 4)) *
                100
              ).toFixed(1)
            )
          : 0,
    },
    propertyEngagement: {
      totalListingViews: totalViews,
      totalUniqueViews: totalUniqueViews,
      dailyAnalyticsRecordsCount: dailyAnalyticsAgg,
      totalRecordedEnquiries: enquiriesCount,
      disclosure:
        "Aggregate platform counts only (no private user PII or individual lead contact details). Listing views do not equal verified buyer purchase intent.",
    },
    projectInventory: {
      publishedProjectsCount,
      disclosure:
        "Counts strictly published projects in ProjectModel. Units sold, absorption velocity, and developer market share are never fabricated.",
    },
    dataProcessingJobs: {
      recentRunsCount: recentJobs.length,
      recentRuns: recentJobs.map((j) => ({
        runId: j.runId,
        jobType: j.jobType,
        mode: j.mode,
        status: j.status,
        processedCount: j.processedCount,
        insertedCount: j.insertedCount,
        skippedDuplicateCount: j.skippedDuplicateCount,
        flaggedQualityCount: j.flaggedQualityCount,
        durationMs: j.durationMs,
        startedAtIso: new Date(j.startedAt).toISOString(),
      })),
    },
    statisticalReadiness: {
      valuationPolicyMinComparables: DATA_SUFFICIENCY_POLICY.minIndependentComparables,
      localitiesMeetingValuationThreshold:
        fairness.localitiesMeetingValuationThresholdCount,
      backtestingStatus: backtesting.status,
      backtestingBlockingReason: backtesting.blockingReason,
      futureMlReadiness: mlReadiness,
      fairnessDiagnostics: fairness,
    },
  };
}
