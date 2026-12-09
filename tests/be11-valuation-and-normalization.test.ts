import { describe, expect, it } from "vitest";
import {
  calculateObservedPricePerSqft,
  evaluateListingOutliers,
  normalizeAreaToSqft,
  normalizePriceInr,
} from "@/modules/market-intelligence/normalization";
import {
  BASELINE_VALUATION_MODEL_VERSION,
  estimatePropertyValueBaseline,
  evaluateFairnessDiagnostics,
  evaluateValuationBacktesting,
  selectComparableProperties,
  type ComparableCandidate,
  type HeldOutTransactionRecord,
} from "@/modules/market-intelligence/valuation-engine";

function makeComp(overrides: Partial<ComparableCandidate> & { id: string }): ComparableCandidate {
  return {
    propertySlug: overrides.id,
    publicationStatus: "ACTIVE",
    listingPurpose: "SALE",
    propertyCategory: "RESIDENTIAL",
    propertyType: "APARTMENT",
    dataCategory: "LISTING_ASKING_PRICE",
    sourceType: "FIRST_PARTY_LISTING",
    askingPriceInr: 14_000_000,
    normalizedAreaSqft: 1400,
    areaBasis: "CARPET",
    bedrooms: 3,
    citySlug: "bengaluru",
    cityName: "Bengaluru",
    localitySlug: "whitefield",
    localityName: "Whitefield",
    latitude: 12.9698,
    longitude: 77.75,
    observationTimestamp: new Date("2026-11-10T00:00:00.000Z"),
    sellerOrOrgFingerprint: `seller-${overrides.id}`,
    ...overrides,
  };
}

