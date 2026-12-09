/**
 * Portable property25 Financial Calculation Engine (BE-14 Phase 26)
 * Matches exact IEEE-754 reducing-balance EMI, affordability, and rental yield formulas
 * from `src/lib/calculators/emi-and-loan-engine.ts` and `area-and-yield-engine.ts`.
 */

export interface EmiCalculationInput {
  loanPrincipalInr: number;
  annualInterestRatePct: number;
  tenureYears: number;
}

export interface EmiCalculationResult {
  monthlyEmiInr: number;
  totalInterestInr: number;
  totalRepaymentInr: number;
  totalMonths: number;
  principalSharePct: number;
  interestSharePct: number;
}

export function calculateHomeLoanEmi(input: EmiCalculationInput): EmiCalculationResult {
  const P = Number(input.loanPrincipalInr);
  const annualRate = Number(input.annualInterestRatePct);
  const years = Number(input.tenureYears);

  if (!Number.isFinite(P) || P <= 0 || P > 10_000_000_000) {
    throw new Error("Loan principal must be between ₹1 and ₹1,000 Cr.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 40) {
    throw new Error("Interest rate must be between 0% and 40%.");
  }
  const totalMonths = Math.round(years * 12);
  if (!Number.isFinite(totalMonths) || totalMonths < 1 || totalMonths > 480) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }

  const r = annualRate / 12 / 100;
  const rawEmi =
    r === 0 ? P / totalMonths : (P * r) / (1 - Math.pow(1 + r, -totalMonths));

  // Amortize to match web closing-balance = 0 exactly
  let balance = P;
  let totalInterestExact = 0;
  let totalPaidExact = 0;
  for (let m = 1; m <= totalMonths; m++) {
    const interest = r === 0 ? 0 : balance * r;
    const isFinal = m === totalMonths;
    const principalPaid = isFinal ? balance : Math.min(balance, Math.max(0, rawEmi - interest));
    balance = isFinal ? 0 : Math.max(0, balance - principalPaid);
    totalInterestExact += interest;
    totalPaidExact += principalPaid + interest;
  }

  const totalInterestInr = Math.round(totalInterestExact);
  const totalRepaymentInr = Math.round(totalPaidExact);
  const principalSharePct = Number(((P / totalPaidExact) * 100).toFixed(1));
  const interestSharePct = Number((100 - principalSharePct).toFixed(1));

  return {
    monthlyEmiInr: Math.round(rawEmi),
    totalInterestInr,
    totalRepaymentInr,
    totalMonths,
    principalSharePct,
    interestSharePct,
  };
}

export interface AffordabilityInput {
  monthlyIncomeInr: number;
  existingMonthlyEmisInr: number;
  downPaymentInr: number;
  annualInterestRatePct: number;
  tenureYears: number;
  maxFoirPct?: number; // Default 50%
}

export interface AffordabilityResult {
  eligibleMonthlyEmiInr: number;
  maxLoanAmountInr: number;
  maxPropertyBudgetInr: number;
  foirPctUsed: number;
}

export function calculateHomeAffordability(input: AffordabilityInput): AffordabilityResult {
  const income = Number(input.monthlyIncomeInr);
  const existing = Math.max(0, Number(input.existingMonthlyEmisInr) || 0);
  const downPayment = Math.max(0, Number(input.downPaymentInr) || 0);
  const rate = Number(input.annualInterestRatePct);
  const years = Number(input.tenureYears);
  const foirPct = Math.min(65, Math.max(20, input.maxFoirPct ?? 50));

  if (!Number.isFinite(income) || income <= 0) {
    throw new Error("Monthly income must be greater than ₹0.");
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 40) {
    throw new Error("Interest rate must be between 0% and 40%.");
  }
  const n = Math.round(years * 12);
  if (!Number.isFinite(n) || n < 12 || n > 480) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }

  const eligibleMonthlyEmiInr = Math.max(0, Math.round(income * (foirPct / 100) - existing));
  const r = rate / 12 / 100;
  const maxLoanExact =
    eligibleMonthlyEmiInr <= 0
      ? 0
      : r === 0
        ? eligibleMonthlyEmiInr * n
        : (eligibleMonthlyEmiInr * (1 - Math.pow(1 + r, -n))) / r;

  const maxLoanAmountInr = Math.round(maxLoanExact);
  return {
    eligibleMonthlyEmiInr,
    maxLoanAmountInr,
    maxPropertyBudgetInr: maxLoanAmountInr + Math.round(downPayment),
    foirPctUsed: foirPct,
  };
}

export interface RentalYieldInput {
  propertyPriceInr: number;
  monthlyRentInr: number;
  annualMaintenanceAndTaxInr?: number;
  vacancyMonthsPerYear?: number;
}

export interface RentalYieldResult {
  grossAnnualRentInr: number;
  effectiveAnnualRentInr: number;
  netAnnualIncomeInr: number;
  grossYieldPct: number;
  netYieldPct: number;
}

export function calculateRentalYield(input: RentalYieldInput): RentalYieldResult {
  const price = Number(input.propertyPriceInr);
  const rent = Number(input.monthlyRentInr);
  const expenses = Math.max(0, Number(input.annualMaintenanceAndTaxInr) || 0);
  const vacancy = Math.min(12, Math.max(0, Number(input.vacancyMonthsPerYear) || 0));

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property value must be greater than ₹0.");
  }
  if (!Number.isFinite(rent) || rent < 0) {
    throw new Error("Monthly rent must be ₹0 or higher.");
  }

  const grossAnnualRentInr = Math.round(rent * 12);
  const effectiveAnnualRentInr = Math.round(rent * (12 - vacancy));
  const netAnnualIncomeInr = Math.round(effectiveAnnualRentInr - expenses);

  return {
    grossAnnualRentInr,
    effectiveAnnualRentInr,
    netAnnualIncomeInr,
    grossYieldPct: Number(((grossAnnualRentInr / price) * 100).toFixed(2)),
    netYieldPct: Number(((netAnnualIncomeInr / price) * 100).toFixed(2)),
  };
}

/**
 * Formats INR amounts accurately in Indian Lakh / Crore conventions.
 */
export function formatInrCompact(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "Price on Request";
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10_000_000) {
    const cr = abs / 10_000_000;
    return `${sign}₹${Number(cr.toFixed(2))} Cr`;
  }
  if (abs >= 100_000) {
    const lakh = abs / 100_000;
    return `${sign}₹${Number(lakh.toFixed(2))} Lakh`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export function formatInrFull(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "Unavailable";
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}
