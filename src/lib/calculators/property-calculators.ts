/**
 * Pure Real Estate Financial & Area Calculators
 *
 * ARCHITECTURAL RULE (Prompts 13–16 of Super Prompt 15):
 * - All calculation formulas reside in typed, tested application code — never in executable CMS strings.
 * - Produces genuine mathematical results with zero hardcoded outputs.
 * - Regional land units (such as Bigha) require an explicit Indian state/region definition and never assume a single universal value.
 */

export interface EmiCalculationInput {
  loanPrincipalInr: number;
  annualInterestRatePct: number;
  tenureYears: number;
}

export interface EmiYearlyScheduleRow {
  year: number;
  openingBalanceInr: number;
  principalPaidInr: number;
  interestPaidInr: number;
  totalPaidInr: number;
  closingBalanceInr: number;
}

export interface EmiCalculationResult {
  monthlyEmiInr: number;
  principalAmountInr: number;
  totalInterestInr: number;
  totalRepaymentInr: number;
  totalMonths: number;
  principalSharePct: number;
  interestSharePct: number;
  yearlySchedule: EmiYearlyScheduleRow[];
}

export function calculatePropertyEmi(input: EmiCalculationInput): EmiCalculationResult {
  const P = Number(input.loanPrincipalInr);
  const annualRate = Number(input.annualInterestRatePct);
  const years = Number(input.tenureYears);

  if (!Number.isFinite(P) || P <= 0) {
    throw new Error("Loan principal must be a positive amount in INR.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 40) {
    throw new Error("Annual interest rate must be between 0% and 40%.");
  }
  if (!Number.isFinite(years) || years <= 0 || years > 40) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }

  const n = Math.round(years * 12);
  const r = annualRate / 12 / 100;

  let monthlyEmi: number;
  if (r === 0) {
    monthlyEmi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    monthlyEmi = (P * r * factor) / (factor - 1);
  }

  const totalRepayment = monthlyEmi * n;
  const totalInterest = Math.max(0, totalRepayment - P);

  const yearlySchedule: EmiYearlyScheduleRow[] = [];
  let balance = P;
  const totalYears = Math.ceil(n / 12);

  for (let yr = 1; yr <= totalYears; yr++) {
    const opening = balance;
    let principalYear = 0;
    let interestYear = 0;
    const monthsInYear = Math.min(12, n - (yr - 1) * 12);

    for (let m = 0; m < monthsInYear; m++) {
      const interestMonth = r === 0 ? 0 : balance * r;
      const principalMonth = Math.min(balance, monthlyEmi - interestMonth);
      interestYear += interestMonth;
      principalYear += principalMonth;
      balance = Math.max(0, balance - principalMonth);
    }

    yearlySchedule.push({
      year: yr,
      openingBalanceInr: Math.round(opening),
      principalPaidInr: Math.round(principalYear),
      interestPaidInr: Math.round(interestYear),
      totalPaidInr: Math.round(principalYear + interestYear),
      closingBalanceInr: Math.round(balance),
    });
  }

  const principalSharePct =
    totalRepayment > 0 ? Math.round((P / totalRepayment) * 1000) / 10 : 100;
  const interestSharePct = Math.round((100 - principalSharePct) * 10) / 10;

  return {
    monthlyEmiInr: Math.round(monthlyEmi),
    principalAmountInr: Math.round(P),
    totalInterestInr: Math.round(totalInterest),
    totalRepaymentInr: Math.round(totalRepayment),
    totalMonths: n,
    principalSharePct,
    interestSharePct,
    yearlySchedule,
  };
}

export interface AffordabilityCalculationInput {
  monthlyIncomeInr: number;
  existingMonthlyEmiInr: number;
  downPaymentInr: number;
  annualInterestRatePct: number;
  tenureYears: number;
  maxFoirPct?: number;
}

export interface AffordabilityCalculationResult {
  maxRecommendedMonthlyEmiInr: number;
  eligibleLoanPrincipalInr: number;
  downPaymentInr: number;
  estimatedMaxPropertyBudgetInr: number;
  appliedFoirPct: number;
  netDisposableAfterObligationsInr: number;
}

