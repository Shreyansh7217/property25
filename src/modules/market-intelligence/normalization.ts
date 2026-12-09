import {
  convertExtendedPropertyArea,
  type ExtendedAreaUnitCode,
} from "@/lib/calculators/area-and-yield-engine";
import type {
  NormalizedAreaBasis,
  NormalizedListingPurpose,
  NormalizedPriceUnit,
  PricingDataCategory,
} from "@/models/MarketIntelligence";
import { MarketIntelligenceValidationError } from "@/modules/market-intelligence/errors";

/**
 * property25 — BE-11 Price Normalization, Area Basis Standardization,
 * Observed Price-per-Sq.-Ft. Engine & Robust Outlier Review (Phases 04, 09, 10, 13).
 */

export type InputCurrencyUnit =
  | "INR"
  | "LAKHS"
  | "CRORES"
  | "MONTHLY_RENT_INR"
  | "ANNUAL_RENT_INR";

export interface NormalizedPriceResult {
  rawAmount: number;
  inputUnit: InputCurrencyUnit;
  priceUnit: NormalizedPriceUnit;
  normalizedSalePriceInr: number | null;
  normalizedMonthlyRentInr: number | null;
  normalizedAnnualRentInr: number | null;
  dataCategory: PricingDataCategory;
}

export function normalizePriceInr(input: {
  amount: number;
  unit: InputCurrencyUnit;
  listingPurpose: NormalizedListingPurpose;
  dataCategoryOverride?: PricingDataCategory;
}): NormalizedPriceResult {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new MarketIntelligenceValidationError(
      "Price amount must be a positive finite number."
    );
  }

  if (input.listingPurpose === "SALE") {
    if (input.unit === "MONTHLY_RENT_INR" || input.unit === "ANNUAL_RENT_INR") {
      throw new MarketIntelligenceValidationError(
        "Cannot normalize a rental price unit as a SALE price without explicit purpose separation."
      );
    }
    const multiplier =
      input.unit === "CRORES" ? 10_000_000 : input.unit === "LAKHS" ? 100_000 : 1;
    const saleInr = Math.round(amount * multiplier);
    return {
      rawAmount: amount,
      inputUnit: input.unit,
      priceUnit: "TOTAL_SALE_INR",
      normalizedSalePriceInr: saleInr,
      normalizedMonthlyRentInr: null,
      normalizedAnnualRentInr: null,
      dataCategory: input.dataCategoryOverride ?? "LISTING_ASKING_PRICE",
    };
  }

  // Rental / Lease / PG strictly normalized to monthly & annual INR without silent conflation
  if (input.unit === "CRORES" || input.unit === "LAKHS") {
    const multiplier = input.unit === "CRORES" ? 10_000_000 : 100_000;
    const monthly = Math.round(amount * multiplier);
    return {
      rawAmount: amount,
      inputUnit: input.unit,
      priceUnit: "MONTHLY_RENT_INR",
      normalizedSalePriceInr: null,
      normalizedMonthlyRentInr: monthly,
      normalizedAnnualRentInr: monthly * 12,
      dataCategory: input.dataCategoryOverride ?? "RENTAL_ASKING_PRICE",
    };
  }

  if (input.unit === "ANNUAL_RENT_INR") {
    const annual = Math.round(amount);
    const monthly = Math.round(annual / 12);
    return {
      rawAmount: amount,
      inputUnit: input.unit,
      priceUnit: "ANNUAL_RENT_INR",
      normalizedSalePriceInr: null,
      normalizedMonthlyRentInr: monthly,
      normalizedAnnualRentInr: annual,
      dataCategory: input.dataCategoryOverride ?? "RENTAL_ASKING_PRICE",
    };
  }

  const monthly = Math.round(amount);
  return {
    rawAmount: amount,
    inputUnit: input.unit,
    priceUnit: "MONTHLY_RENT_INR",
    normalizedSalePriceInr: null,
    normalizedMonthlyRentInr: monthly,
    normalizedAnnualRentInr: monthly * 12,
    dataCategory: input.dataCategoryOverride ?? "RENTAL_ASKING_PRICE",
  };
}

