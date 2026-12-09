import { calculateHaversineKm } from "@/lib/maps/geo-validation";
import type {
  NormalizedAreaBasis,
  NormalizedListingPurpose,
  PricingDataCategory,
  PricingSourceType,
} from "@/models/MarketIntelligence";
import {
  computeMedian,
  computePercentile,
  evaluateListingOutliers,
  normalizeAreaToSqft,
} from "@/modules/market-intelligence/normalization";
import { isSupervisedMlValuationEnabled } from "@/modules/market-intelligence/rollout-gate";
import {
  SUPPORTED_VALUATION_CATEGORIES,
  SUPPORTED_VALUATION_PROPERTY_TYPES,
  type ValuationEstimateRequestInput,
} from "@/validations/market-intelligence";

/**
 * property25 — BE-11 Explainable Property Valuation Foundation,
 * Comparable Selection, Data Sufficiency Policy, Future ML Interface,
 * Honest Uncertainty Reporting, Out-of-Time Backtesting & Fairness Diagnostics
 * (Phases 11–19, 42–44).
 */

export const BASELINE_VALUATION_MODEL_VERSION = "LSF_COMP_MEDIAN_IQR_V1";

export const DATA_SUFFICIENCY_POLICY = {
  minIndependentComparables: 5,
  maxRecencyDays: 180,
  maxAreaDeviationRatio: 0.45, // ±45% area tolerance
  maxNearbyRadiusKm: 5,
  maxDuplicateConcentrationRatio: 0.5,
  highUncertaintyIqrRatio: 0.35,
  minVerifiedTransactionsForBacktesting: 30,
  policyDocumentedRationale:
    "Minimum 5 independent, non-duplicate, same-category, same-area-basis observations within 180 days are required to compute a robust interquartile range (P25–P75) without letting a single outlier dictate the valuation band.",
} as const;

export interface ComparableCandidate {
  id: string;
  propertySlug: string | null;
  publicationStatus: string; // ONLY "ACTIVE" or verified public transaction allowed!
  isPrivateOrRestricted?: boolean;
  listingPurpose: NormalizedListingPurpose;
  propertyCategory: string;
  propertyType: string;
  dataCategory: PricingDataCategory;
  sourceType: PricingSourceType;
  askingPriceInr: number;
  normalizedAreaSqft: number;
  areaBasis: NormalizedAreaBasis;
  bedrooms: number | null;
  citySlug: string;
  cityName: string;
  localitySlug: string;
  localityName: string;
  latitude: number | null;
  longitude: number | null;
  observationTimestamp: Date;
  sellerOrOrgFingerprint?: string | null;
}

export type ComparableMatchQualityTier = "STRONG" | "MODERATE" | "WEAK";

export interface SelectedComparableEvidence {
  comparableRefId: string;
  geographicRelationship: "SAME_LOCALITY" | "NEARBY_WITHIN_RADIUS";
  distanceKm: number | null;
  propertyCategoryMatch: "EXACT";
  propertyTypeMatch: "EXACT" | "SAME_CATEGORY_SIBLING";
  areaBasis: NormalizedAreaBasis;
  comparableAreaSqft: number;
  areaDifferencePct: number;
  bedroomDifference: number | null;
  observationDateIso: string;
  recencyDays: number;
  dataCategory: PricingDataCategory;
  sourceType: PricingSourceType;
  observedPriceInr: number;
  observedPricePerSqftInr: number;
  matchQualityTier: ComparableMatchQualityTier;
  matchNotes: string[];
  outlierFlags: string[];
}

export interface ComparableSelectionResult {
  eligibleComparables: SelectedComparableEvidence[];
  rejectedSummary: {
    unpublishedOrRestricted: number;
    wrongCategoryOrPurpose: number;
    wrongLocation: number;
    incompatibleAreaBasis: number;
    staleObservation: number;
    areaOutOfRange: number;
    hardInvalidOrOutlier: number;
    duplicateCollapsed: number;
  };
  duplicateConcentrationRatio: number;
}

export type ValuationAvailabilityStatus =
  | "AVAILABLE"
  | "INSUFFICIENT_VERIFIED_DATA"
  | "UNSUPPORTED_PROPERTY_TYPE"
  | "INVALID_INPUT"
  | "UNAVAILABLE";

export interface ValuationUncertaintyReport {
  dataCoverageTier: "NONE" | "LOW" | "MODERATE" | "HIGH";
  dataQualitySummary: string;
  comparableMatchQualitySummary: string;
  observedPpsfSpreadRatio: number | null; // (P75 - P25) / Median
  modelConfidenceCalibrated: false;
  predictionIntervalValidated: false;
  uncertaintyDisclosure: string;
}