describe("BE-11 Phase 45 — Price/Area Normalization, Price-per-Sq.Ft. & Outlier Review", () => {
  it("normalizes INR, Lakhs, Crores, and monthly vs annual rent without conflation", () => {
    expect(
      normalizePriceInr({ amount: 1.5, unit: "CRORES", listingPurpose: "SALE" })
        .normalizedSalePriceInr
    ).toBe(15_000_000);

    expect(
      normalizePriceInr({ amount: 85, unit: "LAKHS", listingPurpose: "SALE" })
        .normalizedSalePriceInr
    ).toBe(8_500_000);

    const annualRent = normalizePriceInr({
      amount: 600_000,
      unit: "ANNUAL_RENT_INR",
      listingPurpose: "RENT",
    });
    expect(annualRent.normalizedAnnualRentInr).toBe(600_000);
    expect(annualRent.normalizedMonthlyRentInr).toBe(50_000);
    expect(annualRent.dataCategory).toBe("RENTAL_ASKING_PRICE");

    expect(() =>
      normalizePriceInr({
        amount: 50_000,
        unit: "MONTHLY_RENT_INR",
        listingPurpose: "SALE",
      })
    ).toThrow(/Cannot normalize a rental price unit as a SALE price/i);
  });

  it("normalizes metric/imperial areas accurately and rejects unknown area basis or zero area", () => {
    const sqm = normalizeAreaToSqft({
      areaValue: 100,
      areaUnit: "SQM",
      areaBasis: "CARPET",
    });
    // Exact: 100 / 0.09290304 = 1076.39 sq.ft.
    expect(sqm.normalizedAreaSqft).toBeCloseTo(1076.39, 1);

    const sqyd = normalizeAreaToSqft({
      areaValue: 200,
      areaUnit: "SQYD",
      areaBasis: "PLOT",
    });
    expect(sqyd.normalizedAreaSqft).toBe(1800);

    expect(() =>
      normalizeAreaToSqft({ areaValue: 1000, areaUnit: "SQFT", areaBasis: null })
    ).toThrow(/Explicit area basis/i);
    expect(() =>
      normalizeAreaToSqft({ areaValue: 0, areaUnit: "SQFT", areaBasis: "CARPET" })
    ).toThrow(/positive/i);
  });

  it("computes consistent sale price per sq.ft. and rejects rental purpose or missing inputs", () => {
    const res = calculateObservedPricePerSqft({
      salePriceInr: 15_000_000,
      areaValue: 1500,
      areaUnit: "SQFT",
      areaBasis: "CARPET",
      listingPurpose: "SALE",
      dataCategory: "LISTING_ASKING_PRICE",
    });
    expect(res.pricePerSqftInr).toBe(10_000);
    expect(res.dataCategory).toBe("LISTING_ASKING_PRICE");
    expect(res.methodologyDisclosure).toMatch(/Not an automated fair-market valuation/i);

    expect(() =>
      calculateObservedPricePerSqft({
        salePriceInr: 50_000,
        areaValue: 1000,
        areaBasis: "CARPET",
        listingPurpose: "RENT",
      })
    ).toThrow(/listingPurpose=SALE/i);

    expect(() =>
      calculateObservedPricePerSqft({
        salePriceInr: 10_000_000,
        areaValue: null,
        areaBasis: "CARPET",
        listingPurpose: "SALE",
      })
    ).toThrow(/missing or non-positive area/i);
  });

  it("flags implausible entry errors & statistical outliers without deleting genuine luxury listings", () => {
    const invalid = evaluateListingOutliers({
      id: "bad-1",
      listingPurpose: "SALE",
      propertyCategory: "RESIDENTIAL",
      propertyType: "APARTMENT",
      askingPriceInr: 50_000, // implausibly low sale price
      normalizedAreaSqft: 1200,
      areaBasis: "CARPET",
      cityName: "Bengaluru",
      localityName: "Whitefield",
    });
    expect(invalid.isFlaggedOutlier).toBe(true);
    expect(invalid.isHardInvalid).toBe(true);
    expect(invalid.flags).toContain("IMPLAUSIBLY_LOW_SALE_PRICE");

    const extremePeer = evaluateListingOutliers(
      {
        id: "lux-review-1",
        listingPurpose: "SALE",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        askingPriceInr: 120_000_000, // ₹12 Cr -> ₹80,000/sqft in a ₹10,000/sqft peer set
        normalizedAreaSqft: 1500,
        areaBasis: "CARPET",
        cityName: "Bengaluru",
        localityName: "Whitefield",
        pricePerSqftInr: 80_000,
      },
      [9_500, 10_000, 10_200, 10_500, 10_800, 11_000]
    );
    expect(extremePeer.isFlaggedOutlier).toBe(true);
    expect(extremePeer.isHardInvalid).toBe(false); // Flagged for review, NEVER hard-deleted!
    expect(extremePeer.flags).toContain("STATISTICAL_HIGH_OUTLIER_REVIEW");
  });
});

