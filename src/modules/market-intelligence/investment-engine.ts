import { calculateDetailedRentalYield } from "@/lib/calculators/area-and-yield-engine";
import { calculateDownPaymentPlan } from "@/lib/calculators/emi-and-loan-engine";
import { MarketIntelligenceValidationError } from "@/modules/market-intelligence/errors";
import type { InvestmentAnalysisRequestInput } from "@/validations/market-intelligence";

/**
 * property25 — BE-11 Rental Yield, Levered/Unlevered Cash Flow &
 * Explicitly Hypothetical Capital Appreciation Engine (Phases 28–31).
 *
 * Reuses existing verified calculators:
 * - `calculateDetailedRentalYield` (`src/lib/calculators/area-and-yield-engine.ts`)
 * - `calculateDetailedEmi` & `calculateDownPaymentPlan` (`src/lib/calculators/emi-and-loan-engine.ts`)
 *
 * STRICT HONESTY RULES:
 * - Never invents maintenance costs, property taxes, vacancy rates, or rental growth.
 * - Never labels gross yield as net return.
 * - Never presents hypothetical user-entered appreciation scenarios as market forecasts or guaranteed ROI.
 */

export interface HypotheticalScenarioProjection {
  scenarioLabel: "CONSERVATIVE" | "BASE" | "OPTIMISTIC";
  userAssumedAnnualAppreciationPct: number;
  holdingYears: number;
  illustrativeFuturePropertyValueInr: number;
  illustrativeNotionalCapitalGainInr: number;
  cumulativeUnleveredNoiInr: number;
  labelTag: "HYPOTHETICAL_USER_ASSUMPTION_NOT_FORECAST";
}

export interface InvestmentCashFlowAnalysisResult {
  inputsSummary: {
    propertyPurchasePriceInr: number;
    enteredRentAmountInr: number;
    enteredRentPeriod: "MONTHLY" | "ANNUAL";
    normalizedMonthlyRentInr: number;
    normalizedAnnualRentInr: number;
    rentAssumptionSource: "ACTUAL_LEASE_ENTERED" | "USER_ASSUMED_RENT";
    upfrontAcquisitionCostsInr: number;
    totalInitialPurchaseCostInr: number;
  };
  yields: {
    grossRentalYieldPct: number;
    unleveredNetRentalYieldPct: number;
    denominatorUsedForNetYieldInr: number;
    denominatorBasisLabel: string;
    grossVsNetDisclosure: string;
  };
  operatingBreakdown: {
    grossAnnualRentInr: number;
    vacancyLossInr: number;
    effectiveAnnualRentInr: number;
    annualMaintenanceInr: number;
    annualPropertyTaxInr: number;
    annualInsuranceAndOtherInr: number;
    totalAnnualOperatingExpensesInr: number;
    annualNetOperatingIncomeInr: number;
    monthlyNetOperatingIncomeInr: number;
    occupancyPct: number;
  };
  financing: {
    enabled: boolean;
    downPaymentInr: number;
    loanPrincipalInr: number;
    ltvPct: number;
    monthlyEmiInr: number;
    annualDebtServiceInr: number;
    totalLoanInterestOverTenureInr: number;
    totalInitialCashOutlayInr: number; // Down payment + user-entered upfront costs
    annualLeveredPreTaxCashFlowInr: number;
    monthlyLeveredPreTaxCashFlowInr: number;
    isNegativeLeveredCashFlow: boolean;
    cashOnCashReturnPct: number | null;
  } | null;
  hypotheticalAppreciationScenarios: {
    enabled: boolean;
    disclaimer: string;
    scenarios: HypotheticalScenarioProjection[];
  };
  disclosures: string[];
}

