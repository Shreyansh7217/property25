import {
  calculateDetailedAffordability,
  calculateDetailedEmi,
  calculateDownPaymentPlan,
} from "@/lib/calculators/emi-and-loan-engine";
import type {
  BankLoanProductDoc,
  EmploymentType,
  LendingPartnerDoc,
  LoanDocumentChecklistItem,
  LoanProductCategory,
} from "@/models/HomeLoan";
import { preliminaryEligibilityInputSchema } from "@/validations/home-loans";
import { isPrivateLoanDocumentVaultEnabled } from "@/modules/home-loans/rollout-gate";

/**
 * property25 — BE-10 Preliminary Eligibility Estimator, Verified Product
 * Comparison & Qualified Document Checklist Engine (Phases 06–11, 15–18, 23).
 *
 * CRITICAL REUSE GUARANTEE:
 * - Directly reuses `calculateDetailedEmi`, `calculateDetailedAffordability`, and
 *   `calculateDownPaymentPlan` from `src/lib/calculators/emi-and-loan-engine.ts`.
 * - ZERO duplicate EMI formulas.
 * - ZERO fabricated bank rates, approval guarantees, or proprietary underwriting rules.
 * - ZERO persistence of personal financial inputs during anonymous estimation.
 */

export interface PreliminaryEligibilityResult {
  isIllustrativeOnly: true;
  isCreditApproval: false;
  inputsEcho: {
    monthlyIncomeInr: number;
    incomeBasis: "TAKE_HOME" | "GROSS";
    existingMonthlyObligationsInr: number;
    tenureYears: number;
    indicativeAnnualRatePct: number;
    comfortableObligationRatioPct: number;
    requestedLoanAmountInr: number | null;
    propertyPriceInr: number | null;
    proposedDownPaymentInr: number | null;
  };
  affordability: {
    conservativeObligationRatioPct: number;
    conservativeAffordableEmiInr: number;
    conservativeLoanCapacityInr: number;
    selectedRatioAffordableEmiInr: number;
    selectedRatioLoanCapacityInr: number;
    remainingMonthlyBufferInr: number;
  };
  requestedLoanEstimate: {
    loanPrincipalInr: number;
    monthlyEmiInr: number;
    totalInterestInr: number;
    totalRepaymentInr: number;
    withinSelectedRatioEstimate: boolean;
  } | null;
  downPaymentAndLtv: {
    propertyPriceInr: number;
    downPaymentInr: number;
    downPaymentPct: number;
    estimatedLoanAmountInr: number;
    estimatedLtvPct: number;
    ltvDisclaimer: string;
  } | null;
  disclosedAssumptions: string[];
  disclaimer: string;
  documentChecklistPreview: LoanDocumentChecklistItem[];
}