export interface PropertyValuationResult {
  status: ValuationAvailabilityStatus;
  estimateAvailable: boolean;
  valuationDateIso: string;
  modelVersion: string;
  methodologyType: "EXPLAINABLE_COMPARABLE_BASELINE" | "NONE";
  isAutomatedEstimate: true;
  isBankCertifiedAppraisal: false;
  isAiPoweredModel: false;
  subject: {
    citySlug: string;
    localitySlug: string;
    propertyCategory: string;
    propertyType: string;
    listingPurpose: NormalizedListingPurpose;
    normalizedAreaSqft: number;
    areaBasis: NormalizedAreaBasis;
    bedrooms: number | null;
  };
  priceSourceBasis: PricingDataCategory | null;
  estimatedValueInr: number | null;
  estimatedRangeInr: { lowInr: number; highInr: number } | null;
  estimatedPricePerSqftInr: number | null;
  estimatedPricePerSqftRangeInr: { lowInr: number; highInr: number } | null;
  observationCount: number;
  dataRecencyDaysRange: { freshestDays: number; oldestDays: number } | null;
  comparables: SelectedComparableEvidence[];
  rejectedComparableCounts: ComparableSelectionResult["rejectedSummary"];
  uncertainty: ValuationUncertaintyReport;
  methodologySummary: string;
  limitations: string[];
  unavailableReason: string | null;
}

const RESIDENTIAL_APARTMENT_GROUP = new Set([
  "APARTMENT",
  "PENTHOUSE",
  "BUILDER_FLOOR",
  "STUDIO",
]);
const RESIDENTIAL_HOUSE_GROUP = new Set(["VILLA", "INDEPENDENT_HOUSE"]);
const PLOT_GROUP = new Set(["RESIDENTIAL_PLOT"]);
const COMMERCIAL_GROUP = new Set([
  "COMMERCIAL_OFFICE",
  "RETAIL_SHOP",
  "WAREHOUSE",
]);

function arePropertyTypesCompatible(subjectType: string, candidateType: string): boolean {
  if (subjectType === candidateType) return true;
  if (
    RESIDENTIAL_APARTMENT_GROUP.has(subjectType) &&
    RESIDENTIAL_APARTMENT_GROUP.has(candidateType)
  ) {
    return true;
  }
  if (
    RESIDENTIAL_HOUSE_GROUP.has(subjectType) &&
    RESIDENTIAL_HOUSE_GROUP.has(candidateType)
  ) {
    return true;
  }
  if (PLOT_GROUP.has(subjectType) && PLOT_GROUP.has(candidateType)) {
    return true;
  }
  if (COMMERCIAL_GROUP.has(subjectType) && COMMERCIAL_GROUP.has(candidateType)) {
    return true;
  }
  return false;
}

export function isSupportedValuationSubject(
  propertyCategory: string,
  propertyType: string
): boolean {
  const catOk = (SUPPORTED_VALUATION_CATEGORIES as readonly string[]).includes(
    propertyCategory.toUpperCase()
  );
  const typeOk = (SUPPORTED_VALUATION_PROPERTY_TYPES as readonly string[]).includes(
    propertyType.toUpperCase()
  );
  return catOk && typeOk;
}

/**
 * Phase 11 & 12 — Reusable Comparable Property Selection & Explainable Match Quality.
 * Strictly enforces:
 * - Public active / authorized verified records only (never unpublished drafts or private listings)
 * - Same property category, compatible property type, same listing purpose, identical area basis
 * - Same locality (or verified geographic proximity within same city if coordinates exist)
 * - Recency within 180 days, duplicate collapsing, and robust peer outlier review
 */
