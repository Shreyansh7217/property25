import { afterEach, describe, expect, it } from "vitest";
import { calculateInvestmentCashFlowAnalysis } from "@/modules/market-intelligence/investment-engine";
import {
  assertMarketIntelligenceAdminAccess,
  assertMarketIntelligenceModuleEnabled,
  isMarketIntelligenceModuleEnabled,
  isSupervisedMlValuationEnabled,
} from "@/modules/market-intelligence/rollout-gate";
import {
  investmentAnalysisRequestSchema,
  localityTrendsQuerySchema,
  marketDataImportRequestSchema,
  valuationEstimateRequestSchema,
} from "@/validations/market-intelligence";

describe("BE-11 Phase 47 — Rental Yield, Cash Flow & Hypothetical Scenario Tests", () => {
  it("computes accurate gross vs unlevered net yield and monthly/annual rent conversions", () => {
    // Purchase ₹1,00,00,000, Rent ₹35,000/mo (₹4,20,000/yr) -> Gross Yield = 4.20%
    // Vacancy 1 mo -> Effective Rent ₹3,85,000; Expenses ₹45,000 -> NOI ₹3,40,000 -> Net Yield = 3.40%
    const monthly = calculateInvestmentCashFlowAnalysis(
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 10_000_000,
        rentAmountInr: 35_000,
        rentPeriod: "MONTHLY",
        annualMaintenanceInr: 30_000,
        annualPropertyTaxInr: 15_000,
        vacancyMonthsPerYear: 1,
      })
    );
    expect(monthly.yields.grossRentalYieldPct).toBe(4.2);
    expect(monthly.yields.unleveredNetRentalYieldPct).toBe(3.4);
    expect(monthly.operatingBreakdown.annualNetOperatingIncomeInr).toBe(340_000);

    const annual = calculateInvestmentCashFlowAnalysis(
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 10_000_000,
        rentAmountInr: 420_000,
        rentPeriod: "ANNUAL",
        annualMaintenanceInr: 30_000,
        annualPropertyTaxInr: 15_000,
        vacancyMonthsPerYear: 1,
      })
    );
    expect(annual.yields.grossRentalYieldPct).toBe(4.2);
    expect(annual.yields.unleveredNetRentalYieldPct).toBe(3.4);
  });

  it("handles zero rent cleanly and rejects zero/negative purchase prices or negative rent", () => {
    const zeroRent = calculateInvestmentCashFlowAnalysis(
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 10_000_000,
        rentAmountInr: 0,
        rentPeriod: "MONTHLY",
      })
    );
    expect(zeroRent.yields.grossRentalYieldPct).toBe(0);
    expect(zeroRent.yields.unleveredNetRentalYieldPct).toBe(0);

    expect(() =>
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 0,
        rentAmountInr: 30_000,
      })
    ).toThrow();
    expect(() =>
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 10_000_000,
        rentAmountInr: -5000,
      })
    ).toThrow();
  });

  it("reuses verified EMI engine for levered cash flow and requires explicit acknowledgment for hypothetical appreciation scenarios", () => {
    const withLoan = calculateInvestmentCashFlowAnalysis(
      investmentAnalysisRequestSchema.parse({
        propertyPurchasePriceInr: 10_000_000,
        rentAmountInr: 40_000,
        rentPeriod: "MONTHLY",
        upfrontAcquisitionCostsInr: 600_000,
        annualMaintenanceInr: 36_000,
        financing: {
          enabled: true,
          downPaymentInr: 2_500_000, // Loan = ₹75,00,000 @ 8.5% for 20 yrs -> EMI ₹65,087/mo
          annualInterestRatePct: 8.5,
          tenureYears: 20,
        },
        hypotheticalAppreciation: {
          enabled: true,
          holdingYears: 5,
          conservativeAnnualRatePct: 3,
          baseAnnualRatePct: 6,
          optimisticAnnualRatePct: 9,
          acknowledgeHypotheticalOnly: true,
        },
      })
    );

    expect(withLoan.financing?.loanPrincipalInr).toBe(7_500_000);
    expect(withLoan.financing?.monthlyEmiInr).toBe(65_087);
    expect(withLoan.financing?.isNegativeLeveredCashFlow).toBe(true);
    expect(withLoan.hypotheticalAppreciationScenarios.enabled).toBe(true);
    expect(withLoan.hypotheticalAppreciationScenarios.scenarios).toHaveLength(3);
    expect(withLoan.hypotheticalAppreciationScenarios.scenarios[0]!.labelTag).toBe(
      "HYPOTHETICAL_USER_ASSUMPTION_NOT_FORECAST"
    );

    // Must reject hypothetical scenarios if user did NOT explicitly acknowledge they are not forecasts
    expect(() =>
      calculateInvestmentCashFlowAnalysis(
        investmentAnalysisRequestSchema.parse({
          propertyPurchasePriceInr: 10_000_000,
          rentAmountInr: 40_000,
          hypotheticalAppreciation: {
            enabled: true,
            holdingYears: 5,
            baseAnnualRatePct: 6,
            acknowledgeHypotheticalOnly: false,
          },
        })
      )
    ).toThrow(/acknowledgeHypotheticalOnly=true/i);
  });
});