export function estimatePreliminaryLoanEligibility(
  rawInput: unknown
): PreliminaryEligibilityResult {
  const input = preliminaryEligibilityInputSchema.parse(rawInput);

  const conservativeRatio = Math.min(35, input.comfortableObligationRatioPct);

  const conservativeAffordability = calculateDetailedAffordability({
    monthlyHouseholdIncomeInr: input.monthlyIncomeInr,
    incomeBasis: input.incomeBasis,
    existingMonthlyDebtEmisInr: input.existingMonthlyObligationsInr,
    availableDownPaymentInr: input.proposedDownPaymentInr ?? 0,
    indicativeInterestRatePct: input.indicativeAnnualRatePct,
    tenureYears: input.tenureYears,
    comfortableRatioPct: conservativeRatio,
  });

  const selectedAffordability = calculateDetailedAffordability({
    monthlyHouseholdIncomeInr: input.monthlyIncomeInr,
    incomeBasis: input.incomeBasis,
    existingMonthlyDebtEmisInr: input.existingMonthlyObligationsInr,
    availableDownPaymentInr: input.proposedDownPaymentInr ?? 0,
    indicativeInterestRatePct: input.indicativeAnnualRatePct,
    tenureYears: input.tenureYears,
    comfortableRatioPct: input.comfortableObligationRatioPct,
  });

  let downPaymentAndLtv: PreliminaryEligibilityResult["downPaymentAndLtv"] = null;
  let effectiveRequestedLoan = input.requestedLoanAmountInr ?? null;

  if (input.propertyPriceInr && input.propertyPriceInr > 0) {
    const dpVal =
      input.proposedDownPaymentInr !== null &&
      input.proposedDownPaymentInr !== undefined
        ? Math.min(input.proposedDownPaymentInr, input.propertyPriceInr)
        : Math.round(input.propertyPriceInr * 0.2);

    const dpPlan = calculateDownPaymentPlan({
      propertyPriceInr: input.propertyPriceInr,
      downPaymentMode: "AMOUNT",
      downPaymentValue: dpVal,
      annualInterestRatePct: input.indicativeAnnualRatePct,
      tenureYears: input.tenureYears,
    });

    downPaymentAndLtv = {
      propertyPriceInr: dpPlan.propertyPriceInr,
      downPaymentInr: dpPlan.downPaymentInr,
      downPaymentPct: dpPlan.downPaymentPct,
      estimatedLoanAmountInr: dpPlan.illustrativeLoanPrincipalInr,
      estimatedLtvPct: dpPlan.loanToValuePct,
      ltvDisclaimer: dpPlan.ltvNotice,
    };

    if (!effectiveRequestedLoan && dpPlan.illustrativeLoanPrincipalInr > 0) {
      effectiveRequestedLoan = dpPlan.illustrativeLoanPrincipalInr;
    }
  }

  let requestedLoanEstimate: PreliminaryEligibilityResult["requestedLoanEstimate"] =
    null;

  if (effectiveRequestedLoan && effectiveRequestedLoan > 0) {
    const emi = calculateDetailedEmi({
      loanPrincipalInr: effectiveRequestedLoan,
      annualInterestRatePct: input.indicativeAnnualRatePct,
      tenureValue: input.tenureYears,
      tenureUnit: "YEARS",
    });
    requestedLoanEstimate = {
      loanPrincipalInr: emi.principalAmountInr,
      monthlyEmiInr: emi.monthlyEmiInr,
      totalInterestInr: emi.totalInterestInr,
      totalRepaymentInr: emi.totalRepaymentInr,
      withinSelectedRatioEstimate:
        emi.monthlyEmiInr <= selectedAffordability.illustrativeAffordableEmiInr,
    };
  }

  const disclosedAssumptions = [
    `Uses monthly reducing-balance fixed-rate math at your entered indicative rate (${input.indicativeAnnualRatePct}% p.a.) over ${input.tenureYears} years.`,
    `Conservative lower bound assumes total debt obligations <= ${conservativeRatio}% of ${input.incomeBasis === "GROSS" ? "gross" : "take-home"} income; upper bound uses your selected ${input.comfortableObligationRatioPct}% ratio.`,
    "Does NOT pull credit bureau scores, verify income documents, or model lender-specific FOIR/LTV slabs or property legal valuation.",
    "Property asking price is NOT a bank-approved technical valuation; lenders sanction loans based on the lower of agreement value or independent valuation.",
  ];

  if (input.applicantAgeYears && input.applicantAgeYears + input.tenureYears > 65) {
    disclosedAssumptions.push(
      `Note: Entered age (${input.applicantAgeYears}) + tenure (${input.tenureYears} yrs) exceeds 65 years; many lenders cap home loan maturity near retirement age.`
    );
  }

  return {
    isIllustrativeOnly: true,
    isCreditApproval: false,
    inputsEcho: {
      monthlyIncomeInr: input.monthlyIncomeInr,
      incomeBasis: input.incomeBasis,
      existingMonthlyObligationsInr: input.existingMonthlyObligationsInr,
      tenureYears: input.tenureYears,
      indicativeAnnualRatePct: input.indicativeAnnualRatePct,
      comfortableObligationRatioPct: input.comfortableObligationRatioPct,
      requestedLoanAmountInr: effectiveRequestedLoan,
      propertyPriceInr: input.propertyPriceInr ?? null,
      proposedDownPaymentInr: input.proposedDownPaymentInr ?? null,
    },
    affordability: {
      conservativeObligationRatioPct: conservativeRatio,
      conservativeAffordableEmiInr: conservativeAffordability.illustrativeAffordableEmiInr,
      conservativeLoanCapacityInr: conservativeAffordability.illustrativeLoanCapacityInr,
      selectedRatioAffordableEmiInr: selectedAffordability.illustrativeAffordableEmiInr,
      selectedRatioLoanCapacityInr: selectedAffordability.illustrativeLoanCapacityInr,
      remainingMonthlyBufferInr:
        selectedAffordability.ratioDefinition.remainingMonthlyBufferInr,
    },
    requestedLoanEstimate,
    downPaymentAndLtv,
    disclosedAssumptions,
    disclaimer:
      "Preliminary educational estimate only — NOT a home loan sanction, rate quote, or lender commitment. property25 is not a bank or licensed lender. Final eligibility, interest rate, LTV, and approval are determined solely by the regulated lending institution after formal verification and underwriting.",
    documentChecklistPreview: generateQualifiedDocumentChecklist({
      employmentType: input.employmentType,
      loanPurpose: input.loanPurpose,
    }),
  };
}