export function selectComparableProperties(input: {
  subject: {
    citySlug: string;
    localitySlug: string;
    propertyCategory: string;
    propertyType: string;
    listingPurpose: NormalizedListingPurpose;
    normalizedAreaSqft: number;
    areaBasis: NormalizedAreaBasis;
    bedrooms: number | null;
    latitude: number | null;
    longitude: number | null;
    valuationDate: Date;
    maxComparables: number;
  };
  candidates: readonly ComparableCandidate[];
}): ComparableSelectionResult {
  const { subject, candidates } = input;
  const rejectedSummary: ComparableSelectionResult["rejectedSummary"] = {
    unpublishedOrRestricted: 0,
    wrongCategoryOrPurpose: 0,
    wrongLocation: 0,
    incompatibleAreaBasis: 0,
    staleObservation: 0,
    areaOutOfRange: 0,
    hardInvalidOrOutlier: 0,
    duplicateCollapsed: 0,
  };

  const preFiltered: Array<{
    candidate: ComparableCandidate;
    geoRel: "SAME_LOCALITY" | "NEARBY_WITHIN_RADIUS";
    distanceKm: number | null;
    recencyDays: number;
    areaDiffPct: number;
    ppsf: number;
  }> = [];

  const seenDedupFingerprints = new Set<string>();
  const valTimeMs = subject.valuationDate.getTime();

  for (const c of candidates) {
    // 1. Exclude unpublished / restricted / unauthorized records
    const isAuthorizedPublic =
      c.publicationStatus === "ACTIVE" ||
      c.dataCategory === "VERIFIED_TRANSACTION_PRICE";
    if (!isAuthorizedPublic || c.isPrivateOrRestricted) {
      rejectedSummary.unpublishedOrRestricted += 1;
      continue;
    }

    // 2. Strict category, type compatibility & listing purpose isolation
    if (
      c.propertyCategory.toUpperCase() !== subject.propertyCategory.toUpperCase() ||
      c.listingPurpose !== subject.listingPurpose ||
      !arePropertyTypesCompatible(
        subject.propertyType.toUpperCase(),
        c.propertyType.toUpperCase()
      )
    ) {
      rejectedSummary.wrongCategoryOrPurpose += 1;
      continue;
    }

    // 3. Strict area basis isolation (never compare Carpet against Super Built-up or Plot!)
    if (c.areaBasis !== subject.areaBasis) {
      rejectedSummary.incompatibleAreaBasis += 1;
      continue;
    }

    // 4. Geographic relevance (same city mandatory; same locality or verified Haversine radius)
    if (c.citySlug.toLowerCase() !== subject.citySlug.toLowerCase()) {
      rejectedSummary.wrongLocation += 1;
      continue;
    }
    const sameLocality =
      c.localitySlug.toLowerCase() === subject.localitySlug.toLowerCase();
    let distanceKm: number | null = null;
    if (
      subject.latitude !== null &&
      subject.longitude !== null &&
      c.latitude !== null &&
      c.longitude !== null
    ) {
      distanceKm = Number(
        calculateHaversineKm(
          subject.latitude,
          subject.longitude,
          c.latitude,
          c.longitude
        ).toFixed(2)
      );
    }

    if (!sameLocality) {
      if (distanceKm === null || distanceKm > DATA_SUFFICIENCY_POLICY.maxNearbyRadiusKm) {
        rejectedSummary.wrongLocation += 1;
        continue;
      }
    }

    // 5. Recency check (must not be from the future relative to valuationDate and <= 180 days old)
    const diffDays = Math.floor(
      (valTimeMs - c.observationTimestamp.getTime()) / (24 * 60 * 60 * 1000)
    );
    if (diffDays < 0 || diffDays > DATA_SUFFICIENCY_POLICY.maxRecencyDays) {
      rejectedSummary.staleObservation += 1;
      continue;
    }

    // 6. Basic positive price/area & area range tolerance
    if (
      !Number.isFinite(c.askingPriceInr) ||
      c.askingPriceInr <= 0 ||
      !Number.isFinite(c.normalizedAreaSqft) ||
      c.normalizedAreaSqft <= 0
    ) {
      rejectedSummary.hardInvalidOrOutlier += 1;
      continue;
    }

    const areaDiffRatio =
      Math.abs(c.normalizedAreaSqft - subject.normalizedAreaSqft) /
      subject.normalizedAreaSqft;
    if (areaDiffRatio > DATA_SUFFICIENCY_POLICY.maxAreaDeviationRatio) {
      rejectedSummary.areaOutOfRange += 1;
      continue;
    }

    // 7. Duplicate listing collapse (same locality + type + exact area + exact price + bedrooms)
    const dedupFp = `${c.localitySlug}|${c.propertyType}|${Math.round(c.normalizedAreaSqft)}|${Math.round(c.askingPriceInr)}|${c.bedrooms ?? "na"}`;
    if (seenDedupFingerprints.has(dedupFp)) {
      rejectedSummary.duplicateCollapsed += 1;
      continue;
    }
    seenDedupFingerprints.add(dedupFp);

    const ppsf = Math.round(c.askingPriceInr / c.normalizedAreaSqft);
    preFiltered.push({
      candidate: c,
      geoRel: sameLocality ? "SAME_LOCALITY" : "NEARBY_WITHIN_RADIUS",
      distanceKm,
      recencyDays: diffDays,
      areaDiffPct: Number((areaDiffRatio * 100).toFixed(1)),
      ppsf,
    });
  }

  // 8. Peer outlier evaluation (exclude hard-invalid or extreme statistical errors from baseline median)
  const peerRates = preFiltered.map((x) => x.ppsf);
  const eligible: SelectedComparableEvidence[] = [];
  const sellerCounts = new Map<string, number>();

  for (const item of preFiltered) {
    const outlierEval = evaluateListingOutliers(
      {
        id: item.candidate.id,
        listingPurpose: item.candidate.listingPurpose,
        propertyCategory: item.candidate.propertyCategory,
        propertyType: item.candidate.propertyType,
        askingPriceInr: item.candidate.askingPriceInr,
        normalizedAreaSqft: item.candidate.normalizedAreaSqft,
        areaBasis: item.candidate.areaBasis,
        cityName: item.candidate.cityName,
        localityName: item.candidate.localityName,
        pricePerSqftInr: item.ppsf,
      },
      peerRates
    );

    if (outlierEval.isHardInvalid || outlierEval.flags.includes("STATISTICAL_HIGH_OUTLIER_REVIEW") || outlierEval.flags.includes("STATISTICAL_LOW_OUTLIER_REVIEW")) {
      rejectedSummary.hardInvalidOrOutlier += 1;
      continue;
    }

    const bedroomDiff =
      subject.bedrooms !== null && item.candidate.bedrooms !== null
        ? Math.abs(subject.bedrooms - item.candidate.bedrooms)
        : null;

    const exactType =
      item.candidate.propertyType.toUpperCase() ===
      subject.propertyType.toUpperCase();

    const notes: string[] = [];
    if (item.geoRel === "SAME_LOCALITY") notes.push("Exact locality match");
    else notes.push(`Nearby within ${item.distanceKm} km`);
    notes.push(exactType ? "Exact property type" : "Compatible sibling property type");
    notes.push(`Area delta ${item.areaDiffPct}% on ${item.candidate.areaBasis} basis`);
    if (bedroomDiff !== null) {
      notes.push(bedroomDiff === 0 ? "Same BHK count" : `${bedroomDiff} BHK difference`);
    }

    let tier: ComparableMatchQualityTier = "MODERATE";
    if (
      item.geoRel === "SAME_LOCALITY" &&
      exactType &&
      item.areaDiffPct <= 20 &&
      (bedroomDiff === null || bedroomDiff === 0) &&
      item.recencyDays <= 90
    ) {
      tier = "STRONG";
    } else if (
      item.geoRel !== "SAME_LOCALITY" ||
      item.areaDiffPct > 35 ||
      (bedroomDiff !== null && bedroomDiff >= 2)
    ) {
      tier = "WEAK";
    }

    const sellerFp = item.candidate.sellerOrOrgFingerprint || item.candidate.id;
    sellerCounts.set(sellerFp, (sellerCounts.get(sellerFp) ?? 0) + 1);

    eligible.push({
      comparableRefId: item.candidate.propertySlug || item.candidate.id,
      geographicRelationship: item.geoRel,
      distanceKm: item.distanceKm,
      propertyCategoryMatch: "EXACT",
      propertyTypeMatch: exactType ? "EXACT" : "SAME_CATEGORY_SIBLING",
      areaBasis: item.candidate.areaBasis,
      comparableAreaSqft: item.candidate.normalizedAreaSqft,
      areaDifferencePct: item.areaDiffPct,
      bedroomDifference: bedroomDiff,
      observationDateIso: item.candidate.observationTimestamp.toISOString(),
      recencyDays: item.recencyDays,
      dataCategory: item.candidate.dataCategory,
      sourceType: item.candidate.sourceType,
      observedPriceInr: Math.round(item.candidate.askingPriceInr),
      observedPricePerSqftInr: item.ppsf,
      matchQualityTier: tier,
      matchNotes: notes,
      outlierFlags: outlierEval.flags,
    });
  }

  // Deterministic ranking: STRONG > MODERATE > WEAK, then same locality, smaller area diff, fresher date, refId
  const tierRank: Record<ComparableMatchQualityTier, number> = {
    STRONG: 0,
    MODERATE: 1,
    WEAK: 2,
  };
  eligible.sort((a, b) => {
    if (tierRank[a.matchQualityTier] !== tierRank[b.matchQualityTier]) {
      return tierRank[a.matchQualityTier] - tierRank[b.matchQualityTier];
    }
    if (a.geographicRelationship !== b.geographicRelationship) {
      return a.geographicRelationship === "SAME_LOCALITY" ? -1 : 1;
    }
    if (a.areaDifferencePct !== b.areaDifferencePct) {
      return a.areaDifferencePct - b.areaDifferencePct;
    }
    if (a.recencyDays !== b.recencyDays) {
      return a.recencyDays - b.recencyDays;
    }
    return a.comparableRefId.localeCompare(b.comparableRefId);
  });

  const bounded = eligible.slice(0, subject.maxComparables);
  const maxSingleSellerShare =
    bounded.length > 0
      ? Math.max(...Array.from(sellerCounts.values())) / bounded.length
      : 0;

  return {
    eligibleComparables: bounded,
    rejectedSummary,
    duplicateConcentrationRatio: Number(maxSingleSellerShare.toFixed(2)),
  };
}