export interface NormalizedAreaResult {
  areaBasis: NormalizedAreaBasis;
  rawAreaValue: number;
  rawAreaUnit: ExtendedAreaUnitCode;
  normalizedAreaSqft: number;
  normalizedAreaSqm: number;
}

export function normalizeAreaToSqft(input: {
  areaValue: number;
  areaUnit: ExtendedAreaUnitCode;
  areaBasis: NormalizedAreaBasis | null | undefined;
}): NormalizedAreaResult {
  if (!input.areaBasis) {
    throw new MarketIntelligenceValidationError(
      "Explicit area basis (CARPET, BUILT_UP, SUPER_BUILT_UP, or PLOT) is required — never divide price by an unknown area type."
    );
  }
  const value = Number(input.areaValue);
  if (!Number.isFinite(value) || value <= 0) {
    throw new MarketIntelligenceValidationError(
      "Area value must be a positive finite number."
    );
  }
  const converted = convertExtendedPropertyArea({
    amount: value,
    fromUnit: input.areaUnit,
    toUnit: "SQFT",
  });
  if (!Number.isFinite(converted.convertedExact) || converted.convertedExact <= 0) {
    throw new MarketIntelligenceValidationError(
      "Area conversion yielded a non-positive square-foot measure."
    );
  }
  return {
    areaBasis: input.areaBasis,
    rawAreaValue: value,
    rawAreaUnit: input.areaUnit,
    normalizedAreaSqft: Number(converted.convertedExact.toFixed(2)),
    normalizedAreaSqm: Number(converted.equivalentSqm.toFixed(2)),
  };
}

export interface ObservedPricePerSqftResult {
  pricePerSqftInr: number;
  salePriceInr: number;
  areaSqft: number;
  areaBasis: NormalizedAreaBasis;
  dataCategory: PricingDataCategory;
  calculatedAtIso: string;
  methodologyDisclosure: string;
}

/**
 * Phase 10 — Consistent Observed Price per Sq. Ft. Engine.
 * Strictly requires positive sale asking/transaction price, positive area,
 * explicit area basis, and SALE listing purpose. Never claims fair market valuation.
 */
export function calculateObservedPricePerSqft(input: {
  salePriceInr: number | null | undefined;
  areaValue: number | null | undefined;
  areaUnit?: ExtendedAreaUnitCode;
  areaBasis: NormalizedAreaBasis | null | undefined;
  listingPurpose: NormalizedListingPurpose;
  dataCategory?: PricingDataCategory;
  calculatedAt?: Date;
}): ObservedPricePerSqftResult {
  if (input.listingPurpose !== "SALE") {
    throw new MarketIntelligenceValidationError(
      "Sale price-per-sq.ft. requires listingPurpose=SALE. Rental rates must be evaluated per monthly rent basis separately."
    );
  }
  const salePrice = Number(input.salePriceInr);
  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    throw new MarketIntelligenceValidationError(
      "Cannot compute price per sq.ft. for missing or non-positive sale price."
    );
  }
  if (!Number.isFinite(Number(input.areaValue)) || Number(input.areaValue) <= 0) {
    throw new MarketIntelligenceValidationError(
      "Cannot compute price per sq.ft. for missing or non-positive area."
    );
  }

  const normalizedArea = normalizeAreaToSqft({
    areaValue: Number(input.areaValue),
    areaUnit: input.areaUnit ?? "SQFT",
    areaBasis: input.areaBasis,
  });

  const pricePerSqftInr = Math.round(salePrice / normalizedArea.normalizedAreaSqft);
  if (pricePerSqftInr <= 0) {
    throw new MarketIntelligenceValidationError(
      "Computed price per sq.ft. is implausibly zero or negative."
    );
  }

  const dataCategory = input.dataCategory ?? "LISTING_ASKING_PRICE";
  const sourcePhrase =
    dataCategory === "VERIFIED_TRANSACTION_PRICE"
      ? "verified recorded transaction"
      : "observed advertised asking listing";

  return {
    pricePerSqftInr,
    salePriceInr: Math.round(salePrice),
    areaSqft: normalizedArea.normalizedAreaSqft,
    areaBasis: normalizedArea.areaBasis,
    dataCategory,
    calculatedAtIso: (input.calculatedAt ?? new Date()).toISOString(),
    methodologyDisclosure: `Observed ${sourcePhrase} density calculated on ${normalizedArea.areaBasis} basis (${normalizedArea.normalizedAreaSqft} sq.ft.). Not an automated fair-market valuation or bank appraisal.`,
  };
}