/**
 * Phase 15 & 16 — Explicit Rate Freshness & Staleness Evaluator
 */
export function evaluateLoanProductRateStatus(
  product: Pick<
    BankLoanProductDoc,
    "advertisedRateMinPct" | "lastVerifiedAt" | "staleAfterDays"
  >,
  referenceDate: Date = new Date()
): {
  rateStatus: "VERIFIED_CURRENT" | "STALE_NEEDS_REFRESH" | "RATE_UNAVAILABLE";
  daysSinceVerification: number | null;
  statusNote: string;
} {
  if (
    product.advertisedRateMinPct === null ||
    product.advertisedRateMinPct === undefined
  ) {
    return {
      rateStatus: "RATE_UNAVAILABLE",
      daysSinceVerification: null,
      statusNote:
        "Published interest rate is currently unavailable. Check the lender's official website or Key Facts Statement (KFS).",
    };
  }

  if (!product.lastVerifiedAt) {
    return {
      rateStatus: "STALE_NEEDS_REFRESH",
      daysSinceVerification: null,
      statusNote:
        "Verification timestamp unavailable — treat rate as unverified and confirm directly with the lender.",
    };
  }

  const diffMs = referenceDate.getTime() - new Date(product.lastVerifiedAt).getTime();
  const days = Math.max(0, Math.floor(diffMs / 86_400_000));
  const threshold = product.staleAfterDays || 30;

  if (days > threshold) {
    return {
      rateStatus: "STALE_NEEDS_REFRESH",
      daysSinceVerification: days,
      statusNote: `Last verified ${days} days ago (exceeds ${threshold}-day freshness window). Confirm current rate on lender's official site.`,
    };
  }

  return {
    rateStatus: "VERIFIED_CURRENT",
    daysSinceVerification: days,
    statusNote: `Verified from official source ${days} day(s) ago.`,
  };
}

export interface ComparedLoanProductItem {
  productId: string;
  productCode: string;
  partnerId: string;
  partnerCode: string;
  partnerPublicName: string;
  partnershipStatus: LendingPartnerDoc["partnershipStatus"];
  commercialDisclosureText: string;
  productName: string;
  productCategory: LoanProductCategory;
  interestType: BankLoanProductDoc["interestType"];
  advertisedRateMinPct: number | null;
  advertisedRateMaxPct: number | null;
  rateStatus: "VERIFIED_CURRENT" | "STALE_NEEDS_REFRESH" | "RATE_UNAVAILABLE";
  rateStatusNote: string;
  illustrativeMinEmiInr: number | null;
  illustrativeTotalInterestInr: number | null;
  minTenureYears: number;
  maxTenureYears: number;
  processingFeeSummary: string;
  eligibilitySummary: string;
  officialSourceUrl: string;
  kfsOfficialUrl: string | null;
  lastVerifiedAt: string | null;
  isSponsoredPlacement: boolean;
  sponsoredLabel: string | null;
}