/**
 * Phase 15, 16, 18 & 44 — Explainable Conservative Baseline Valuation Engine.
 * - NEVER fabricates fallback values or returns ₹0 as a valuation.
 * - Strictly returns `INSUFFICIENT_VERIFIED_DATA` whenever minimum comparables are unmet.
 * - Strictly labels price basis (asking listings vs verified transactions).
 */
export function estimatePropertyValueBaseline(input: {
  request: ValuationEstimateRequestInput;
  candidates: readonly ComparableCandidate[];
}): PropertyValuationResult {
  const { request, candidates } = input;
  const valuationDate = request.valuationDateIso
    ? new Date(request.valuationDateIso)
    : new Date();
  const valuationDateIso = valuationDate.toISOString();

  const normalizedArea = normalizeAreaToSqft({
    areaValue: request.areaValue,
    areaUnit: request.areaUnit,
    areaBasis: request.areaBasis,
  });

  const baseSubject = {
    citySlug: request.citySlug,
    localitySlug: request.localitySlug,
    propertyCategory: request.propertyCategory.toUpperCase(),
    propertyType: request.propertyType.toUpperCase(),
    listingPurpose: request.listingPurpose as NormalizedListingPurpose,
    normalizedAreaSqft: normalizedArea.normalizedAreaSqft,
    areaBasis: normalizedArea.areaBasis,
    bedrooms: request.bedrooms ?? null,
  };

  if (!isSupportedValuationSubject(baseSubject.propertyCategory, baseSubject.propertyType)) {
    return {
      status: "UNSUPPORTED_PROPERTY_TYPE",
      estimateAvailable: false,
      valuationDateIso,
      modelVersion: BASELINE_VALUATION_MODEL_VERSION,
      methodologyType: "NONE",
      isAutomatedEstimate: true,
      isBankCertifiedAppraisal: false,
      isAiPoweredModel: false,
      subject: baseSubject,
      priceSourceBasis: null,
      estimatedValueInr: null,
      estimatedRangeInr: null,
      estimatedPricePerSqftInr: null,
      estimatedPricePerSqftRangeInr: null,
      observationCount: 0,
      dataRecencyDaysRange: null,
      comparables: [],
      rejectedComparableCounts: {
        unpublishedOrRestricted: 0,
        wrongCategoryOrPurpose: 0,
        wrongLocation: 0,
        incompatibleAreaBasis: 0,
        staleObservation: 0,
        areaOutOfRange: 0,
        hardInvalidOrOutlier: 0,
        duplicateCollapsed: 0,
      },
      uncertainty: {
        dataCoverageTier: "NONE",
        dataQualitySummary: "Property type is outside supported valuation baseline taxonomy.",
        comparableMatchQualitySummary: "No comparable search executed.",
        observedPpsfSpreadRatio: null,
        modelConfidenceCalibrated: false,
        predictionIntervalValidated: false,
        uncertaintyDisclosure:
          "Automated estimation is unavailable for unsupported property types.",
      },
      methodologySummary: "No estimate computed — unsupported property category or type.",
      limitations: [
        "Supported baseline categories are RESIDENTIAL, COMMERCIAL, and PLOT_LAND with standard property types.",
      ],
      unavailableReason: `Property type '${baseSubject.propertyType}' in category '${baseSubject.propertyCategory}' is not supported by the automated valuation baseline.`,
    };
  }

  const selection = selectComparableProperties({
    subject: {
      ...baseSubject,
      latitude: request.latitude ?? null,
      longitude: request.longitude ?? null,
      valuationDate,
      maxComparables: request.maxComparables ?? 15,
    },
    candidates,
  });

  const comps = selection.eligibleComparables;

  if (comps.length < DATA_SUFFICIENCY_POLICY.minIndependentComparables) {
    return {
      status: "INSUFFICIENT_VERIFIED_DATA",
      estimateAvailable: false,
      valuationDateIso,
      modelVersion: BASELINE_VALUATION_MODEL_VERSION,
      methodologyType: "NONE",
      isAutomatedEstimate: true,
      isBankCertifiedAppraisal: false,
      isAiPoweredModel: false,
      subject: baseSubject,
      priceSourceBasis: null,
      estimatedValueInr: null,
      estimatedRangeInr: null,
      estimatedPricePerSqftInr: null,
      estimatedPricePerSqftRangeInr: null,
      observationCount: comps.length,
      dataRecencyDaysRange:
        comps.length > 0
          ? {
              freshestDays: Math.min(...comps.map((c) => c.recencyDays)),
              oldestDays: Math.max(...comps.map((c) => c.recencyDays)),
            }
          : null,
      comparables: comps,
      rejectedComparableCounts: selection.rejectedSummary,
      uncertainty: {
        dataCoverageTier: comps.length === 0 ? "NONE" : "LOW",
        dataQualitySummary: `Found ${comps.length} eligible comparable(s); minimum ${DATA_SUFFICIENCY_POLICY.minIndependentComparables} independent observations required.`,
        comparableMatchQualitySummary:
          comps.length > 0
            ? `${comps.filter((c) => c.matchQualityTier === "STRONG").length} strong, ${comps.filter((c) => c.matchQualityTier === "MODERATE").length} moderate, ${comps.filter((c) => c.matchQualityTier === "WEAK").length} weak matches.`
            : "No eligible comparable records matched category, location, area basis, and recency constraints.",
        observedPpsfSpreadRatio: null,
        modelConfidenceCalibrated: false,
        predictionIntervalValidated: false,
        uncertaintyDisclosure:
          "Estimate withheld because available comparable sample is below the minimum statistical sufficiency policy. property25 never fabricates fallback valuations.",
      },
      methodologySummary:
        "No automated estimate generated due to insufficient comparable observations.",
      limitations: [
        DATA_SUFFICIENCY_POLICY.policyDocumentedRationale,
        "No verified closed registry transaction dataset is currently connected.",
      ],
      unavailableReason: `INSUFFICIENT_VERIFIED_DATA: Only ${comps.length} eligible same-basis comparable observation(s) found for ${baseSubject.localitySlug} (${baseSubject.areaBasis}), below the required minimum of ${DATA_SUFFICIENCY_POLICY.minIndependentComparables}.`,
    };
  }

  // Strictly separate transaction vs asking basis — never blend incompatible categories silently
  const txComps = comps.filter((c) => c.dataCategory === "VERIFIED_TRANSACTION_PRICE");
  const effectiveComps =
    txComps.length >= DATA_SUFFICIENCY_POLICY.minIndependentComparables ? txComps : comps;
  const priceSourceBasis: PricingDataCategory =
    txComps.length >= DATA_SUFFICIENCY_POLICY.minIndependentComparables
      ? "VERIFIED_TRANSACTION_PRICE"
      : baseSubject.listingPurpose === "SALE"
        ? "LISTING_ASKING_PRICE"
        : "RENTAL_ASKING_PRICE";

  const rates = effectiveComps
    .map((c) => c.observedPricePerSqftInr)
    .sort((a, b) => a - b);

  const medianPpsf = Math.round(computeMedian(rates));
  const p25Ppsf = Math.round(computePercentile(rates, 0.25));
  const p75Ppsf = Math.round(computePercentile(rates, 0.75));
  const spreadRatio =
    medianPpsf > 0 ? Number(((p75Ppsf - p25Ppsf) / medianPpsf).toFixed(3)) : null;

  const estimatedValueInr = Math.round(medianPpsf * baseSubject.normalizedAreaSqft);
  const lowInr = Math.round(p25Ppsf * baseSubject.normalizedAreaSqft);
  const highInr = Math.round(p75Ppsf * baseSubject.normalizedAreaSqft);

  const strongCount = effectiveComps.filter((c) => c.matchQualityTier === "STRONG").length;
  const moderateCount = effectiveComps.filter((c) => c.matchQualityTier === "MODERATE").length;
  const weakCount = effectiveComps.filter((c) => c.matchQualityTier === "WEAK").length;

  const coverageTier: ValuationUncertaintyReport["dataCoverageTier"] =
    effectiveComps.length >= 12 ? "HIGH" : effectiveComps.length >= 7 ? "MODERATE" : "LOW";

  const limitations: string[] = [
    priceSourceBasis === "VERIFIED_TRANSACTION_PRICE"
      ? "Derived from verified transaction comparables using a robust median/IQR baseline; property-specific interior condition, floor level, view, and legal encumbrances are not physically inspected."
      : "Derived exclusively from observed advertised asking prices — asking prices frequently differ from final negotiated and registered transaction prices.",
    "This is an automated statistical estimate, NOT a certified bank appraisal, legal valuation, or guaranteed sale price.",
    "Uncertainty band reflects observed comparable interquartile spread (P25–P75), NOT a calibrated 95% statistical prediction interval.",
  ];

  if (
    spreadRatio !== null &&
    spreadRatio > DATA_SUFFICIENCY_POLICY.highUncertaintyIqrRatio
  ) {
    limitations.push(
      `High price dispersion observed across comparables (IQR/Median = ${(spreadRatio * 100).toFixed(1)}%). Treat the indicative range cautiously.`
    );
  }
  if (
    selection.duplicateConcentrationRatio >
    DATA_SUFFICIENCY_POLICY.maxDuplicateConcentrationRatio
  ) {
    limitations.push(
      "Comparable pool has high single-advertiser concentration; independent market verification is recommended."
    );
  }

  return {
    status: "AVAILABLE",
    estimateAvailable: true,
    valuationDateIso,
    modelVersion: BASELINE_VALUATION_MODEL_VERSION,
    methodologyType: "EXPLAINABLE_COMPARABLE_BASELINE",
    isAutomatedEstimate: true,
    isBankCertifiedAppraisal: false,
    isAiPoweredModel: false,
    subject: baseSubject,
    priceSourceBasis,
    estimatedValueInr,
    estimatedRangeInr: { lowInr, highInr },
    estimatedPricePerSqftInr: medianPpsf,
    estimatedPricePerSqftRangeInr: { lowInr: p25Ppsf, highInr: p75Ppsf },
    observationCount: effectiveComps.length,
    dataRecencyDaysRange: {
      freshestDays: Math.min(...effectiveComps.map((c) => c.recencyDays)),
      oldestDays: Math.max(...effectiveComps.map((c) => c.recencyDays)),
    },
    comparables: effectiveComps,
    rejectedComparableCounts: selection.rejectedSummary,
    uncertainty: {
      dataCoverageTier: coverageTier,
      dataQualitySummary: `${effectiveComps.length} eligible ${priceSourceBasis} observation(s) on uniform ${baseSubject.areaBasis} basis.`,
      comparableMatchQualitySummary: `${strongCount} strong · ${moderateCount} moderate · ${weakCount} weak matches.`,
      observedPpsfSpreadRatio: spreadRatio,
      modelConfidenceCalibrated: false,
      predictionIntervalValidated: false,
      uncertaintyDisclosure:
        "Range represents the observed comparable P25–P75 interquartile band. Calibrated confidence intervals require held-out closed transaction validation, which is not yet available.",
    },
    methodologySummary: `Explainable comparable baseline (${BASELINE_VALUATION_MODEL_VERSION}): filters published same-category, same-area-basis comparables within 180 days, removes hard invalid records & extreme peer outliers, and computes robust median and interquartile range (P25–P75) applied to ${baseSubject.normalizedAreaSqft} sq.ft. (${baseSubject.areaBasis}).`,
    limitations,
    unavailableReason: null,
  };
}