export function extractPreferredPropertyArea(prop: {
  propertyType?: string | null;
  category?: string | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
}): { areaBasis: NormalizedAreaBasis; areaSqft: number } | null {
  const isPlot =
    prop.propertyType === "RESIDENTIAL_PLOT" || prop.category === "PLOT_LAND";
  if (isPlot && prop.plotAreaSqft && prop.plotAreaSqft > 0) {
    return { areaBasis: "PLOT", areaSqft: Number(prop.plotAreaSqft) };
  }
  if (prop.carpetAreaSqft && prop.carpetAreaSqft > 0) {
    return { areaBasis: "CARPET", areaSqft: Number(prop.carpetAreaSqft) };
  }
  if (prop.builtUpAreaSqft && prop.builtUpAreaSqft > 0) {
    return { areaBasis: "BUILT_UP", areaSqft: Number(prop.builtUpAreaSqft) };
  }
  if (prop.superBuiltUpAreaSqft && prop.superBuiltUpAreaSqft > 0) {
    return { areaBasis: "SUPER_BUILT_UP", areaSqft: Number(prop.superBuiltUpAreaSqft) };
  }
  if (prop.plotAreaSqft && prop.plotAreaSqft > 0) {
    return { areaBasis: "PLOT", areaSqft: Number(prop.plotAreaSqft) };
  }
  return null;
}

export function resolveNormalizedPurpose(prop: {
  transactionType?: string | null;
  listingPurposeCode?: string | null;
}): NormalizedListingPurpose {
  const code = (prop.listingPurposeCode || "").toUpperCase();
  const tx = (prop.transactionType || "").toUpperCase();
  if (tx === "PG") return "PG";
  if (code === "LEASE") return "LEASE";
  if (code === "RENT" || tx === "RENT") return "RENT";
  if (tx === "COMMERCIAL" && code !== "BUY") return "LEASE";
  return "SALE";
}

export function slugifyMarketKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---------------------------------------------------------------------------
// PHASE 13 — DOMAIN + ROBUST STATISTICAL OUTLIER DETECTION (FLAG, NEVER DELETE)
// ---------------------------------------------------------------------------

export interface OutlierCandidateRecord {
  id: string;
  listingPurpose: NormalizedListingPurpose;
  propertyCategory: string | null | undefined;
  propertyType: string | null | undefined;
  askingPriceInr: number | null | undefined;
  normalizedAreaSqft: number | null | undefined;
  areaBasis: NormalizedAreaBasis | null | undefined;
  cityName: string | null | undefined;
  localityName: string | null | undefined;
  pricePerSqftInr?: number | null;
}

export interface OutlierEvaluationResult {
  id: string;
  isFlaggedOutlier: boolean;
  isHardInvalid: boolean;
  flags: string[];
  reviewGuidance: string | null;
}

export function computePercentile(sortedAscending: readonly number[], p: number): number {
  if (sortedAscending.length === 0) return 0;
  if (sortedAscending.length === 1) return sortedAscending[0]!;
  const idx = (sortedAscending.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAscending[lo]!;
  const weight = idx - lo;
  return sortedAscending[lo]! * (1 - weight) + sortedAscending[hi]! * weight;
}

export function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return computePercentile(sorted, 0.5);
}

/**
 * Evaluates domain plausibility + robust peer IQR/MAD outlier checks.
 * Luxury properties with high total prices are NEVER deleted; statistically extreme
 * observations are flagged for human/analyst review (`STATISTICAL_HIGH_OUTLIER_REVIEW`).
 */
