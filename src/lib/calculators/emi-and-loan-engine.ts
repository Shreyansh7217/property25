/**
 * Pure Home Loan, Amortization, Prepayment, Affordability, Down Payment,
 * Loan Offer Comparison & Scenario Calculation Engine (UI-15 Phases 06–14, 26–29, 33)
 *
 * - Deterministic, pure functions with zero React or side-effect coupling.
 * - Full IEEE-754 precision maintained internally; final instalment adjustment guarantees closing balance = 0.
 * - Never fabricates bank interest rates, lender approvals, or floating-rate forecasts.
 */

import { formatMonthYearFromStart } from "./financial-formatters";

export type TenureUnit = "YEARS" | "MONTHS";

export interface DetailedEmiInput {
  loanPrincipalInr: number;
  annualInterestRatePct: number;
  tenureValue: number;
  tenureUnit: TenureUnit;
  startMonthIso?: string | null; // Optional YYYY-MM
}

export interface MonthlyAmortizationRow {
  monthNumber: number;
  periodLabel: string;
  yearNumber: number;
  openingBalanceInr: number;
  emiPaidInr: number;
  principalPaidInr: number;
  interestPaidInr: number;
  extraPrepaymentInr: number;
  closingBalanceInr: number;
}

export interface YearlyAmortizationRow {
  year: number;
  label: string;
  openingBalanceInr: number;
  principalPaidInr: number;
  interestPaidInr: number;
  extraPrepaymentInr: number;
  totalPaidInr: number;
  closingBalanceInr: number;
  months: MonthlyAmortizationRow[];
}

export interface DetailedEmiResult {
  monthlyEmiExact: number;
  monthlyEmiInr: number;
  principalAmountInr: number;
  totalInterestInr: number;
  totalRepaymentInr: number;
  totalMonths: number;
  principalSharePct: number;
  interestSharePct: number;
  finalPaymentAdjustmentInr: number;
  monthlySchedule: MonthlyAmortizationRow[];
  yearlySchedule: YearlyAmortizationRow[];
  assumptions: {
    compounding: "MONTHLY_REDUCING_BALANCE";
    rateBasis: "FIXED_NOMINAL_ANNUAL";
    explanation: string;
  };
}