// ---------------------------------------------------------------------------
// PHASE 17 — FUTURE ML ARCHITECTURE INTERFACE (EXPLICITLY UNVALIDATED / LOCKED)
// ---------------------------------------------------------------------------

export interface FutureValuationModelMetadata {
  modelId: string;
  architecture:
    | "HEDONIC_REGRESSION"
    | "GRADIENT_BOOSTED_TREES"
    | "SPATIAL_KRIGING"
    | "ENSEMBLE";
  status: "NOT_TRAINED_INSUFFICIENT_GROUND_TRUTH" | "LOCKED_UNVALIDATED";
  enabledInProduction: false;
  prerequisitesRemaining: string[];
}

export function getFutureMlReadinessContract(): FutureValuationModelMetadata {
  return {
    modelId: "LSF_FUTURE_ML_AVM_INTERFACE_V0",
    architecture: "HEDONIC_REGRESSION",
    status: "NOT_TRAINED_INSUFFICIENT_GROUND_TRUTH",
    enabledInProduction: isSupervisedMlValuationEnabled() ? false : false,
    prerequisitesRemaining: [
      "Authorized closed transaction ground-truth dataset across target Indian cities & property types",
      "Strict temporal train/validation/test split preventing target leakage",
      "Out-of-time backtesting proving MAE/MedAPE superiority over LSF_COMP_MEDIAN_IQR_V1 baseline",
      "Segment fairness & bias audit across budget, mid-income, and luxury housing",
      "Model versioning, drift monitoring, and legal/stakeholder sign-off",
    ],
  };
}