export function evaluateListingOutliers(
  record: OutlierCandidateRecord,
  peerRatesPerSqft: readonly number[] = []
): OutlierEvaluationResult {
  const flags: string[] = [];
  let isHardInvalid = false;

  if (!record.propertyCategory || !record.propertyType) {
    flags.push("MISSING_CATEGORY");
    isHardInvalid = true;
  }
  if (!record.cityName || !record.localityName) {
    flags.push("MISSING_LOCATION");
    isHardInvalid = true;
  }

  const price = Number(record.askingPriceInr ?? 0);
  const area = Number(record.normalizedAreaSqft ?? 0);

  if (!Number.isFinite(price) || price <= 0) {
    flags.push("MISSING_OR_NON_POSITIVE_PRICE");
    isHardInvalid = true;
  } else if (record.listingPurpose === "SALE") {
    if (price < 100_000) {
      flags.push("IMPLAUSIBLY_LOW_SALE_PRICE");
      isHardInvalid = true;
    } else if (price > 50_000_000_000) {
      flags.push("EXTREME_LUXURY_OR_DATA_ENTRY_REVIEW");
    }
  } else {
    if (price < 1_000) {
      flags.push("IMPLAUSIBLY_LOW_RENT");
      isHardInvalid = true;
    } else if (price > 50_000_000) {
      flags.push("EXTREME_RENT_REVIEW");
    }
  }

  if (!Number.isFinite(area) || area <= 0) {
    flags.push("MISSING_OR_NON_POSITIVE_AREA");
    isHardInvalid = true;
  } else {
    if (area < 50) {
      flags.push("IMPLAUSIBLY_SMALL_AREA");
      isHardInvalid = true;
    } else if (record.propertyCategory !== "PLOT_LAND" && area > 200_000) {
      flags.push("IMPLAUSIBLY_LARGE_BUILT_AREA");
    }
  }

  if (!record.areaBasis) {
    flags.push("UNKNOWN_AREA_BASIS");
    isHardInvalid = true;
  }

  // Domain bounds on sale price per sq.ft. (India market sanity band)
  const ppsf =
    record.pricePerSqftInr ??
    (record.listingPurpose === "SALE" && price > 0 && area > 0
      ? Math.round(price / area)
      : null);

  if (record.listingPurpose === "SALE" && ppsf !== null) {
    if (ppsf < 250) {
      flags.push("IMPLAUSIBLY_LOW_PRICE_PER_SQFT");
      isHardInvalid = true;
    } else if (ppsf > 350_000) {
      flags.push("EXTREME_PRICE_PER_SQFT_REVIEW");
    }

    // Robust peer-group Modified Z-score & IQR check when >= 5 valid peers exist
    const validPeers = peerRatesPerSqft.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
    if (validPeers.length >= 5) {
      const q1 = computePercentile(validPeers, 0.25);
      const q3 = computePercentile(validPeers, 0.75);
      const iqr = q3 - q1;
      const med = computePercentile(validPeers, 0.5);
      const absDevs = validPeers.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
      const mad = computePercentile(absDevs, 0.5);
      const modifiedZ = mad > 0 ? (0.6745 * Math.abs(ppsf - med)) / mad : 0;

      const lowFence = Math.max(0, q1 - 2.0 * iqr);
      const highFence = q3 + 2.5 * iqr;

      if ((iqr > 0 && ppsf < lowFence) || (modifiedZ > 3.5 && ppsf < med)) {
        flags.push("STATISTICAL_LOW_OUTLIER_REVIEW");
      } else if ((iqr > 0 && ppsf > highFence) || (modifiedZ > 3.5 && ppsf > med)) {
        flags.push("STATISTICAL_HIGH_OUTLIER_REVIEW");
      }
    }
  }

  const isFlaggedOutlier = flags.length > 0;
  return {
    id: record.id,
    isFlaggedOutlier,
    isHardInvalid,
    flags,
    reviewGuidance: isFlaggedOutlier
      ? isHardInvalid
        ? "Excluded from automated valuation & medians due to invalid/missing core fields. Flagged for admin data cleanup."
        : "Flagged for analyst review (potential luxury property or unit entry error). Retained in inventory and never auto-deleted."
      : null,
  };
}