export function calculateInvestmentCashFlowAnalysis(
  input: InvestmentAnalysisRequestInput
): InvestmentCashFlowAnalysisResult {
  const purchasePrice = Number(input.propertyPurchasePriceInr);
  if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
    throw new MarketIntelligenceValidationError(
      "Property purchase price must be greater than zero."
    );
  }
  const enteredRent = Number(input.rentAmountInr);
  if (!Number.isFinite(enteredRent) || enteredRent < 0) {
    throw new MarketIntelligenceValidationError("Rental income cannot be negative.");
  }

  const normalizedMonthlyRentInr =
    input.rentPeriod === "ANNUAL" ? enteredRent / 12 : enteredRent;
  const normalizedAnnualRentInr =
    input.rentPeriod === "ANNUAL" ? enteredRent : enteredRent * 12;

  const annualOtherExpenses =
    (input.annualPropertyTaxInr ?? 0) + (input.annualInsuranceAndOtherInr ?? 0);

  // Reuse existing verified Gross/Net Rental Yield Engine
  const baseYield = calculateDetailedRentalYield({
    propertyPurchasePriceInr: purchasePrice,
    monthlyRentInr: normalizedMonthlyRentInr,
    annualMaintenanceInr: input.annualMaintenanceInr ?? 0,
    annualOtherExpensesInr: annualOtherExpenses,
    vacancyMonthsPerYear: input.vacancyMonthsPerYear ?? 0,
    acquisitionCostsInr: input.upfrontAcquisitionCostsInr ?? 0,
    includeAcquisitionCostsInDenominator:
      input.includeAcquisitionCostsInYieldDenominator ?? false,
  });

  const totalInitialPurchaseCostInr = Math.round(
    purchasePrice + (input.upfrontAcquisitionCostsInr ?? 0)
  );

  // Optional Financing & Levered Cash Flow reusing existing EMI & Down Payment Engines
  let financingResult: InvestmentCashFlowAnalysisResult["financing"] = null;
  if (input.financing?.enabled) {
    const downPaymentInr = Math.min(
      purchasePrice,
      Math.max(0, Math.round(input.financing.downPaymentInr))
    );
    const downPlan = calculateDownPaymentPlan({
      propertyPriceInr: purchasePrice,
      downPaymentMode: "AMOUNT",
      downPaymentValue: downPaymentInr,
      annualInterestRatePct: input.financing.annualInterestRatePct,
      tenureYears: input.financing.tenureYears,
    });

    const monthlyEmiInr = downPlan.monthlyEmiInr;
    const annualDebtServiceInr = monthlyEmiInr * 12;
    const annualLeveredPreTaxCashFlowInr = Math.round(
      baseYield.netOperatingIncomeInr - annualDebtServiceInr
    );
    const totalInitialCashOutlayInr = Math.round(
      downPaymentInr + (input.upfrontAcquisitionCostsInr ?? 0)
    );

    financingResult = {
      enabled: true,
      downPaymentInr,
      loanPrincipalInr: downPlan.illustrativeLoanPrincipalInr,
      ltvPct: downPlan.loanToValuePct,
      monthlyEmiInr,
      annualDebtServiceInr,
      totalLoanInterestOverTenureInr: downPlan.totalInterestInr,
      totalInitialCashOutlayInr,
      annualLeveredPreTaxCashFlowInr,
      monthlyLeveredPreTaxCashFlowInr: Math.round(annualLeveredPreTaxCashFlowInr / 12),
      isNegativeLeveredCashFlow: annualLeveredPreTaxCashFlowInr < 0,
      cashOnCashReturnPct:
        totalInitialCashOutlayInr > 0
          ? Number(
              ((annualLeveredPreTaxCashFlowInr / totalInitialCashOutlayInr) * 100).toFixed(2)
            )
          : null,
    };
  }

  // Phase 31 — Strictly Hypothetical User-Entered Appreciation Scenarios (NEVER a forecast!)
  const scenarios: HypotheticalScenarioProjection[] = [];
  if (input.hypotheticalAppreciation?.enabled) {
    if (!input.hypotheticalAppreciation.acknowledgeHypotheticalOnly) {
      throw new MarketIntelligenceValidationError(
        "Hypothetical appreciation scenarios require acknowledgeHypotheticalOnly=true to confirm they are user-selected assumptions, not market forecasts."
      );
    }
    const years = input.hypotheticalAppreciation.holdingYears;
    const defs: Array<{
      label: HypotheticalScenarioProjection["scenarioLabel"];
      rate: number | undefined;
    }> = [
      {
        label: "CONSERVATIVE",
        rate: input.hypotheticalAppreciation.conservativeAnnualRatePct,
      },
      {
        label: "BASE",
        rate: input.hypotheticalAppreciation.baseAnnualRatePct,
      },
      {
        label: "OPTIMISTIC",
        rate: input.hypotheticalAppreciation.optimisticAnnualRatePct,
      },
    ];

    for (const d of defs) {
      if (typeof d.rate === "number" && Number.isFinite(d.rate)) {
        const futureValue = Math.round(
          purchasePrice * Math.pow(1 + d.rate / 100, years)
        );
        scenarios.push({
          scenarioLabel: d.label,
          userAssumedAnnualAppreciationPct: d.rate,
          holdingYears: years,
          illustrativeFuturePropertyValueInr: futureValue,
          illustrativeNotionalCapitalGainInr: futureValue - Math.round(purchasePrice),
          cumulativeUnleveredNoiInr: Math.round(
            baseYield.netOperatingIncomeInr * years
          ),
          labelTag: "HYPOTHETICAL_USER_ASSUMPTION_NOT_FORECAST",
        });
      }
    }
  }

  return {
    inputsSummary: {
      propertyPurchasePriceInr: Math.round(purchasePrice),
      enteredRentAmountInr: Math.round(enteredRent),
      enteredRentPeriod: input.rentPeriod,
      normalizedMonthlyRentInr: Math.round(normalizedMonthlyRentInr),
      normalizedAnnualRentInr: Math.round(normalizedAnnualRentInr),
      rentAssumptionSource: input.rentAssumptionSource,
      upfrontAcquisitionCostsInr: Math.round(input.upfrontAcquisitionCostsInr ?? 0),
      totalInitialPurchaseCostInr,
    },
    yields: {
      grossRentalYieldPct: baseYield.grossYieldPct,
      unleveredNetRentalYieldPct: baseYield.netYieldPct,
      denominatorUsedForNetYieldInr: baseYield.investmentDenominatorInr,
      denominatorBasisLabel: baseYield.denominatorBasisLabel,
      grossVsNetDisclosure:
        "Gross rental yield excludes vacancy, maintenance, municipal taxes, insurance, and financing costs. Net rental yield reflects unlevered Net Operating Income (NOI) before personal income tax.",
    },
    operatingBreakdown: {
      grossAnnualRentInr: baseYield.grossAnnualRentInr,
      vacancyLossInr: baseYield.vacancyLossInr,
      effectiveAnnualRentInr: baseYield.effectiveAnnualRentInr,
      annualMaintenanceInr: baseYield.annualMaintenanceInr,
      annualPropertyTaxInr: Math.round(input.annualPropertyTaxInr ?? 0),
      annualInsuranceAndOtherInr: Math.round(input.annualInsuranceAndOtherInr ?? 0),
      totalAnnualOperatingExpensesInr: baseYield.totalAnnualOperatingExpensesInr,
      annualNetOperatingIncomeInr: baseYield.netOperatingIncomeInr,
      monthlyNetOperatingIncomeInr: Math.round(baseYield.netOperatingIncomeInr / 12),
      occupancyPct: baseYield.assumptions.occupancyPct,
    },
    financing: financingResult,
    hypotheticalAppreciationScenarios: {
      enabled: scenarios.length > 0,
      disclaimer:
        "All appreciation scenarios are strictly hypothetical mathematical illustrations driven solely by your manually entered growth rates — NOT data-driven forecasts, resale promises, or guaranteed investment returns.",
      scenarios,
    },
    disclosures: [
      baseYield.assumptions.financingTreatment,
      baseYield.assumptions.taxTreatment,
      baseYield.assumptions.disclaimer,
      "Statutory stamp duty, registration fees, municipal property taxes, and capital gains taxes are not silently invented; verify official state schedules separately.",
    ],
  };
}