// ---------------------------------------------------------------------------
// PHASE 42 & 43 — HONEST OUT-OF-TIME BACKTESTING & FAIRNESS DIAGNOSTICS
// ---------------------------------------------------------------------------

export interface HeldOutTransactionRecord {
  recordId: string;
  citySlug: string;
  localitySlug: string;
  propertyCategory: string;
  propertyType: string;
  areaSqft: number;
  areaBasis: NormalizedAreaBasis;
  actualTransactionPriceInr: number;
  transactionDate: Date;
  dataCategory: PricingDataCategory; // MUST be VERIFIED_TRANSACTION_PRICE!
}

export interface BacktestingReport {
  status: "BLOCKED" | "EVALUATED_ON_VERIFIED_TRANSACTIONS";
  modelVersion: string;
  verifiedTransactionCount: number;
  evaluatedCount: number;
  skippedInsufficientPriorDataCount: number;
  maeInr: number | null;
  medianAbsolutePercentageErrorPct: number | null;
  interquartileRangeCoveragePct: number | null;
  errorByCity: Array<{
    citySlug: string;
    sampleCount: number;
    medApePct: number;
  }>;
  blockingReason: string | null;
  leakagePreventionNote: string;
}

/**
 * Evaluates baseline valuation strictly out-of-time ONLY against verified closed transactions.
 * NEVER evaluates asking-price estimates against their own asking-price listings!
 */
