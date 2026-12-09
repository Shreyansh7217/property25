import { describe, expect, it } from "vitest";
import {
  calculateDetailedEmi,
  calculateDownPaymentPlan,
  computeRawMonthlyEmi,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  compareVerifiedLoanProducts,
  estimatePreliminaryLoanEligibility,
  evaluateLoanProductRateStatus,
  generateQualifiedDocumentChecklist,
} from "@/modules/home-loans/eligibility-and-comparison";
import {
  createLendingPartnerSchema,
  createLoanProductSchema,
} from "@/validations/home-loans";
import type { BankLoanProductDoc, LendingPartnerDoc } from "@/models/HomeLoan";

describe("BE-10 Phases 06, 07 & 43 — Existing EMI Engine Financial Precision & Edge Cases", () => {
  it("1-4. Validates edge cases: zero/negative principal, invalid tenure, and exact zero-interest calculation", () => {
    expect(() =>
      calculateDetailedEmi({
        loanPrincipalInr: 0,
        annualInterestRatePct: 8.5,
        tenureValue: 20,
        tenureUnit: "YEARS",
      })
    ).toThrow();

    expect(() =>
      calculateDetailedEmi({
        loanPrincipalInr: -500_000,
        annualInterestRatePct: 8.5,
        tenureValue: 20,
        tenureUnit: "YEARS",
      })
    ).toThrow();

    expect(() =>
      calculateDetailedEmi({
        loanPrincipalInr: 5_000_000,
        annualInterestRatePct: 8.5,
        tenureValue: 0,
        tenureUnit: "YEARS",
      })
    ).toThrow();

    const zeroRate = calculateDetailedEmi({
      loanPrincipalInr: 1_200_000,
      annualInterestRatePct: 0,
      tenureValue: 10,
      tenureUnit: "YEARS",
    });
    expect(zeroRate.monthlyEmiInr).toBe(10_000);
    expect(zeroRate.totalInterestInr).toBe(0);
    expect(zeroRate.totalRepaymentInr).toBe(1_200_000);
    expect(zeroRate.monthlySchedule.at(-1)?.closingBalanceInr).toBe(0);
  });

  it("5-8. Matches independent mathematical EMI expectations for fractional rates, long tenure & large loans with exact closing balance = 0", () => {
    // Independent check: P = 50,00,000, r = 8.65%/12, n = 240 months
    const P = 5_000_000;
    const rate = 8.65;
    const n = 240;
    const r = rate / 12 / 100;
    const expectedExact = (P * r) / (1 - Math.pow(1 + r, -n));

    const res = calculateDetailedEmi({
      loanPrincipalInr: P,
      annualInterestRatePct: rate,
      tenureValue: 20,
      tenureUnit: "YEARS",
    });

    expect(Math.abs(res.monthlyEmiExact - expectedExact)).toBeLessThan(1e-6);
    expect(res.monthlyEmiInr).toBe(Math.round(expectedExact));
    expect(res.totalMonths).toBe(240);
    expect(res.monthlySchedule).toHaveLength(240);
    expect(res.monthlySchedule.at(-1)?.closingBalanceInr).toBe(0);

    // Long tenure (30 yrs) & large loan (₹10 Cr)
    const largeLoan = calculateDetailedEmi({
      loanPrincipalInr: 100_000_000,
      annualInterestRatePct: 9.15,
      tenureValue: 30,
      tenureUnit: "YEARS",
    });
    expect(largeLoan.totalMonths).toBe(360);
    expect(largeLoan.monthlyEmiInr).toBeGreaterThan(800_000);
    expect(largeLoan.monthlySchedule.at(-1)?.closingBalanceInr).toBe(0);

    // Consistency with computeRawMonthlyEmi & down-payment LTV
    expect(computeRawMonthlyEmi(P, rate, n)).toBeCloseTo(expectedExact, 6);
    const dp = calculateDownPaymentPlan({
      propertyPriceInr: 10_000_000,
      downPaymentMode: "PERCENT",
      downPaymentValue: 20,
      annualInterestRatePct: 8.5,
      tenureYears: 20,
    });
    expect(dp.loanToValuePct).toBe(80);
    expect(dp.illustrativeLoanPrincipalInr).toBe(8_000_000);
  });
});