describe("BE-11 Phase 46 — Comparable Selection, Explainable Baseline Valuation & Statistical Validation", () => {
  const valuationDate = new Date("2026-11-26T00:00:00.000Z");

  it("strictly rejects wrong category, wrong location, incompatible area basis, stale, unpublished, restricted, and duplicate comparables", () => {
    const candidates: ComparableCandidate[] = [
      makeComp({ id: "valid-1", askingPriceInr: 14_000_000, normalizedAreaSqft: 1400 }), // ₹10,000/sqft
      makeComp({ id: "dup-of-valid-1", askingPriceInr: 14_000_000, normalizedAreaSqft: 1400 }), // Exact duplicate -> collapsed!
      makeComp({ id: "wrong-cat", propertyCategory: "COMMERCIAL", propertyType: "RETAIL_SHOP" }),
      makeComp({ id: "wrong-city", citySlug: "mumbai", localitySlug: "worli" }),
      makeComp({ id: "wrong-basis", areaBasis: "SUPER_BUILT_UP" }),
      makeComp({ id: "stale", observationTimestamp: new Date("2025-12-01T00:00:00.000Z") }), // > 180d old
      makeComp({ id: "draft", publicationStatus: "PENDING_MODERATION" }),
      makeComp({ id: "private", isPrivateOrRestricted: true }),
    ];

    const res = selectComparableProperties({
      subject: {
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        listingPurpose: "SALE",
        normalizedAreaSqft: 1400,
        areaBasis: "CARPET",
        bedrooms: 3,
        latitude: 12.9698,
        longitude: 77.75,
        valuationDate,
        maxComparables: 15,
      },
      candidates,
    });

    expect(res.eligibleComparables).toHaveLength(1);
    expect(res.eligibleComparables[0]!.comparableRefId).toBe("valid-1");
    expect(res.rejectedSummary.duplicateCollapsed).toBe(1);
    expect(res.rejectedSummary.wrongCategoryOrPurpose).toBe(1);
    expect(res.rejectedSummary.wrongLocation).toBe(1);
    expect(res.rejectedSummary.incompatibleAreaBasis).toBe(1);
    expect(res.rejectedSummary.staleObservation).toBe(1);
    expect(res.rejectedSummary.unpublishedOrRestricted).toBe(2);
  });

  it("computes independently verified median & P25–P75 range when >= 5 valid comparables exist", () => {
    // 5 independent comparables with exact hand-calculated rates per sq.ft.:
    // ₹9,000, ₹10,000, ₹11,000, ₹12,000, ₹13,000 -> Median = ₹11,000, P25 = ₹10,000, P75 = ₹12,000
    // For subject 1,500 sq.ft. CARPET -> Estimated = ₹16,500,000; Range = [₹15,000,000, ₹18,000,000]
    const fixtures: ComparableCandidate[] = [
      makeComp({ id: "c1", askingPriceInr: 12_600_000, normalizedAreaSqft: 1400 }), // 9,000
      makeComp({ id: "c2", askingPriceInr: 14_000_000, normalizedAreaSqft: 1400 }), // 10,000
      makeComp({ id: "c3", askingPriceInr: 16_500_000, normalizedAreaSqft: 1500 }), // 11,000
      makeComp({ id: "c4", askingPriceInr: 19_200_000, normalizedAreaSqft: 1600 }), // 12,000
      makeComp({ id: "c5", askingPriceInr: 19_500_000, normalizedAreaSqft: 1500 }), // 13,000
    ];

    const est = estimatePropertyValueBaseline({
      request: {
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        listingPurpose: "SALE",
        areaValue: 1500,
        areaUnit: "SQFT",
        areaBasis: "CARPET",
        bedrooms: 3,
        valuationDateIso: valuationDate.toISOString(),
        maxComparables: 15,
      },
      candidates: fixtures,
    });

    expect(est.status).toBe("AVAILABLE");
    expect(est.estimateAvailable).toBe(true);
    expect(est.modelVersion).toBe(BASELINE_VALUATION_MODEL_VERSION);
    expect(est.isAiPoweredModel).toBe(false);
    expect(est.isBankCertifiedAppraisal).toBe(false);
    expect(est.uncertainty.modelConfidenceCalibrated).toBe(false);
    expect(est.estimatedPricePerSqftInr).toBe(11_000);
    expect(est.estimatedValueInr).toBe(16_500_000);
    expect(est.estimatedRangeInr).toEqual({
      lowInr: 15_000_000,
      highInr: 18_000_000,
    });
    expect(est.priceSourceBasis).toBe("LISTING_ASKING_PRICE");
  });

  it("returns INSUFFICIENT_VERIFIED_DATA with null estimate (never ₹0) when sample < 5, and UNSUPPORTED_PROPERTY_TYPE for invalid taxonomy", () => {
    const sparse = estimatePropertyValueBaseline({
      request: {
        citySlug: "bengaluru",
        localitySlug: "indiranagar",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        listingPurpose: "SALE",
        areaValue: 1200,
        areaUnit: "SQFT",
        areaBasis: "CARPET",
        valuationDateIso: valuationDate.toISOString(),
        maxComparables: 15,
      },
      candidates: [makeComp({ id: "only-1", localitySlug: "indiranagar" })],
    });
    expect(sparse.status).toBe("INSUFFICIENT_VERIFIED_DATA");
    expect(sparse.estimateAvailable).toBe(false);
    expect(sparse.estimatedValueInr).toBeNull();
    expect(sparse.estimatedRangeInr).toBeNull();

    const unsupported = estimatePropertyValueBaseline({
      request: {
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        propertyCategory: "AGRICULTURAL",
        propertyType: "ORCHARD_LAND",
        listingPurpose: "SALE",
        areaValue: 5000,
        areaUnit: "SQFT",
        areaBasis: "PLOT",
        valuationDateIso: valuationDate.toISOString(),
        maxComparables: 15,
      },
      candidates: [],
    });
    expect(unsupported.status).toBe("UNSUPPORTED_PROPERTY_TYPE");
    expect(unsupported.estimateAvailable).toBe(false);
    expect(unsupported.estimatedValueInr).toBeNull();
  });

  it("marks backtesting BLOCKED without verified closed transactions and executes leakage-free out-of-time backtesting when held-out transactions exist", () => {
    const blocked = evaluateValuationBacktesting({
      historicalCandidates: [makeComp({ id: "ask-1" })],
      heldOutTransactions: [],
    });
    expect(blocked.status).toBe("BLOCKED");
    expect(blocked.maeInr).toBeNull();

    // Out-of-time verified transaction fixture test (6 prior transactions in Oct, 2 held-out in Nov)
    const priorTxCandidates: ComparableCandidate[] = [9_500, 9_800, 10_000, 10_200, 10_500, 10_000].map(
      (rate, i) =>
        makeComp({
          id: `tx-prior-${i}`,
          dataCategory: "VERIFIED_TRANSACTION_PRICE",
          sourceType: "OFFICIAL_PUBLIC_RECORD",
          askingPriceInr: rate * (1400 + i * 20),
          normalizedAreaSqft: 1400 + i * 20,
          observationTimestamp: new Date(`2026-10-0${i + 1}T00:00:00.000Z`),
        })
    );
    const heldOut: HeldOutTransactionRecord[] = [
      {
        recordId: "tx-nov-1",
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        areaSqft: 1500,
        areaBasis: "CARPET",
        actualTransactionPriceInr: 15_000_000, // ₹10,000/sqft exact
        transactionDate: new Date("2026-11-15T00:00:00.000Z"),
        dataCategory: "VERIFIED_TRANSACTION_PRICE",
      },
      {
        recordId: "tx-nov-2",
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        areaSqft: 1400,
        areaBasis: "CARPET",
        actualTransactionPriceInr: 14_700_000, // ₹10,500/sqft
        transactionDate: new Date("2026-11-20T00:00:00.000Z"),
        dataCategory: "VERIFIED_TRANSACTION_PRICE",
      },
    ];

    const evalRes = evaluateValuationBacktesting({
      historicalCandidates: priorTxCandidates,
      heldOutTransactions: heldOut,
      minRequiredTransactions: 2,
    });
    expect(evalRes.status).toBe("EVALUATED_ON_VERIFIED_TRANSACTIONS");
    expect(evalRes.evaluatedCount).toBe(2);
    expect(evalRes.medianAbsolutePercentageErrorPct).toBeLessThan(5);
    expect(evalRes.maeInr).toBeGreaterThanOrEqual(0);
  });

  it("flags luxury bias, geographic concentration, and sparse localities honestly in fairness diagnostics", () => {
    const report = evaluateFairnessDiagnostics([
      {
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        listingPurpose: "SALE",
        askingPriceInr: 42_000_000,
        propertyCategory: "RESIDENTIAL",
        areaBasis: "CARPET",
      },
      {
        citySlug: "mumbai",
        localitySlug: "worli",
        listingPurpose: "SALE",
        askingPriceInr: 85_000_000,
        propertyCategory: "RESIDENTIAL",
        areaBasis: "CARPET",
      },
      {
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        listingPurpose: "SALE",
        askingPriceInr: 25_000_000,
        propertyCategory: "RESIDENTIAL",
        areaBasis: "CARPET",
      },
    ]);
    expect(report.localitiesMeetingValuationThresholdCount).toBe(0);
    expect(report.luxurySharePct).toBe(100);
    expect(report.budgetSharePct).toBe(0);
    expect(report.warnings.length).toBeGreaterThanOrEqual(2);
  });
});