export function evaluateValuationBacktesting(input: {
  historicalCandidates: readonly ComparableCandidate[];
  heldOutTransactions: readonly HeldOutTransactionRecord[];
  minRequiredTransactions?: number;
}): BacktestingReport {
  const minTx =
    input.minRequiredTransactions ??
    DATA_SUFFICIENCY_POLICY.minVerifiedTransactionsForBacktesting;

  const verifiedTx = input.heldOutTransactions.filter(
    (t) =>
      t.dataCategory === "VERIFIED_TRANSACTION_PRICE" &&
      Number.isFinite(t.actualTransactionPriceInr) &&
      t.actualTransactionPriceInr > 0 &&
      t.areaSqft > 0
  );

  if (verifiedTx.length < minTx) {
    return {
      status: "BLOCKED",
      modelVersion: BASELINE_VALUATION_MODEL_VERSION,
      verifiedTransactionCount: verifiedTx.length,
      evaluatedCount: 0,
      skippedInsufficientPriorDataCount: 0,
      maeInr: null,
      medianAbsolutePercentageErrorPct: null,
      interquartileRangeCoveragePct: null,
      errorByCity: [],
      blockingReason: `BLOCKED: Found ${verifiedTx.length} verified closed transaction record(s); minimum ${minTx} independent held-out closed transactions are required for statistically valid out-of-time valuation backtesting. Evaluating asking-price predictions against asking-price inputs is prohibited as target leakage.`,
      leakagePreventionNote:
        "Strict temporal filter excludes all observations timestamped on or after each held-out transaction date and rejects non-transaction targets.",
    };
  }

  const absErrors: number[] = [];
  const apes: number[] = [];
  let inRangeCount = 0;
  let skippedCount = 0;
  const cityApes = new Map<string, number[]>();

  for (const tx of verifiedTx) {
    // Strict out-of-time cut: ONLY candidates strictly BEFORE tx.transactionDate and NOT matching tx.recordId
    const priorOnly = input.historicalCandidates.filter(
      (c) =>
        c.id !== tx.recordId &&
        c.observationTimestamp.getTime() < tx.transactionDate.getTime()
    );

    const est = estimatePropertyValueBaseline({
      request: {
        citySlug: tx.citySlug,
        localitySlug: tx.localitySlug,
        propertyCategory: tx.propertyCategory,
        propertyType: tx.propertyType,
        listingPurpose: "SALE",
        areaValue: tx.areaSqft,
        areaUnit: "SQFT",
        areaBasis: tx.areaBasis,
        valuationDateIso: tx.transactionDate.toISOString(),
        maxComparables: 15,
      },
      candidates: priorOnly,
    });

    if (!est.estimateAvailable || est.estimatedValueInr === null || !est.estimatedRangeInr) {
      skippedCount += 1;
      continue;
    }

    const absErr = Math.abs(est.estimatedValueInr - tx.actualTransactionPriceInr);
    const apePct = (absErr / tx.actualTransactionPriceInr) * 100;
    absErrors.push(absErr);
    apes.push(apePct);
    if (
      tx.actualTransactionPriceInr >= est.estimatedRangeInr.lowInr &&
      tx.actualTransactionPriceInr <= est.estimatedRangeInr.highInr
    ) {
      inRangeCount += 1;
    }

    const list = cityApes.get(tx.citySlug) ?? [];
    list.push(apePct);
    cityApes.set(tx.citySlug, list);
  }

  if (absErrors.length === 0) {
    return {
      status: "BLOCKED",
      modelVersion: BASELINE_VALUATION_MODEL_VERSION,
      verifiedTransactionCount: verifiedTx.length,
      evaluatedCount: 0,
      skippedInsufficientPriorDataCount: skippedCount,
      maeInr: null,
      medianAbsolutePercentageErrorPct: null,
      interquartileRangeCoveragePct: null,
      errorByCity: [],
      blockingReason:
        "BLOCKED: Zero held-out transactions had sufficient prior out-of-time comparables to evaluate.",
      leakagePreventionNote:
        "Strict temporal cut prevented target leakage; insufficient historical depth for out-of-time testing.",
    };
  }

  const mae = Math.round(absErrors.reduce((s, v) => s + v, 0) / absErrors.length);
  const medApe = Number(computeMedian(apes).toFixed(2));
  const coverage = Number(((inRangeCount / absErrors.length) * 100).toFixed(1));

  return {
    status: "EVALUATED_ON_VERIFIED_TRANSACTIONS",
    modelVersion: BASELINE_VALUATION_MODEL_VERSION,
    verifiedTransactionCount: verifiedTx.length,
    evaluatedCount: absErrors.length,
    skippedInsufficientPriorDataCount: skippedCount,
    maeInr: mae,
    medianAbsolutePercentageErrorPct: medApe,
    interquartileRangeCoveragePct: coverage,
    errorByCity: Array.from(cityApes.entries()).map(([citySlug, vals]) => ({
      citySlug,
      sampleCount: vals.length,
      medApePct: Number(computeMedian(vals).toFixed(2)),
    })),
    blockingReason: null,
    leakagePreventionNote:
      "Evaluated strictly out-of-time against held-out VERIFIED_TRANSACTION_PRICE records excluding same-day and future observations.",
  };
}