describe("BE-10 Phases 09–18 & 23 — Eligibility Estimator, Catalog Staleness, Fair Comparison & Document Checklist", () => {
  it("9-11. Estimates conservative & user-ratio affordability, LTV & age warning without fabricating approval", () => {
    const est = estimatePreliminaryLoanEligibility({
      monthlyIncomeInr: 200_000,
      incomeBasis: "TAKE_HOME",
      existingMonthlyObligationsInr: 20_000,
      propertyPriceInr: 10_000_000,
      proposedDownPaymentInr: 2_500_000,
      tenureYears: 20,
      indicativeAnnualRatePct: 8.75,
      comfortableObligationRatioPct: 45,
      employmentType: "SALARIED",
      loanPurpose: "HOME_PURCHASE",
      applicantAgeYears: 50,
    });

    expect(est.isIllustrativeOnly).toBe(true);
    expect(est.isCreditApproval).toBe(false);
    // Conservative 35% of 200k = 70k - 20k = 50k EMI; Selected 45% = 90k - 20k = 70k EMI
    expect(est.affordability.conservativeAffordableEmiInr).toBe(50_000);
    expect(est.affordability.selectedRatioAffordableEmiInr).toBe(70_000);
    expect(est.downPaymentAndLtv?.estimatedLtvPct).toBe(75);
    expect(est.downPaymentAndLtv?.estimatedLoanAmountInr).toBe(7_500_000);
    expect(est.disclosedAssumptions.some((a) => a.includes("exceeds 65 years"))).toBe(true);
    expect(est.disclaimer).toMatch(/NOT a home loan sanction/i);
  });

  it("12-16. Enforces partner logo rights, HTTPS provenance, rate staleness, sponsored separation & RBI multi-lender transparency", () => {
    // Reject logo without explicit logoRightsVerified=true
    const badLogo = createLendingPartnerSchema.safeParse({
      partnerCode: "BAD_LOGO_BANK",
      legalName: "Test Bank Ltd",
      publicName: "Test Bank",
      lenderType: "PRIVATE_SECTOR_BANK",
      officialWebsiteUrl: "https://example.test",
      sourceUrl: "https://example.test",
      approvedLogoAssetUrl: "https://example.test/logo.png",
      logoRightsVerified: false,
    });
    expect(badLogo.success).toBe(false);

    // Reject sponsored placement without explicit Sponsored label
    const badSponsor = createLoanProductSchema.safeParse({
      productCode: "SPON_1",
      partnerId: "lp_1234",
      productName: "Sponsored Loan",
      productCategory: "HOME_PURCHASE",
      interestType: "FLOATING",
      processingFeeSummary: "0.5%",
      eligibilitySummary: "Standard eligibility",
      officialSourceUrl: "https://example.test/rates",
      isSponsoredPlacement: true,
      sponsoredLabel: null,
    });
    expect(badSponsor.success).toBe(false);

    const now = new Date("2026-11-26T12:00:00Z");
    const partnerA: LendingPartnerDoc = {
      _id: "lp_a",
      id: "lp_a",
      partnerCode: "BANK_A",
      legalName: "Bank A Housing Ltd",
      publicName: "Bank A",
      lenderType: "PRIVATE_SECTOR_BANK",
      officialWebsiteUrl: "https://banka.test",
      approvedLogoAssetUrl: null,
      logoRightsVerified: false,
      regulatoryIdentity: null,
      partnershipStatus: "INFORMATIONAL_LISTING",
      approvedIntegrationCapabilities: ["CATALOG_ONLY"],
      supportedCities: ["Bengaluru", "Mumbai"],
      supportedPropertyCategories: ["residential"],
      publicContactChannel: null,
      commercialDisclosureText: "Informational listing only.",
      sourceUrl: "https://banka.test",
      lastVerifiedAt: now,
      adapterKey: "NONE",
      webhookSecretEnvKey: null,
      isTestFixture: true,
      createdById: null,
      updatedById: null,
      createdAt: now,
      updatedAt: now,
    };

    const baseProd: BankLoanProductDoc = {
      _id: "p_1",
      id: "p_1",
      productCode: "PROD_FRESH",
      partnerId: "lp_a",
      partnerCode: "BANK_A",
      partnerPublicName: "Bank A",
      productName: "Fresh Rate Home Loan",
      productCategory: "HOME_PURCHASE",
      interestType: "FLOATING",
      advertisedRateMinPct: 8.6,
      advertisedRateMaxPct: 9.2,
      benchmarkName: "EBLR",
      minTenureYears: 1,
      maxTenureYears: 30,
      minLoanAmountInr: 500_000,
      maxLoanAmountInr: 50_000_000,
      processingFeeSummary: "Per KFS",
      otherChargesSummary: null,
      eligibilitySummary: "Verified income required",
      kfsOfficialUrl: "https://banka.test/kfs",
      officialSourceUrl: "https://banka.test/rates",
      effectiveDate: now,
      lastVerifiedAt: new Date("2026-11-20T12:00:00Z"),
      staleAfterDays: 30,
      publicationStatus: "VERIFIED_PUBLISHED",
      isSponsoredPlacement: false,
      sponsoredLabel: null,
      versionNumber: 1,
      versionHistory: [],
      createdById: null,
      reviewedById: null,
      reviewedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const staleProd: BankLoanProductDoc = {
      ...baseProd,
      _id: "p_2",
      id: "p_2",
      productCode: "PROD_STALE",
      productName: "Stale Rate Loan",
      lastVerifiedAt: new Date("2026-09-01T12:00:00Z"), // > 30 days stale!
    };

    const unavailableProd: BankLoanProductDoc = {
      ...baseProd,
      _id: "p_3",
      id: "p_3",
      productCode: "PROD_UNAVAIL",
      productName: "Unavailable Rate Loan",
      advertisedRateMinPct: null,
      advertisedRateMaxPct: null,
    };

    const unmatchedProd: BankLoanProductDoc = {
      ...baseProd,
      _id: "p_4",
      id: "p_4",
      productCode: "PROD_HIGH_MIN",
      productName: "High Value Home Loan",
      minLoanAmountInr: 20_000_000, // exceeds requested 50L -> unmatched!
    };

    const sponsoredProd: BankLoanProductDoc = {
      ...baseProd,
      _id: "p_5",
      id: "p_5",
      productCode: "PROD_SPONSORED",
      productName: "Sponsored Home Loan",
      isSponsoredPlacement: true,
      sponsoredLabel: "Sponsored",
    };

    expect(evaluateLoanProductRateStatus(staleProd, now).rateStatus).toBe("STALE_NEEDS_REFRESH");
    expect(evaluateLoanProductRateStatus(unavailableProd, now).rateStatus).toBe("RATE_UNAVAILABLE");

    const compared = compareVerifiedLoanProducts({
      products: [staleProd, baseProd, unavailableProd, unmatchedProd, sponsoredProd],
      partnersById: new Map([[partnerA.id, partnerA]]),
      requestedLoanAmountInr: 5_000_000,
      requestedTenureYears: 20,
      city: "Bengaluru",
      referenceDate: now,
    });

    // Organic matches sorted cleanly: fresh verified rate first, stale/unavailable with null EMI!
    expect(compared.organicMatches).toHaveLength(3);
    expect(compared.organicMatches[0]?.productCode).toBe("PROD_FRESH");
    expect(compared.organicMatches[0]?.illustrativeMinEmiInr).toBeGreaterThan(40_000);
    expect(
      compared.organicMatches.find((p) => p.productCode === "PROD_STALE")?.illustrativeMinEmiInr
    ).toBeNull();
    expect(
      compared.organicMatches.find((p) => p.productCode === "PROD_UNAVAIL")?.rateStatus
    ).toBe("RATE_UNAVAILABLE");

    // Sponsored strictly separated with Sponsored label!
    expect(compared.sponsoredPlacements).toHaveLength(1);
    expect(compared.sponsoredPlacements[0]?.sponsoredLabel).toBe("Sponsored");

    // RBI 2025 multi-lender transparency: unmatched product explicitly disclosed with reason!
    expect(compared.unmatchedProducts).toHaveLength(1);
    expect(compared.unmatchedProducts[0]?.mismatchReasons[0]).toMatch(/below published minimum/);
  });

  it("17-18. Generates qualified employment/purpose-specific document checklists with uploads strictly disabled", () => {
    const salaried = generateQualifiedDocumentChecklist({
      employmentType: "SALARIED",
      loanPurpose: "HOME_PURCHASE",
    });
    expect(salaried.some((i) => i.itemCode === "INCOME_SALARY_SLIPS")).toBe(true);
    expect(salaried.every((i) => i.uploadAllowed === false)).toBe(true);

    const selfEmployedBt = generateQualifiedDocumentChecklist({
      employmentType: "SELF_EMPLOYED_BUSINESS",
      loanPurpose: "BALANCE_TRANSFER",
    });
    expect(selfEmployedBt.some((i) => i.itemCode === "INCOME_ITR_FINANCIALS")).toBe(true);
    expect(selfEmployedBt.some((i) => i.itemCode === "PROPERTY_EXISTING_LOAN_LOD")).toBe(true);
    expect(selfEmployedBt.every((i) => i.uploadAllowed === false)).toBe(true);
  });
});