describe("BE-11 Phase 48 — Feature-Gate Security, RBAC, Bounded Windows & Import Safety", () => {
  const prevLaunch = process.env.PUBLIC_LAUNCH_MODE;
  const prevTestLaunch = process.env.TEST_PUBLIC_LAUNCH_MODE;
  const prevTestFlag = process.env.TEST_ENABLE_MARKET_INTELLIGENCE;

  afterEach(() => {
    if (prevLaunch === undefined) delete process.env.PUBLIC_LAUNCH_MODE;
    else process.env.PUBLIC_LAUNCH_MODE = prevLaunch;
    if (prevTestLaunch === undefined) delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    else process.env.TEST_PUBLIC_LAUNCH_MODE = prevTestLaunch;
    if (prevTestFlag === undefined) delete process.env.TEST_ENABLE_MARKET_INTELLIGENCE;
    else process.env.TEST_ENABLE_MARKET_INTELLIGENCE = prevTestFlag;
  });

  it("strictly stays LOCKED in PUBLIC_LAUNCH_MODE=true and keeps supervised ML always disabled", () => {
    process.env.PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_MARKET_INTELLIGENCE = "true";
    expect(isMarketIntelligenceModuleEnabled()).toBe(false);
    expect(isSupervisedMlValuationEnabled()).toBe(false);
    expect(() => assertMarketIntelligenceModuleEnabled()).toThrow(/intentionally locked/i);
  });

  it("enforces SUPER_ADMIN RBAC on Business Intelligence and rejects anonymous or non-admin users", () => {
    process.env.PUBLIC_LAUNCH_MODE = "false";
    process.env.TEST_ENABLE_MARKET_INTELLIGENCE = "true";

    expect(() =>
      assertMarketIntelligenceAdminAccess({
        isAuthenticated: false,
        userId: null,
        roles: [],
        organizations: [],
      })
    ).toThrow(/authentication is required/i);

    expect(() =>
      assertMarketIntelligenceAdminAccess({
        isAuthenticated: true,
        userId: "buyer-1",
        roles: ["BUYER"],
        organizations: [],
      })
    ).toThrow(/Only authorized Super Admin/i);

    expect(() =>
      assertMarketIntelligenceAdminAccess({
        isAuthenticated: true,
        userId: "super-1",
        roles: ["SUPER_ADMIN"],
        organizations: [],
      })
    ).not.toThrow();
  });

  it("rejects excessive date windows, raw query injection slugs, and unlicensed/unauthorized imports", () => {
    expect(() =>
      localityTrendsQuerySchema.parse({
        citySlug: "bengaluru",
        localitySlug: "whitefield",
        maxMonths: 120, // exceeds bounded 60-month cap
      })
    ).toThrow();

    expect(() =>
      valuationEstimateRequestSchema.parse({
        citySlug: "{ $ne: null }",
        localitySlug: "whitefield",
        propertyCategory: "RESIDENTIAL",
        propertyType: "APARTMENT",
        areaValue: 1200,
        areaBasis: "CARPET",
      })
    ).toThrow(/valid lowercase city slug/i);

    // Reject APPLY mode without explicitApplyAuthorization=true
    expect(() =>
      marketDataImportRequestSchema.parse({
        mode: "APPLY",
        explicitApplyAuthorization: false,
        sourceType: "OFFICIAL_PUBLIC_RECORD",
        sourceName: "State Registry Feed",
        sourceReference: "https://registry.example.gov.in",
        licenseUsageRights: "Authorized open government statistical dataset",
        attributionText: "Official State Registry",
        records: [
          {
            propertyId: "ext-1",
            observationTimestamp: "2026-11-10T00:00:00.000Z",
            dataCategory: "VERIFIED_TRANSACTION_PRICE",
            priceAmountInr: 12_000_000,
            priceUnit: "TOTAL_SALE_INR",
            listingPurpose: "SALE",
            propertyCategory: "RESIDENTIAL",
            propertyType: "APARTMENT",
            areaValue: 1200,
            areaUnit: "SQFT",
            areaBasis: "CARPET",
            cityName: "Bengaluru",
            citySlug: "bengaluru",
            localityName: "Whitefield",
            localitySlug: "whitefield",
            originalRecordRef: "REG-2026-001",
          },
        ],
      })
    ).toThrow(/explicitApplyAuthorization=true/i);

    // Reject scraped/unlicensed data sources
    expect(() =>
      marketDataImportRequestSchema.parse({
        mode: "DRY_RUN",
        sourceType: "LICENSED_COMMERCIAL_DATA",
        sourceName: "Third Party Feed",
        sourceReference: "https://competitor.example.com",
        licenseUsageRights: "Scraped from competitor portal without contract",
        attributionText: "Third Party",
        records: [
          {
            propertyId: "ext-2",
            observationTimestamp: "2026-11-10T00:00:00.000Z",
            dataCategory: "LISTING_ASKING_PRICE",
            priceAmountInr: 12_000_000,
            priceUnit: "TOTAL_SALE_INR",
            listingPurpose: "SALE",
            propertyCategory: "RESIDENTIAL",
            propertyType: "APARTMENT",
            areaValue: 1200,
            areaUnit: "SQFT",
            areaBasis: "CARPET",
            cityName: "Bengaluru",
            citySlug: "bengaluru",
            localityName: "Whitefield",
            localitySlug: "whitefield",
            originalRecordRef: "SCRAPE-01",
          },
        ],
      })
    ).toThrow(/strictly prohibited/i);
  });
});