export interface UnmatchedLoanProductNotice {
  productId: string;
  partnerPublicName: string;
  productName: string;
  mismatchReasons: string[];
}

export interface VerifiedLoanComparisonOutput {
  requestedLoanAmountInr: number;
  requestedTenureYears: number;
  sortBy: "RATE_ASC" | "TENURE_DESC" | "RECENTLY_VERIFIED";
  organicMatches: ComparedLoanProductItem[];
  sponsoredPlacements: ComparedLoanProductItem[];
  unmatchedProducts: UnmatchedLoanProductNotice[];
  transparencyNote: string;
}

/**
 * Phase 17 & 18 — Fair Home Loan Product Comparison Engine (aligned with RBI 2025 Multi-Lender Transparency):
 * - Separates organic comparison results from any clearly labeled sponsored placements.
 * - Computes illustrative EMI ONLY when a verified, non-stale advertised rate exists!
 * - Explicitly discloses unmatched products & reasons (no dark-pattern silent filtering).
 */
export function compareVerifiedLoanProducts(params: {
  products: readonly BankLoanProductDoc[];
  partnersById: ReadonlyMap<string, LendingPartnerDoc>;
  requestedLoanAmountInr: number;
  requestedTenureYears: number;
  city?: string | null;
  productCategory?: LoanProductCategory | null;
  sortBy?: "RATE_ASC" | "TENURE_DESC" | "RECENTLY_VERIFIED";
  referenceDate?: Date;
}): VerifiedLoanComparisonOutput {
  const now = params.referenceDate ?? new Date();
  const sortBy = params.sortBy ?? "RATE_ASC";
  const reqCity = params.city?.trim().toLowerCase() || null;

  const organicMatches: ComparedLoanProductItem[] = [];
  const sponsoredPlacements: ComparedLoanProductItem[] = [];
  const unmatchedProducts: UnmatchedLoanProductNotice[] = [];

  for (const product of params.products) {
    if (product.publicationStatus !== "VERIFIED_PUBLISHED") continue;
    const partner = params.partnersById.get(product.partnerId);
    if (!partner) continue;

    const mismatchReasons: string[] = [];
    if (params.productCategory && product.productCategory !== params.productCategory) {
      mismatchReasons.push(`Product category is ${product.productCategory}.`);
    }
    if (
      params.requestedTenureYears < product.minTenureYears ||
      params.requestedTenureYears > product.maxTenureYears
    ) {
      mismatchReasons.push(
        `Requested tenure (${params.requestedTenureYears} yrs) outside product range (${product.minTenureYears}–${product.maxTenureYears} yrs).`
      );
    }
    if (
      product.minLoanAmountInr !== null &&
      params.requestedLoanAmountInr < product.minLoanAmountInr
    ) {
      mismatchReasons.push(
        `Requested amount below published minimum (₹${product.minLoanAmountInr.toLocaleString("en-IN")}).`
      );
    }
    if (
      product.maxLoanAmountInr !== null &&
      params.requestedLoanAmountInr > product.maxLoanAmountInr
    ) {
      mismatchReasons.push(
        `Requested amount exceeds published maximum (₹${product.maxLoanAmountInr.toLocaleString("en-IN")}).`
      );
    }
    if (
      reqCity &&
      partner.supportedCities.length > 0 &&
      !partner.supportedCities.some((c) => c.toLowerCase() === reqCity)
    ) {
      mismatchReasons.push(`Partner coverage does not currently list "${params.city}".`);
    }

    if (mismatchReasons.length > 0) {
      unmatchedProducts.push({
        productId: product.id,
        partnerPublicName: partner.publicName,
        productName: product.productName,
        mismatchReasons,
      });
      continue;
    }

    const freshness = evaluateLoanProductRateStatus(product, now);
    let illustrativeMinEmiInr: number | null = null;
    let illustrativeTotalInterestInr: number | null = null;

    if (
      freshness.rateStatus === "VERIFIED_CURRENT" &&
      product.advertisedRateMinPct !== null
    ) {
      const emi = calculateDetailedEmi({
        loanPrincipalInr: params.requestedLoanAmountInr,
        annualInterestRatePct: product.advertisedRateMinPct,
        tenureValue: params.requestedTenureYears,
        tenureUnit: "YEARS",
      });
      illustrativeMinEmiInr = emi.monthlyEmiInr;
      illustrativeTotalInterestInr = emi.totalInterestInr;
    }

    const mapped: ComparedLoanProductItem = {
      productId: product.id,
      productCode: product.productCode,
      partnerId: partner.id,
      partnerCode: partner.partnerCode,
      partnerPublicName: partner.publicName,
      partnershipStatus: partner.partnershipStatus,
      commercialDisclosureText: partner.commercialDisclosureText,
      productName: product.productName,
      productCategory: product.productCategory,
      interestType: product.interestType,
      advertisedRateMinPct: product.advertisedRateMinPct,
      advertisedRateMaxPct: product.advertisedRateMaxPct,
      rateStatus: freshness.rateStatus,
      rateStatusNote: freshness.statusNote,
      illustrativeMinEmiInr,
      illustrativeTotalInterestInr,
      minTenureYears: product.minTenureYears,
      maxTenureYears: product.maxTenureYears,
      processingFeeSummary: product.processingFeeSummary,
      eligibilitySummary: product.eligibilitySummary,
      officialSourceUrl: product.officialSourceUrl,
      kfsOfficialUrl: product.kfsOfficialUrl,
      lastVerifiedAt: product.lastVerifiedAt
        ? new Date(product.lastVerifiedAt).toISOString()
        : null,
      isSponsoredPlacement: Boolean(product.isSponsoredPlacement),
      sponsoredLabel: product.isSponsoredPlacement
        ? product.sponsoredLabel || "Sponsored"
        : null,
    };

    if (mapped.isSponsoredPlacement) {
      sponsoredPlacements.push(mapped);
    } else {
      organicMatches.push(mapped);
    }
  }

  organicMatches.sort((a, b) => {
    if (sortBy === "TENURE_DESC") {
      return b.maxTenureYears - a.maxTenureYears;
    }
    if (sortBy === "RECENTLY_VERIFIED") {
      const ta = a.lastVerifiedAt ? new Date(a.lastVerifiedAt).getTime() : 0;
      const tb = b.lastVerifiedAt ? new Date(b.lastVerifiedAt).getTime() : 0;
      return tb - ta;
    }
    // RATE_ASC: current verified rates first, stale/unavailable last
    const ra =
      a.rateStatus === "VERIFIED_CURRENT" && a.advertisedRateMinPct !== null
        ? a.advertisedRateMinPct
        : Number.MAX_SAFE_INTEGER;
    const rb =
      b.rateStatus === "VERIFIED_CURRENT" && b.advertisedRateMinPct !== null
        ? b.advertisedRateMinPct
        : Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });

  return {
    requestedLoanAmountInr: params.requestedLoanAmountInr,
    requestedTenureYears: params.requestedTenureYears,
    sortBy,
    organicMatches,
    sponsoredPlacements,
    unmatchedProducts,
    transparencyNote:
      "Comparison displays source-verified lender product information strictly sorted by your selected criterion. Illustrative EMIs are educational estimates based on published minimum rates and do not constitute lender quotes, APRs, or sanction offers. Review each lender's official Key Facts Statement (KFS) prior to applying.",
  };
}