export function computeRawMonthlyEmi(
  principal: number,
  annualRatePct: number,
  totalMonths: number
): number {
  if (totalMonths <= 0 || principal <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / totalMonths;
  // Numerically stable formulation: P * r / (1 - (1 + r)^(-n))
  const negPow = Math.pow(1 + r, -totalMonths);
  const denom = 1 - negPow;
  if (denom <= 0 || !Number.isFinite(denom)) {
    return principal / totalMonths;
  }
  return (principal * r) / denom;
}

export function calculateDetailedEmi(input: DetailedEmiInput): DetailedEmiResult {
  const P = Number(input.loanPrincipalInr);
  const annualRate = Number(input.annualInterestRatePct);
  const tenureVal = Number(input.tenureValue);

  if (!Number.isFinite(P) || P <= 0 || P > 10_000_000_000) {
    throw new Error("Loan principal must be between ₹1 and ₹1,000 Cr.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 40) {
    throw new Error("Annual interest rate must be between 0% and 40%.");
  }
  const totalMonths =
    input.tenureUnit === "YEARS" ? Math.round(tenureVal * 12) : Math.round(tenureVal);
  if (!Number.isFinite(totalMonths) || totalMonths < 1 || totalMonths > 480) {
    throw new Error("Loan tenure must be between 1 month and 480 months (40 years).");
  }

  const r = annualRate / 12 / 100;
  const emiExact = computeRawMonthlyEmi(P, annualRate, totalMonths);
  const monthlySchedule: MonthlyAmortizationRow[] = [];

  let balance = P;
  let totalInterestExact = 0;
  let totalPaidExact = 0;
  let finalPaymentExact = emiExact;

  for (let m = 1; m <= totalMonths; m++) {
    const opening = balance;
    const interest = r === 0 ? 0 : opening * r;
    const isFinal = m === totalMonths;

    let principalPaid: number;
    let payment: number;
    if (isFinal) {
      principalPaid = opening;
      payment = principalPaid + interest;
      finalPaymentExact = payment;
    } else {
      principalPaid = Math.min(opening, Math.max(0, emiExact - interest));
      payment = principalPaid + interest;
    }

    balance = isFinal ? 0 : Math.max(0, opening - principalPaid);
    totalInterestExact += interest;
    totalPaidExact += payment;

    monthlySchedule.push({
      monthNumber: m,
      periodLabel: formatMonthYearFromStart(input.startMonthIso, m - 1),
      yearNumber: Math.ceil(m / 12),
      openingBalanceInr: Math.round(opening),
      emiPaidInr: Math.round(payment),
      principalPaidInr: Math.round(principalPaid),
      interestPaidInr: Math.round(interest),
      extraPrepaymentInr: 0,
      closingBalanceInr: Math.round(balance),
    });
  }

  const yearlySchedule = aggregateMonthlyToYearly(monthlySchedule);
  const principalSharePct =
    totalPaidExact > 0 ? Math.round((P / totalPaidExact) * 1000) / 10 : 100;
  const interestSharePct = Math.max(0, Math.round((100 - principalSharePct) * 10) / 10);

  return {
    monthlyEmiExact: emiExact,
    monthlyEmiInr: Math.round(emiExact),
    principalAmountInr: Math.round(P),
    totalInterestInr: Math.round(totalInterestExact),
    totalRepaymentInr: Math.round(totalPaidExact),
    totalMonths,
    principalSharePct,
    interestSharePct,
    finalPaymentAdjustmentInr: Math.round(finalPaymentExact - emiExact),
    monthlySchedule,
    yearlySchedule,
    assumptions: {
      compounding: "MONTHLY_REDUCING_BALANCE",
      rateBasis: "FIXED_NOMINAL_ANNUAL",
      explanation:
        "Calculated using a fixed nominal annual interest rate compounded monthly on a reducing principal balance. Floating-rate repricing, reset spreads, lender fees, and insurance are not modeled.",
    },
  };
}

function aggregateMonthlyToYearly(
  monthlyRows: readonly MonthlyAmortizationRow[]
): YearlyAmortizationRow[] {
  const byYear = new Map<number, MonthlyAmortizationRow[]>();
  for (const row of monthlyRows) {
    const list = byYear.get(row.yearNumber) ?? [];
    list.push(row);
    byYear.set(row.yearNumber, list);
  }

  const yearly: YearlyAmortizationRow[] = [];
  for (const [year, rows] of byYear.entries()) {
    const first = rows[0]!;
    const last = rows[rows.length - 1]!;
    const principalPaid = rows.reduce((s, x) => s + x.principalPaidInr, 0);
    const interestPaid = rows.reduce((s, x) => s + x.interestPaidInr, 0);
    const extraPrepayment = rows.reduce((s, x) => s + x.extraPrepaymentInr, 0);
    const totalPaid = rows.reduce((s, x) => s + x.emiPaidInr + x.extraPrepaymentInr, 0);

    yearly.push({
      year,
      label: `Year ${year}`,
      openingBalanceInr: first.openingBalanceInr,
      principalPaidInr: principalPaid,
      interestPaidInr: interestPaid,
      extraPrepaymentInr: extraPrepayment,
      totalPaidInr: totalPaid,
      closingBalanceInr: last.closingBalanceInr,
      months: rows,
    });
  }
  return yearly;
}

// ---------------------------------------------------------------------------
// PHASE 11 — LOAN PREPAYMENT SCENARIO ENGINE
// ---------------------------------------------------------------------------

export type PrepaymentStrategy = "REDUCE_TENURE" | "REDUCE_EMI";

export interface PrepaymentScenarioInput {
  outstandingPrincipalInr: number;
  annualInterestRatePct: number;
  remainingMonths: number;
  oneTimePrepaymentInr: number;
  prepaymentMonth: number; // 1-based payment month when lump sum occurs
  recurringExtraMonthlyInr?: number;
  strategy: PrepaymentStrategy;
  startMonthIso?: string | null;
}

export interface PrepaymentScenarioResult {
  strategy: PrepaymentStrategy;
  original: {
    monthlyEmiInr: number;
    totalMonths: number;
    totalInterestInr: number;
    totalRepaymentInr: number;
    yearlySchedule: YearlyAmortizationRow[];
  };
  revised: {
    initialMonthlyEmiInr: number;
    revisedMonthlyEmiInr: number;
    totalMonths: number;
    totalPrepaymentPaidInr: number;
    totalInterestInr: number;
    totalRepaymentInr: number;
    yearlySchedule: YearlyAmortizationRow[];
  };
  estimatedInterestSavedInr: number;
  monthsSaved: number;
  monthlyEmiReductionInr: number;
  disclosure: string;
}

export function calculateLoanPrepayment(
  input: PrepaymentScenarioInput
): PrepaymentScenarioResult {
  const P = Number(input.outstandingPrincipalInr);
  const annualRate = Number(input.annualInterestRatePct);
  const remainingMonths = Math.round(Number(input.remainingMonths));
  const lumpSum = Math.max(0, Number(input.oneTimePrepaymentInr || 0));
  const recurring = Math.max(0, Number(input.recurringExtraMonthlyInr || 0));
  const prepayMonth = Math.max(1, Math.round(Number(input.prepaymentMonth || 1)));

  if (!Number.isFinite(P) || P <= 0 || P > 10_000_000_000) {
    throw new Error("Outstanding principal must be a positive amount.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 40) {
    throw new Error("Interest rate must be between 0% and 40%.");
  }
  if (!Number.isFinite(remainingMonths) || remainingMonths < 1 || remainingMonths > 480) {
    throw new Error("Remaining tenure must be between 1 and 480 months.");
  }
  if (prepayMonth > remainingMonths) {
    throw new Error("Prepayment month must fall within the remaining loan tenure.");
  }

  const baseline = calculateDetailedEmi({
    loanPrincipalInr: P,
    annualInterestRatePct: annualRate,
    tenureValue: remainingMonths,
    tenureUnit: "MONTHS",
    startMonthIso: input.startMonthIso,
  });

  const r = annualRate / 12 / 100;
  let currentEmi = baseline.monthlyEmiExact;
  let revisedPostPrepayEmi = currentEmi;
  let balance = P;
  let totalInterestExact = 0;
  let totalPaidExact = 0;
  let totalPrepayExact = 0;
  const revisedMonthly: MonthlyAmortizationRow[] = [];

  for (let m = 1; m <= remainingMonths; m++) {
    if (balance <= 0.01) break;

    const opening = balance;
    const interest = r === 0 ? 0 : opening * r;
    const isFinalScheduledMonth = m === remainingMonths;

    let scheduledPrincipal: number;
    let emiPaid: number;

    if (isFinalScheduledMonth || opening + interest <= currentEmi) {
      scheduledPrincipal = opening;
      emiPaid = scheduledPrincipal + interest;
    } else {
      scheduledPrincipal = Math.min(opening, Math.max(0, currentEmi - interest));
      emiPaid = scheduledPrincipal + interest;
    }

    balance = Math.max(0, opening - scheduledPrincipal);

    let extraThisMonth = 0;
    if (m === prepayMonth && lumpSum > 0 && balance > 0) {
      const applied = Math.min(balance, lumpSum);
      balance = Math.max(0, balance - applied);
      extraThisMonth += applied;
    }

    if (recurring > 0 && m >= prepayMonth && balance > 0) {
      const appliedRec = Math.min(balance, recurring);
      balance = Math.max(0, balance - appliedRec);
      extraThisMonth += appliedRec;
    }

    if (balance < 0.01) {
      balance = 0;
    }

    totalInterestExact += interest;
    totalPaidExact += emiPaid + extraThisMonth;
    totalPrepayExact += extraThisMonth;

    revisedMonthly.push({
      monthNumber: m,
      periodLabel: formatMonthYearFromStart(input.startMonthIso, m - 1),
      yearNumber: Math.ceil(m / 12),
      openingBalanceInr: Math.round(opening),
      emiPaidInr: Math.round(emiPaid),
      principalPaidInr: Math.round(scheduledPrincipal),
      interestPaidInr: Math.round(interest),
      extraPrepaymentInr: Math.round(extraThisMonth),
      closingBalanceInr: Math.round(balance),
    });

    // Recalculate EMI if strategy is REDUCE_EMI and remaining months > 0
    if (
      input.strategy === "REDUCE_EMI" &&
      balance > 0 &&
      extraThisMonth > 0 &&
      m < remainingMonths
    ) {
      const rem = remainingMonths - m;
      currentEmi = computeRawMonthlyEmi(balance, annualRate, rem);
      revisedPostPrepayEmi = currentEmi;
    }
  }

  const revisedYearly = aggregateMonthlyToYearly(revisedMonthly);
  const revisedTotalMonths = revisedMonthly.length;
  const interestSaved = Math.max(0, Math.round(baseline.totalInterestInr - totalInterestExact));
  const monthsSaved = Math.max(0, remainingMonths - revisedTotalMonths);
  const emiReduction =
    input.strategy === "REDUCE_EMI"
      ? Math.max(0, Math.round(baseline.monthlyEmiExact - revisedPostPrepayEmi))
      : 0;

  return {
    strategy: input.strategy,
    original: {
      monthlyEmiInr: baseline.monthlyEmiInr,
      totalMonths: baseline.totalMonths,
      totalInterestInr: baseline.totalInterestInr,
      totalRepaymentInr: baseline.totalRepaymentInr,
      yearlySchedule: baseline.yearlySchedule,
    },
    revised: {
      initialMonthlyEmiInr: baseline.monthlyEmiInr,
      revisedMonthlyEmiInr: Math.round(revisedPostPrepayEmi),
      totalMonths: revisedTotalMonths,
      totalPrepaymentPaidInr: Math.round(totalPrepayExact),
      totalInterestInr: Math.round(totalInterestExact),
      totalRepaymentInr: Math.round(totalPaidExact),
      yearlySchedule: revisedYearly,
    },
    estimatedInterestSavedInr: interestSaved,
    monthsSaved,
    monthlyEmiReductionInr: emiReduction,
    disclosure:
      "Simulation assumes a constant interest rate and direct principal reduction on the specified prepayment month with zero prepayment penalty. Verify lender-specific part-prepayment rules, minimum thresholds, and fixed-rate foreclosure charges before transacting.",
  };
}

// ---------------------------------------------------------------------------
// PHASES 12 & 13 — PROPERTY AFFORDABILITY PLANNER
// ---------------------------------------------------------------------------

export type IncomeBasisType = "TAKE_HOME" | "GROSS";

export interface DetailedAffordabilityInput {
  monthlyHouseholdIncomeInr: number;
  incomeBasis: IncomeBasisType;
  existingMonthlyDebtEmisInr: number;
  otherFixedMonthlyExpensesInr?: number;
  availableDownPaymentInr: number;
  indicativeInterestRatePct: number;
  tenureYears: number;
  comfortableRatioPct: number; // User-adjustable ratio (10% - 70%)
  customComfortableEmiOverrideInr?: number | null;
}

export interface DetailedAffordabilityResult {
  illustrativeAffordableEmiInr: number;
  illustrativeLoanCapacityInr: number;
  availableDownPaymentInr: number;
  indicativePropertyBudgetInr: number;
  downPaymentSharePct: number;
  ratioDefinition: {
    appliedHousingPlusDebtRatioPct: number;
    numeratorLabel: string;
    denominatorLabel: string;
    incomeBasisLabel: string;
    totalDebtObligationsInr: number;
    remainingMonthlyBufferInr: number;
  };
  disclaimer: string;
}

export function calculateDetailedAffordability(
  input: DetailedAffordabilityInput
): DetailedAffordabilityResult {
  const income = Number(input.monthlyHouseholdIncomeInr);
  const existingEmis = Number(input.existingMonthlyDebtEmisInr);
  const otherFixed = Math.max(0, Number(input.otherFixedMonthlyExpensesInr || 0));
  const downPayment = Number(input.availableDownPaymentInr);
  const rate = Number(input.indicativeInterestRatePct);
  const years = Number(input.tenureYears);
  const ratioPct = Number(input.comfortableRatioPct);

  if (!Number.isFinite(income) || income <= 0) {
    throw new Error("Monthly household income must be greater than zero.");
  }
  if (!Number.isFinite(existingEmis) || existingEmis < 0) {
    throw new Error("Existing monthly debt EMIs cannot be negative.");
  }
  if (!Number.isFinite(downPayment) || downPayment < 0) {
    throw new Error("Available down payment cannot be negative.");
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 40) {
    throw new Error("Indicative interest rate must be between 0% and 40%.");
  }
  if (!Number.isFinite(years) || years < 1 || years > 40) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }
  if (!Number.isFinite(ratioPct) || ratioPct < 10 || ratioPct > 70) {
    throw new Error("Comfortable obligation ratio must be between 10% and 70%.");
  }

  const maxTotalDebtCap = (income * ratioPct) / 100;
  const formulaEmi = Math.max(0, maxTotalDebtCap - existingEmis);
  const disposableCap = Math.max(0, income - existingEmis - otherFixed);

  const chosenEmi =
    input.customComfortableEmiOverrideInr !== null &&
    input.customComfortableEmiOverrideInr !== undefined &&
    Number.isFinite(input.customComfortableEmiOverrideInr) &&
    input.customComfortableEmiOverrideInr >= 0
      ? Math.min(input.customComfortableEmiOverrideInr, disposableCap)
      : Math.min(formulaEmi, disposableCap);

  const n = Math.round(years * 12);
  const r = rate / 12 / 100;

  let loanCapacity: number;
  if (chosenEmi <= 0) {
    loanCapacity = 0;
  } else if (r === 0) {
    loanCapacity = chosenEmi * n;
  } else {
    const negPow = Math.pow(1 + r, -n);
    loanCapacity = (chosenEmi * (1 - negPow)) / r;
  }

  const budget = loanCapacity + downPayment;
  const totalDebtObligations = existingEmis + chosenEmi;
  const appliedRatio =
    income > 0 ? Math.round((totalDebtObligations / income) * 1000) / 10 : 0;
  const downPaymentSharePct =
    budget > 0 ? Math.round((downPayment / budget) * 1000) / 10 : 0;

  const incomeBasisLabel =
    input.incomeBasis === "GROSS" ? "Monthly Gross Household Income" : "Monthly Take-Home Income";

  return {
    illustrativeAffordableEmiInr: Math.round(chosenEmi),
    illustrativeLoanCapacityInr: Math.round(loanCapacity),
    availableDownPaymentInr: Math.round(downPayment),
    indicativePropertyBudgetInr: Math.round(budget),
    downPaymentSharePct,
    ratioDefinition: {
      appliedHousingPlusDebtRatioPct: appliedRatio,
      numeratorLabel: "Proposed Home EMI + Existing Monthly Debt EMIs",
      denominatorLabel: incomeBasisLabel,
      incomeBasisLabel,
      totalDebtObligationsInr: Math.round(totalDebtObligations),
      remainingMonthlyBufferInr: Math.max(
        0,
        Math.round(income - totalDebtObligations - otherFixed)
      ),
    },
    disclaimer:
      "Educational estimate only — not a home loan approval or lender eligibility commitment. Actual sanction depends on credit bureau history, verified income documentation, borrower age, property legal/technical valuation, LTV norms, and lender policy. Stamp duty, registration, GST, and brokerage should be budgeted separately.",
  };
}

// ---------------------------------------------------------------------------
// PHASE 14 — DOWN PAYMENT PLANNER
// ---------------------------------------------------------------------------

export interface DownPaymentPlanInput {
  propertyPriceInr: number;
  downPaymentMode: "PERCENT" | "AMOUNT";
  downPaymentValue: number; // % (0-100) or INR (0-propertyPrice)
  annualInterestRatePct: number;
  tenureYears: number;
}

export interface DownPaymentPlanResult {
  propertyPriceInr: number;
  downPaymentInr: number;
  downPaymentPct: number;
  remainingPropertyPriceInr: number;
  illustrativeLoanPrincipalInr: number;
  loanToValuePct: number;
  monthlyEmiInr: number;
  totalInterestInr: number;
  totalLoanRepaymentInr: number;
  totalCombinedOutlayInr: number;
  ltvNotice: string;
}

export function calculateDownPaymentPlan(
  input: DownPaymentPlanInput
): DownPaymentPlanResult {
  const price = Number(input.propertyPriceInr);
  const dpVal = Number(input.downPaymentValue);
  const rate = Number(input.annualInterestRatePct);
  const years = Number(input.tenureYears);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property price must be greater than zero.");
  }
  if (!Number.isFinite(dpVal) || dpVal < 0) {
    throw new Error("Down payment cannot be negative.");
  }

  let downPaymentInr: number;
  if (input.downPaymentMode === "PERCENT") {
    if (dpVal > 100) {
      throw new Error("Down payment percentage cannot exceed 100%.");
    }
    downPaymentInr = (price * dpVal) / 100;
  } else {
    if (dpVal > price) {
      throw new Error("Down payment amount cannot exceed the property price.");
    }
    downPaymentInr = dpVal;
  }

  const loanPrincipal = Math.max(0, price - downPaymentInr);
  const dpPct = Math.round((downPaymentInr / price) * 1000) / 10;
  const ltvPct = Math.round((loanPrincipal / price) * 1000) / 10;

  let monthlyEmiInr = 0;
  let totalInterestInr = 0;
  let totalLoanRepaymentInr = 0;

  if (loanPrincipal > 0) {
    const emi = calculateDetailedEmi({
      loanPrincipalInr: loanPrincipal,
      annualInterestRatePct: rate,
      tenureValue: years,
      tenureUnit: "YEARS",
    });
    monthlyEmiInr = emi.monthlyEmiInr;
    totalInterestInr = emi.totalInterestInr;
    totalLoanRepaymentInr = emi.totalRepaymentInr;
  }

  return {
    propertyPriceInr: Math.round(price),
    downPaymentInr: Math.round(downPaymentInr),
    downPaymentPct: dpPct,
    remainingPropertyPriceInr: Math.round(loanPrincipal),
    illustrativeLoanPrincipalInr: Math.round(loanPrincipal),
    loanToValuePct: ltvPct,
    monthlyEmiInr,
    totalInterestInr,
    totalLoanRepaymentInr,
    totalCombinedOutlayInr: Math.round(downPaymentInr + totalLoanRepaymentInr),
    ltvNotice:
      "Loan financing depends on RBI/lender Loan-to-Value (LTV) limits, borrower creditworthiness, and collateral valuation. Stamp duty, registration, GST, and brokerage are excluded from down payment and must be funded separately.",
  };
}

// ---------------------------------------------------------------------------
// PHASES 26–28 — MANUAL HOME LOAN OFFER COMPARISON
// ---------------------------------------------------------------------------

export type LoanRateType = "FIXED" | "FLOATING";

export interface ManualLoanOfferInput {
  id: string;
  label: string;
  principalInr: number;
  annualInterestRatePct: number;
  rateType: LoanRateType;
  tenureYears: number;
  processingFeeType: "PERCENT" | "FLAT";
  processingFeeValue: number;
  otherUpfrontChargesInr: number;
  notes?: string;
}

export interface EvaluatedLoanOffer {
  id: string;
  label: string;
  sourceType: "USER_ENTERED";
  principalInr: number;
  annualInterestRatePct: number;
  rateType: LoanRateType;
  tenureYears: number;
  totalMonths: number;
  monthlyEmiInr: number;
  totalInterestInr: number;
  totalScheduledRepaymentInr: number;
  processingFeeInr: number;
  otherUpfrontChargesInr: number;
  totalUpfrontChargesInr: number;
  comparableTotalCostInr: number;
  floatingSensitivity: {
    plusHalfPctEmiInr: number;
    plusOnePctEmiInr: number;
    minusHalfPctEmiInr: number;
  } | null;
  notes: string;
}

export interface LoanComparisonResult {
  offers: EvaluatedLoanOffer[];
  lowestEmiOfferId: string | null;
  lowestTotalCostOfferId: string | null;
  tradeOffHighlight: string | null;
  disclaimer: string;
}

export function compareHomeLoanOffers(
  inputs: readonly ManualLoanOfferInput[]
): LoanComparisonResult {
  if (inputs.length < 2 || inputs.length > 4) {
    throw new Error("Provide between 2 and 4 manually entered loan offers to compare.");
  }

  const offers: EvaluatedLoanOffer[] = inputs.map((offer) => {
    const P = Number(offer.principalInr);
    const rate = Number(offer.annualInterestRatePct);
    const years = Number(offer.tenureYears);
    const procVal = Math.max(0, Number(offer.processingFeeValue || 0));
    const otherCharges = Math.max(0, Number(offer.otherUpfrontChargesInr || 0));

    const emiRes = calculateDetailedEmi({
      loanPrincipalInr: P,
      annualInterestRatePct: rate,
      tenureValue: years,
      tenureUnit: "YEARS",
    });

    const processingFeeInr =
      offer.processingFeeType === "PERCENT"
        ? Math.round((P * procVal) / 100)
        : Math.round(procVal);
    const totalUpfrontChargesInr = processingFeeInr + Math.round(otherCharges);

    const floatingSensitivity =
      offer.rateType === "FLOATING"
        ? {
            plusHalfPctEmiInr: Math.round(
              computeRawMonthlyEmi(P, Math.min(40, rate + 0.5), emiRes.totalMonths)
            ),
            plusOnePctEmiInr: Math.round(
              computeRawMonthlyEmi(P, Math.min(40, rate + 1.0), emiRes.totalMonths)
            ),
            minusHalfPctEmiInr: Math.round(
              computeRawMonthlyEmi(P, Math.max(0, rate - 0.5), emiRes.totalMonths)
            ),
          }
        : null;

    return {
      id: offer.id,
      label: offer.label.trim() || "Manual Offer",
      sourceType: "USER_ENTERED",
      principalInr: Math.round(P),
      annualInterestRatePct: rate,
      rateType: offer.rateType,
      tenureYears: years,
      totalMonths: emiRes.totalMonths,
      monthlyEmiInr: emiRes.monthlyEmiInr,
      totalInterestInr: emiRes.totalInterestInr,
      totalScheduledRepaymentInr: emiRes.totalRepaymentInr,
      processingFeeInr,
      otherUpfrontChargesInr: Math.round(otherCharges),
      totalUpfrontChargesInr,
      comparableTotalCostInr: emiRes.totalRepaymentInr + totalUpfrontChargesInr,
      floatingSensitivity,
      notes: offer.notes?.trim() ?? "",
    };
  });

  const sortedByEmi = [...offers].sort((a, b) => a.monthlyEmiInr - b.monthlyEmiInr);
  const sortedByTotal = [...offers].sort(
    (a, b) => a.comparableTotalCostInr - b.comparableTotalCostInr
  );

  const lowestEmi = sortedByEmi[0] ?? null;
  const lowestTotal = sortedByTotal[0] ?? null;

  let tradeOffHighlight: string | null = null;
  if (lowestEmi && lowestTotal && lowestEmi.id !== lowestTotal.id) {
    const costDiff = lowestEmi.comparableTotalCostInr - lowestTotal.comparableTotalCostInr;
    tradeOffHighlight = `"${lowestEmi.label}" has a lower monthly EMI, but "${lowestTotal.label}" has a lower estimated total cost by ₹${costDiff.toLocaleString("en-IN")} under your entered assumptions. A longer tenure can reduce EMI while increasing total interest paid.`;
  }

  return {
    offers,
    lowestEmiOfferId: lowestEmi?.id ?? null,
    lowestTotalCostOfferId: lowestTotal?.id ?? null,
    tradeOffHighlight,
    disclaimer:
      "All offers shown are manually entered by you for educational comparison — not live bank quotations or pre-approved lender terms. Comparable Total Cost sums scheduled principal, scheduled interest at the entered constant rate, and entered upfront fees; it is not an official APR. Floating-rate loans fluctuate with external benchmark resets.",
  };
}