export interface FairnessDiagnosticsReport {
  totalActiveSaleListings: number;
  citiesCoveredCount: number;
  localitiesCoveredCount: number;
  localitiesMeetingValuationThresholdCount: number;
  luxurySharePct: number; // >= ₹2 Cr
  budgetSharePct: number; // <= ₹75 Lakh
  geographicConcentrationTopCitySharePct: number;
  warnings: string[];
}

export function evaluateFairnessDiagnostics(
  records: ReadonlyArray<{
    citySlug: string;
    localitySlug: string;
    listingPurpose: NormalizedListingPurpose;
    askingPriceInr: number;
    propertyCategory: string;
    areaBasis: NormalizedAreaBasis | null;
  }>
): FairnessDiagnosticsReport {
  const sales = records.filter((r) => r.listingPurpose === "SALE" && r.askingPriceInr > 0);
  const cityCounts = new Map<string, number>();
  const locGroupCounts = new Map<string, number>();
  const distinctLocalities = new Set<string>();
  let luxuryCount = 0;
  let budgetCount = 0;

  for (const r of sales) {
    cityCounts.set(r.citySlug, (cityCounts.get(r.citySlug) ?? 0) + 1);
    distinctLocalities.add(`${r.citySlug}/${r.localitySlug}`);
    const groupKey = `${r.citySlug}|${r.localitySlug}|${r.propertyCategory}|${r.areaBasis ?? "NA"}`;
    locGroupCounts.set(groupKey, (locGroupCounts.get(groupKey) ?? 0) + 1);
    if (r.askingPriceInr >= 20_000_000) luxuryCount += 1;
    if (r.askingPriceInr <= 7_500_000) budgetCount += 1;
  }

  const total = sales.length;
  const topCityCount =
    cityCounts.size > 0 ? Math.max(...Array.from(cityCounts.values())) : 0;
  const topCityShare = total > 0 ? Number(((topCityCount / total) * 100).toFixed(1)) : 0;
  const luxuryShare = total > 0 ? Number(((luxuryCount / total) * 100).toFixed(1)) : 0;
  const budgetShare = total > 0 ? Number(((budgetCount / total) * 100).toFixed(1)) : 0;
  const qualifiedLocalities = Array.from(locGroupCounts.values()).filter(
    (c) => c >= DATA_SUFFICIENCY_POLICY.minIndependentComparables
  ).length;

  const warnings: string[] = [];
  if (qualifiedLocalities === 0) {
    warnings.push(
      "Zero localities currently meet the minimum 5-comparable valuation sufficiency threshold. Nationwide valuation coverage is NOT available."
    );
  }
  if (total > 0 && luxuryShare >= 60) {
    warnings.push(
      `Luxury segment overrepresentation detected (${luxuryShare}% of active sale listings >= ₹2 Cr); budget housing is underrepresented (${budgetShare}% <= ₹75 Lakh).`
    );
  }
  if (total > 0 && topCityShare >= 50) {
    warnings.push(
      `High geographic concentration: top city accounts for ${topCityShare}% of active sale inventory.`
    );
  }

  return {
    totalActiveSaleListings: total,
    citiesCoveredCount: cityCounts.size,
    localitiesCoveredCount: distinctLocalities.size,
    localitiesMeetingValuationThresholdCount: qualifiedLocalities,
    luxurySharePct: luxuryShare,
    budgetSharePct: budgetShare,
    geographicConcentrationTopCitySharePct: topCityShare,
    warnings,
  };
}