/**
 * Phase 23 & 24 — Qualified, Context-Aware Document Checklist Generator
 * Explicitly avoids universal mandatory claims and keeps file uploads DISABLED
 * until encrypted private document vault infrastructure is verified.
 */
export function generateQualifiedDocumentChecklist(params: {
  employmentType: EmploymentType;
  loanPurpose: LoanProductCategory;
}): LoanDocumentChecklistItem[] {
  const uploadAllowed = isPrivateLoanDocumentVaultEnabled();
  const items: LoanDocumentChecklistItem[] = [
    {
      itemCode: "KYC_IDENTITY_ADDRESS",
      category: "IDENTITY",
      label: "Officially Valid Identity & Address Proof (Submitted directly to verified lender)",
      applicabilityNote:
        "Do NOT upload Aadhaar/PAN here while private vault is disabled. Lenders verify KYC directly per RBI KYC norms.",
      status: "NOT_REQUESTED",
      uploadAllowed,
    },
    {
      itemCode: "BANK_STATEMENTS_6M",
      category: "BANK_STATEMENTS",
      label: "Recent Primary Bank Account Statements (typically 6 months)",
      applicabilityNote:
        "Exact duration varies by lender and borrower profile; provide only after formal lender acknowledgment.",
      status: "NOT_REQUESTED",
      uploadAllowed,
    },
  ];

  if (params.employmentType === "SALARIED") {
    items.push(
      {
        itemCode: "INCOME_SALARY_SLIPS",
        category: "INCOME",
        label: "Recent Salary Slips (typically last 3 months) & Form 16",
        applicabilityNote: "Typically requested by lenders for salaried applicants.",
        status: "NOT_REQUESTED",
        uploadAllowed,
      },
      {
        itemCode: "EMPLOYMENT_PROOF",
        category: "EMPLOYMENT_OR_BUSINESS",
        label: "Employment Confirmation / Offer Letter or Official ID",
        applicabilityNote: "Subject to lender employer-categorization policy.",
        status: "NOT_REQUESTED",
        uploadAllowed,
      }
    );
  } else if (
    params.employmentType === "SELF_EMPLOYED_PROFESSIONAL" ||
    params.employmentType === "SELF_EMPLOYED_BUSINESS"
  ) {
    items.push(
      {
        itemCode: "INCOME_ITR_FINANCIALS",
        category: "INCOME",
        label: "Audited Financial Statements & Income Tax Returns (typically 2–3 assessment years)",
        applicabilityNote:
          "Requirements vary by NBFC/bank for self-employed professionals and business owners.",
        status: "NOT_REQUESTED",
        uploadAllowed,
      },
      {
        itemCode: "BUSINESS_CONTINUITY",
        category: "EMPLOYMENT_OR_BUSINESS",
        label: "Business Registration / Practice Qualification Proof",
        applicabilityNote: "Verify applicable proof directly with chosen lending institution.",
        status: "NOT_REQUESTED",
        uploadAllowed,
      }
    );
  } else if (params.employmentType === "NRI") {
    items.push({
      itemCode: "NRI_EMPLOYMENT_NRE",
      category: "EMPLOYMENT_OR_BUSINESS",
      label: "Overseas Employment Contract, Valid Visa/Passport & NRE/NRO Statements",
      applicabilityNote:
        "NRI home loan documentation differs substantially by country of residence and lender.",
      status: "NOT_REQUESTED",
      uploadAllowed,
    });
  }

  if (params.loanPurpose === "BALANCE_TRANSFER") {
    items.push({
      itemCode: "PROPERTY_EXISTING_LOAN_LOD",
      category: "PROPERTY",
      label: "Existing Loan Sanction Letter, Foreclosure Statement & List of Documents (LOD)",
      applicabilityNote: "Typically required by receiving lenders for balance transfer evaluation.",
      status: "NOT_REQUESTED",
      uploadAllowed,
    });
  } else {
    items.push({
      itemCode: "PROPERTY_AGREEMENT_TITLE",
      category: "PROPERTY",
      label: "Draft Sale Agreement / Allotment Letter & Title Chain Papers (when identified)",
      applicabilityNote:
        "Lenders conduct independent legal & technical property verification prior to sanction.",
      status: "NOT_REQUESTED",
      uploadAllowed,
    });
  }

  return items;
}