export function calculatePropertyAffordability(
  input: AffordabilityCalculationInput
): AffordabilityCalculationResult {
  const income = Number(input.monthlyIncomeInr);
  const existingEmi = Number(input.existingMonthlyEmiInr);
  const downPayment = Number(input.downPaymentInr);
  const annualRate = Number(input.annualInterestRatePct);
  const years = Number(input.tenureYears);
  const foirPct = input.maxFoirPct !== undefined ? Number(input.maxFoirPct) : 45;

  if (!Number.isFinite(income) || income <= 0) {
    throw new Error("Monthly income must be greater than zero.");
  }
  if (!Number.isFinite(existingEmi) || existingEmi < 0) {
    throw new Error("Existing monthly obligations cannot be negative.");
  }
  if (!Number.isFinite(downPayment) || downPayment < 0) {
    throw new Error("Down payment cannot be negative.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 40) {
    throw new Error("Annual interest rate must be between 0% and 40%.");
  }
  if (!Number.isFinite(years) || years <= 0 || years > 40) {
    throw new Error("Tenure must be between 1 and 40 years.");
  }
  if (!Number.isFinite(foirPct) || foirPct < 10 || foirPct > 75) {
    throw new Error("Affordability FOIR assumption must be between 10% and 75%.");
  }

  const maxTotalObligation = (income * foirPct) / 100;
  const availableMonthlyEmi = Math.max(0, maxTotalObligation - existingEmi);
  const n = Math.round(years * 12);
  const r = annualRate / 12 / 100;

  let eligibleLoanPrincipal: number;
  if (availableMonthlyEmi === 0) {
    eligibleLoanPrincipal = 0;
  } else if (r === 0) {
    eligibleLoanPrincipal = availableMonthlyEmi * n;
  } else {
    const factor = Math.pow(1 + r, n);
    eligibleLoanPrincipal = (availableMonthlyEmi * (factor - 1)) / (r * factor);
  }

  return {
    maxRecommendedMonthlyEmiInr: Math.round(availableMonthlyEmi),
    eligibleLoanPrincipalInr: Math.round(eligibleLoanPrincipal),
    downPaymentInr: Math.round(downPayment),
    estimatedMaxPropertyBudgetInr: Math.round(eligibleLoanPrincipal + downPayment),
    appliedFoirPct: foirPct,
    netDisposableAfterObligationsInr: Math.max(0, Math.round(income - existingEmi)),
  };
}

export type AreaUnitCode =
  | "SQFT"
  | "SQM"
  | "SQYD"
  | "ACRE"
  | "HECTARE"
  | "GUNTHA"
  | "GROUND"
  | "CENT"
  | "BIGHA_UP_NCR_PUCCA"
  | "BIGHA_RAJASTHAN_PUCCA"
  | "BIGHA_WEST_BENGAL"
  | "BIGHA_HIMACHAL_UTTARAKHAND";

export interface AreaUnitMetadata {
  code: AreaUnitCode;
  label: string;
  sqftPerUnit: number;
  regionNote: string;
  isRegional: boolean;
}

export const AREA_UNITS_CATALOG: readonly AreaUnitMetadata[] = [
  {
    code: "SQFT",
    label: "Square Feet (sq.ft.)",
    sqftPerUnit: 1,
    regionNote: "Standard Pan-India RERA & residential measurement unit",
    isRegional: false,
  },
  {
    code: "SQM",
    label: "Square Metres (sq.m.)",
    sqftPerUnit: 10.7639104167,
    regionNote: "Statutory RERA metric standard (1 sq.m = 10.7639 sq.ft)",
    isRegional: false,
  },
  {
    code: "SQYD",
    label: "Square Yards / Gaj (sq.yd.)",
    sqftPerUnit: 9,
    regionNote: "Standard plotted development unit across North & South India (1 sq.yd = 9 sq.ft)",
    isRegional: false,
  },
  {
    code: "ACRE",
    label: "Acres",
    sqftPerUnit: 43560,
    regionNote: "Standard land parcel unit (1 Acre = 43,560 sq.ft)",
    isRegional: false,
  },
  {
    code: "HECTARE",
    label: "Hectares (ha)",
    sqftPerUnit: 107639.104167,
    regionNote: "Metric township & agricultural land unit (1 Hectare = 10,000 sq.m)",
    isRegional: false,
  },
  {
    code: "GUNTHA",
    label: "Guntha (Maharashtra / Karnataka)",
    sqftPerUnit: 1089,
    regionNote: "Regional land unit in Maharashtra, Karnataka & Andhra Pradesh (1 Guntha = 1,089 sq.ft = 1/40 Acre)",
    isRegional: true,
  },
  {
    code: "GROUND",
    label: "Ground (Tamil Nadu / Chennai)",
    sqftPerUnit: 2400,
    regionNote: "Regional urban plot unit in Chennai & Tamil Nadu (1 Ground = 2,400 sq.ft)",
    isRegional: true,
  },
  {
    code: "CENT",
    label: "Cent (Kerala / Tamil Nadu)",
    sqftPerUnit: 435.6,
    regionNote: "Regional land unit in Kerala & southern districts (1 Cent = 435.6 sq.ft = 1/100 Acre)",
    isRegional: true,
  },
  {
    code: "BIGHA_UP_NCR_PUCCA",
    label: "Pucca Bigha (Western UP / NCR — 27,225 sq.ft)",
    sqftPerUnit: 27225,
    regionNote: "Regional revenue measurement in Western UP & NCR; verify local Tehsil revenue records before execution",
    isRegional: true,
  },
  {
    code: "BIGHA_RAJASTHAN_PUCCA",
    label: "Pucca Bigha (Rajasthan — 27,225 sq.ft)",
    sqftPerUnit: 27225,
    regionNote: "Regional Jaipur/Rajasthan Pucca Bigha (165 ft × 165 ft = 27,225 sq.ft)",
    isRegional: true,
  },
  {
    code: "BIGHA_WEST_BENGAL",
    label: "Bigha (West Bengal / Assam — 14,400 sq.ft)",
    sqftPerUnit: 14400,
    regionNote: "Standard Bengal land measurement (20 Katha = 14,400 sq.ft)",
    isRegional: true,
  },
  {
    code: "BIGHA_HIMACHAL_UTTARAKHAND",
    label: "Bigha (Himachal / Uttarakhand — 8,712 sq.ft)",
    sqftPerUnit: 8712,
    regionNote: "Hill-state revenue measurement (1/5 Acre = 8,712 sq.ft)",
    isRegional: true,
  },
] as const;

const AREA_UNIT_MAP = new Map<AreaUnitCode, AreaUnitMetadata>(
  AREA_UNITS_CATALOG.map((u) => [u.code, u])
);

export function convertPropertyArea(input: {
  amount: number;
  fromUnit: AreaUnitCode;
  toUnit: AreaUnitCode;
}): {
  inputAmount: number;
  fromUnit: AreaUnitMetadata;
  toUnit: AreaUnitMetadata;
  convertedValue: number;
  equivalentSqft: number;
  equivalentSqm: number;
  conversionFormulaText: string;
} {
  const val = Number(input.amount);
  if (!Number.isFinite(val) || val < 0) {
    throw new Error("Area value must be a non-negative number.");
  }

  const fromMeta = AREA_UNIT_MAP.get(input.fromUnit);
  const toMeta = AREA_UNIT_MAP.get(input.toUnit);
  if (!fromMeta || !toMeta) {
    throw new Error("Unsupported land or property area unit.");
  }

  const totalSqft = val * fromMeta.sqftPerUnit;
  const converted = totalSqft / toMeta.sqftPerUnit;
  const totalSqm = totalSqft / 10.7639104167;
  const factor = fromMeta.sqftPerUnit / toMeta.sqftPerUnit;

  return {
    inputAmount: val,
    fromUnit: fromMeta,
    toUnit: toMeta,
    convertedValue: Math.round(converted * 10000) / 10000,
    equivalentSqft: Math.round(totalSqft * 100) / 100,
    equivalentSqm: Math.round(totalSqm * 100) / 100,
    conversionFormulaText: `1 ${fromMeta.label} = ${Math.round(factor * 10000) / 10000} ${toMeta.label}`,
  };
}

export interface RentalYieldCalculationInput {
  propertyPurchasePriceInr: number;
  monthlyRentInr: number;
  annualExpensesInr?: number;
  vacancyMonthsPerYear?: number;
}

export interface RentalYieldCalculationResult {
  propertyPurchasePriceInr: number;
  grossAnnualRentInr: number;
  effectiveAnnualRentInr: number;
  annualExpensesInr: number;
  netAnnualRentInr: number;
  grossYieldPct: number;
  netYieldPct: number;
  illustrativePaybackYears: number | null;
}

export function calculateRentalYield(
  input: RentalYieldCalculationInput
): RentalYieldCalculationResult {
  const price = Number(input.propertyPurchasePriceInr);
  const monthlyRent = Number(input.monthlyRentInr);
  const expenses = input.annualExpensesInr !== undefined ? Number(input.annualExpensesInr) : 0;
  const vacancy =
    input.vacancyMonthsPerYear !== undefined ? Number(input.vacancyMonthsPerYear) : 0;

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property purchase price must be greater than zero.");
  }
  if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
    throw new Error("Monthly rental income cannot be negative.");
  }
  if (!Number.isFinite(expenses) || expenses < 0) {
    throw new Error("Annual property expenses cannot be negative.");
  }
  if (!Number.isFinite(vacancy) || vacancy < 0 || vacancy >= 12) {
    throw new Error("Vacancy assumption must be between 0 and 11 months per year.");
  }

  const grossAnnualRent = monthlyRent * 12;
  const occupiedMonths = 12 - vacancy;
  const effectiveAnnualRent = monthlyRent * occupiedMonths;
  const netAnnualRent = effectiveAnnualRent - expenses;

  const grossYieldPct = Math.round(((grossAnnualRent / price) * 100) * 100) / 100;
  const netYieldPct = Math.round(((netAnnualRent / price) * 100) * 100) / 100;

  return {
    propertyPurchasePriceInr: Math.round(price),
    grossAnnualRentInr: Math.round(grossAnnualRent),
    effectiveAnnualRentInr: Math.round(effectiveAnnualRent),
    annualExpensesInr: Math.round(expenses),
    netAnnualRentInr: Math.round(netAnnualRent),
    grossYieldPct,
    netYieldPct,
    illustrativePaybackYears:
      netAnnualRent > 0 ? Math.round((price / netAnnualRent) * 10) / 10 : null,
  };
}
