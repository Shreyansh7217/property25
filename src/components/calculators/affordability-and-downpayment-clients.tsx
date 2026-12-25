"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Home, Wallet } from "lucide-react";
import {
  AssumptionDisclosure,
  CalculationErrorState,
  CalculatorActionBar,
  CalculatorResetButton,
  CalculatorResultHero,
  CalculatorShell,
  HowThisWorksSection,
  NumericFieldWithSlider,
  type PropertyPrefillContext,
} from "@/components/calculators/calculator-primitives";
import {
  FinancialDonutChart,
  HorizontalComparisonBars,
  P25_CHART_COLORS,
} from "@/components/calculators/financial-charts";
import {
  calculateDetailedAffordability,
  calculateDownPaymentPlan,
  type IncomeBasisType,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  formatIndianCompactInr,
  formatInrExact,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";

// ---------------------------------------------------------------------------
// PROPERTY AFFORDABILITY PLANNER
// ---------------------------------------------------------------------------

const DEF_AFF_INCOME = "200000";
const DEF_AFF_EXISTING = "15000";
const DEF_AFF_OTHER_EXP = "0";
const DEF_AFF_DP = "2500000";
const DEF_AFF_RATE = "8.5";
const DEF_AFF_TENURE = "20";
const DEF_AFF_RATIO = "45";

const INCOME_PRESETS = [
  { label: "₹1 L", value: "100000" },
  { label: "₹2 L", value: "200000" },
  { label: "₹3 L", value: "300000" },
  { label: "₹5 L", value: "500000" },
] as const;

const DP_PRESETS = [
  { label: "₹10 L", value: "1000000" },
  { label: "₹25 L", value: "2500000" },
  { label: "₹50 L", value: "5000000" },
  { label: "₹1 Cr", value: "10000000" },
] as const;

export function AffordabilityCalculatorClient() {
  const [incomeRaw, setIncomeRaw] = React.useState(DEF_AFF_INCOME);
  const [incomeBasis, setIncomeBasis] = React.useState<IncomeBasisType>("TAKE_HOME");
  const [existingRaw, setExistingRaw] = React.useState(DEF_AFF_EXISTING);
  const [otherFixedRaw, setOtherFixedRaw] = React.useState(DEF_AFF_OTHER_EXP);
  const [downPaymentRaw, setDownPaymentRaw] = React.useState(DEF_AFF_DP);
  const [rateRaw, setRateRaw] = React.useState(DEF_AFF_RATE);
  const [tenureRaw, setTenureRaw] = React.useState(DEF_AFF_TENURE);
  const [ratioRaw, setRatioRaw] = React.useState(DEF_AFF_RATIO);
  const [customEmiRaw, setCustomEmiRaw] = React.useState("");

  const pIncome = React.useMemo(
    () =>
      parseValidatedNumber(incomeRaw, {
        label: "Monthly Household Income",
        min: 10_000,
        max: 100_000_000,
        allowZero: false,
      }),
    [incomeRaw]
  );
  const pExisting = React.useMemo(
    () =>
      parseValidatedNumber(existingRaw, {
        label: "Existing Monthly Debt EMIs",
        min: 0,
        max: 50_000_000,
        required: false,
      }),
    [existingRaw]
  );
  const pOtherFixed = React.useMemo(
    () =>
      parseValidatedNumber(otherFixedRaw, {
        label: "Other Fixed Monthly Expenses",
        min: 0,
        max: 50_000_000,
        required: false,
      }),
    [otherFixedRaw]
  );
  const pDownPayment = React.useMemo(
    () =>
      parseValidatedNumber(downPaymentRaw, {
        label: "Available Down Payment",
        min: 0,
        max: 5_000_000_000,
        required: false,
      }),
    [downPaymentRaw]
  );
  const pRate = React.useMemo(
    () =>
      parseValidatedNumber(rateRaw, {
        label: "Indicative Interest Rate",
        min: 0,
        max: 40,
        maxDecimals: 3,
      }),
    [rateRaw]
  );
  const pTenure = React.useMemo(
    () =>
      parseValidatedNumber(tenureRaw, {
        label: "Loan Tenure (Years)",
        min: 1,
        max: 40,
        integerOnly: true,
        allowZero: false,
      }),
    [tenureRaw]
  );
  const pRatio = React.useMemo(
    () =>
      parseValidatedNumber(ratioRaw, {
        label: "Comfortable Debt Ratio",
        min: 10,
        max: 70,
        maxDecimals: 1,
      }),
    [ratioRaw]
  );
  const pCustomEmi = React.useMemo(
    () =>
      customEmiRaw.trim() === ""
        ? { valid: true, value: null, error: null }
        : parseValidatedNumber(customEmiRaw, {
            label: "Custom Comfortable Monthly EMI",
            min: 0,
            max: 50_000_000,
          }),
    [customEmiRaw]
  );

  const errors = [
    pIncome.error,
    pExisting.error,
    pOtherFixed.error,
    pDownPayment.error,
    pRate.error,
    pTenure.error,
    pRatio.error,
    pCustomEmi.error,
  ].filter((e): e is string => Boolean(e));

  const result = React.useMemo(() => {
    if (
      errors.length > 0 ||
      !pIncome.value ||
      pExisting.value === null ||
      pDownPayment.value === null ||
      pRate.value === null ||
      !pTenure.value ||
      !pRatio.value
    ) {
      return null;
    }
    try {
      return calculateDetailedAffordability({
        monthlyHouseholdIncomeInr: pIncome.value,
        incomeBasis,
        existingMonthlyDebtEmisInr: pExisting.value,
        otherFixedMonthlyExpensesInr: pOtherFixed.value ?? 0,
        availableDownPaymentInr: pDownPayment.value,
        indicativeInterestRatePct: pRate.value,
        tenureYears: pTenure.value,
        comfortableRatioPct: pRatio.value,
        customComfortableEmiOverrideInr: pCustomEmi.value,
      });
    } catch {
      return null;
    }
  }, [
    errors.length,
    pIncome.value,
    incomeBasis,
    pExisting.value,
    pOtherFixed.value,
    pDownPayment.value,
    pRate.value,
    pTenure.value,
    pRatio.value,
    pCustomEmi.value,
  ]);

  const handleReset = () => {
    setIncomeRaw(DEF_AFF_INCOME);
    setIncomeBasis("TAKE_HOME");
    setExistingRaw(DEF_AFF_EXISTING);
    setOtherFixedRaw(DEF_AFF_OTHER_EXP);
    setDownPaymentRaw(DEF_AFF_DP);
    setRateRaw(DEF_AFF_RATE);
    setTenureRaw(DEF_AFF_TENURE);
    setRatioRaw(DEF_AFF_RATIO);
    setCustomEmiRaw("");
  };

  const summaryText = result
    ? `property25 — Property Affordability Estimate (Educational Only)\nIndicative Property Budget: ${formatInrExact(result.indicativePropertyBudgetInr)} (${formatIndianCompactInr(result.indicativePropertyBudgetInr)})\nIllustrative Loan Capacity: ${formatInrExact(result.illustrativeLoanCapacityInr)}\nAvailable Down Payment: ${formatInrExact(result.availableDownPaymentInr)}\nIllustrative Affordable Monthly EMI: ${formatInrExact(result.illustrativeAffordableEmiInr)}\nApplied Debt Ratio: ${result.ratioDefinition.appliedHousingPlusDebtRatioPct}% of ${result.ratioDefinition.incomeBasisLabel}`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/affordability-calculator"
      badge="Budget Planning"
      badgeIcon={<Home className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />}
      breadcrumbLabel="Affordability Planner"
      title="Property Affordability & Budget Planner"
      description="Estimate an indicative property price range from your monthly household income, existing EMIs, down payment, and self-selected comfortable repayment ratio."
      workspaceLayout="balanced"
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Income &amp; Comfort Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Calculated locally in your browser — never uploaded
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                Income Basis
              </span>
              <div
                role="group"
                aria-label="Income basis"
                className="inline-flex rounded-[10px] border border-border bg-section p-0.5"
              >
                {(
                  [
                    { value: "TAKE_HOME", label: "Take-Home" },
                    { value: "GROSS", label: "Gross" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={incomeBasis === opt.value}
                    onClick={() => setIncomeBasis(opt.value)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      incomeBasis === opt.value
                        ? "bg-primary text-white shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <NumericFieldWithSlider
              id="aff-income"
              label="Monthly Household Income"
              rawValue={incomeRaw}
              onRawChange={setIncomeRaw}
              numericValue={pIncome.value}
              prefix="₹"
              sliderMin={30_000}
              sliderMax={1_500_000}
              sliderStep={5_000}
              sliderMinLabel="₹30,000"
              sliderMaxLabel="₹15 Lakh"
              compactDisplayMode="INR_COMPACT"
              error={pIncome.error}
              presets={INCOME_PRESETS}
            />
          </div>

          <NumericFieldWithSlider
            id="aff-existing"
            label="Existing Monthly Debt EMIs"
            rawValue={existingRaw}
            onRawChange={setExistingRaw}
            numericValue={pExisting.value}
            prefix="₹"
            sliderMin={0}
            sliderMax={300_000}
            sliderStep={1_000}
            sliderMinLabel="₹0"
            sliderMaxLabel="₹3 Lakh"
            compactDisplayMode="INR_COMPACT"
            error={pExisting.error}
            helperText="Car loans, personal loans, education loans, or active credit card EMIs."
          />

          <NumericFieldWithSlider
            id="aff-down-payment"
            label="Available Down Payment"
            rawValue={downPaymentRaw}
            onRawChange={setDownPaymentRaw}
            numericValue={pDownPayment.value}
            prefix="₹"
            sliderMin={0}
            sliderMax={50_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹0"
            sliderMaxLabel="₹5 Cr"
            compactDisplayMode="INR_COMPACT"
            error={pDownPayment.error}
            presets={DP_PRESETS}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumericFieldWithSlider
              id="aff-rate"
              label="Indicative Rate (% p.a.)"
              rawValue={rateRaw}
              onRawChange={setRateRaw}
              numericValue={pRate.value}
              suffix="%"
              sliderMin={6}
              sliderMax={16}
              sliderStep={0.05}
              sliderMinLabel="6%"
              sliderMaxLabel="16%"
              compactDisplayMode="PERCENT"
              error={pRate.error}
            />
            <NumericFieldWithSlider
              id="aff-tenure"
              label="Loan Tenure (Years)"
              rawValue={tenureRaw}
              onRawChange={setTenureRaw}
              numericValue={pTenure.value}
              suffix="Yrs"
              sliderMin={5}
              sliderMax={30}
              sliderStep={1}
              sliderMinLabel="5 Yrs"
              sliderMaxLabel="30 Yrs"
              error={pTenure.error}
            />
          </div>

          <NumericFieldWithSlider
            id="aff-ratio"
            label="Comfortable Housing + Debt Ratio"
            rawValue={ratioRaw}
            onRawChange={setRatioRaw}
            numericValue={pRatio.value}
            suffix="%"
            sliderMin={20}
            sliderMax={65}
            sliderStep={1}
            sliderMinLabel="20% (Conservative)"
            sliderMaxLabel="65% (Stretched)"
            compactDisplayMode="PERCENT"
            error={pRatio.error}
            helperText="Editable planning assumption — not a universal lender approval threshold."
          />

          {/* Optional Advanced Comfort Overrides */}
          <details className="rounded-xl border border-border bg-warm/35 p-3.5">
            <summary className="cursor-pointer text-xs font-semibold text-foreground">
              Optional: Other Fixed Expenses or Custom Monthly EMI Cap
            </summary>
            <div className="mt-4 space-y-4">
              <NumericFieldWithSlider
                id="aff-other-fixed"
                label="Other Fixed Monthly Household Expenses"
                rawValue={otherFixedRaw}
                onRawChange={setOtherFixedRaw}
                numericValue={pOtherFixed.value}
                prefix="₹"
                sliderMin={0}
                sliderMax={300_000}
                sliderStep={2_500}
                sliderMinLabel="₹0"
                sliderMaxLabel="₹3 Lakh"
                compactDisplayMode="INR_COMPACT"
                showSlider={false}
                error={pOtherFixed.error}
                helperText="School fees, medical, insurance, or rent commitments."
              />
              <NumericFieldWithSlider
                id="aff-custom-emi"
                label="Manual Comfortable Monthly EMI Cap (Optional)"
                rawValue={customEmiRaw}
                onRawChange={setCustomEmiRaw}
                numericValue={pCustomEmi.value}
                prefix="₹"
                sliderMin={0}
                sliderMax={500_000}
                sliderStep={5_000}
                sliderMinLabel="₹0"
                sliderMaxLabel="₹5 Lakh"
                compactDisplayMode="INR_COMPACT"
                showSlider={false}
                error={pCustomEmi.error}
                helperText="Leave blank to use your comfortable ratio above, or enter an explicit monthly cap."
              />
            </div>
          </details>
        </div>
      }
      resultsSlot={
        result ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <CalculatorResultHero
              eyebrow="Indicative Property Budget (Planning Estimate)"
              value={formatIndianCompactInr(result.indicativePropertyBudgetInr)}
              valueTestId="affordability-max-budget"
              badge="Planning Estimate"
              subtitle={
                <>
                  Exact figure:{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    {formatInrExact(result.indicativePropertyBudgetInr)}
                  </strong>{" "}
                  (excludes stamp duty, registration &amp; brokerage)
                </>
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated Monthly EMI
                </p>
                <p className="mt-1 font-display text-base font-bold text-foreground tabular-nums">
                  {formatInrExact(result.illustrativeAffordableEmiInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Per month</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated Loan Amount
                </p>
                <p className="mt-1 font-display text-base font-bold text-primary tabular-nums">
                  {formatIndianCompactInr(result.illustrativeLoanCapacityInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {formatInrExact(result.illustrativeLoanCapacityInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-warm/45 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Down Payment Share
                </p>
                <p className="mt-1 font-display text-base font-bold text-slate-blue-700 tabular-nums">
                  {result.downPaymentSharePct}%
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {formatIndianCompactInr(result.availableDownPaymentInr)} upfront
                </p>
              </div>
            </div>

            <FinancialDonutChart
              title="Indicative Property Budget Composition"
              centerLabel="Est. Budget"
              centerValue={formatIndianCompactInr(result.indicativePropertyBudgetInr)}
              segments={[
                {
                  label: "Illustrative Home Loan",
                  value: result.illustrativeLoanCapacityInr,
                  color: P25_CHART_COLORS.primary,
                  sublabel: `${pTenure.value} yrs @ ${pRate.value}% p.a.`,
                },
                {
                  label: "Available Down Payment",
                  value: result.availableDownPaymentInr,
                  color: P25_CHART_COLORS.secondary,
                  sublabel: "Own upfront equity",
                },
              ]}
            />

            {/* Transparent Debt Ratio Definition Box */}
            <div className="rounded-xl border border-border bg-warm/35 p-4 text-xs">
              <p className="font-semibold text-foreground">
                Transparent Obligation Ratio:{" "}
                <span className="text-primary tabular-nums">
                  {result.ratioDefinition.appliedHousingPlusDebtRatioPct}%
                </span>
              </p>
              <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Numerator</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {result.ratioDefinition.numeratorLabel} (
                    {formatInrExact(result.ratioDefinition.totalDebtObligationsInr)})
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Denominator</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {result.ratioDefinition.denominatorLabel} (
                    {formatInrExact(pIncome.value ?? 0)})
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-[11.5px] text-muted-foreground">
                Estimated remaining monthly income buffer after EMIs &amp; entered fixed
                expenses:{" "}
                <strong className="font-semibold text-foreground tabular-nums">
                  {formatInrExact(result.ratioDefinition.remainingMonthlyBufferInr)}
                </strong>
              </p>
            </div>

            {/* Canonical Property Discovery Action mapped directly to /properties?purpose=buy&maxPrice=... */}
            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <Link
                href={`/properties?purpose=buy&maxPrice=${Math.round(result.indicativePropertyBudgetInr)}`}
                data-testid="affordability-search-cta"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>
                  Explore Properties up to{" "}
                  {formatIndianCompactInr(result.indicativePropertyBudgetInr)}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={`/resources/buying-cost-calculator?price=${Math.round(result.indicativePropertyBudgetInr)}`}
                className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
              >
                <span>Estimate Total Buying Cost</span>
              </Link>
            </div>

            <AssumptionDisclosure title="Not a Loan Approval Guarantee" tone="amber">
              <p>{result.disclaimer}</p>
            </AssumptionDisclosure>

            {/* Privacy-First Action Bar: NO personal income/debt in shareable URL! */}
            <CalculatorActionBar
              summaryText={summaryText}
              allowShareLink={false}
              sharePrivacyNote="Privacy protection: Personal income and existing debt inputs are never encoded into shareable URLs or transmitted to servers."
            />
          </div>
        ) : (
          <CalculationErrorState messages={errors} onReset={handleReset} />
        )
      }
    >
      <HowThisWorksSection
        heading="How Affordability Estimation Works"
        items={[
          {
            title: "Reverse EMI Loan Capacity",
            body: "Once your comfortable monthly housing EMI is derived (after subtracting existing EMIs), the calculator applies the exact inverse reducing-balance EMI formula P = EMI × (1 − (1 + r)^−n) / r to find the matching loan principal.",
          },
          {
            title: "User-Controlled Debt Ratio",
            body: "Rather than claiming a single universal bank approval ratio, you control both the income basis (Take-Home vs Gross) and your preferred maximum debt ratio.",
          },
          {
            title: "Budget Separately for Statutory Costs",
            body: "Stamp duty, registration charges, GST (for under-construction units), interior work, and brokerage are not financed by standard home loans and should be planned using the Buying Cost Calculator.",
          },
        ]}
        limitationNote="Affordability projections are purely educational and do not represent credit underwriting or loan pre-approval from any bank or housing finance company."
      />
    </CalculatorShell>
  );
}

// ---------------------------------------------------------------------------
// INTERACTIVE DOWN PAYMENT & LTV PLANNER
// ---------------------------------------------------------------------------

const DEF_DP_PRICE = "10000000";
const DEF_DP_PCT = "20";
const DEF_DP_RATE = "8.5";
const DEF_DP_TENURE = "20";

export function DownPaymentCalculatorClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const prefillPrice =
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? Math.round(initialPrefill.priceInr)
      : null;

  const [priceRaw, setPriceRaw] = React.useState(
    prefillPrice ? String(prefillPrice) : DEF_DP_PRICE
  );
  const [dpMode, setDpMode] = React.useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [dpRaw, setDpRaw] = React.useState(DEF_DP_PCT);
  const [rateRaw, setRateRaw] = React.useState(DEF_DP_RATE);
  const [tenureRaw, setTenureRaw] = React.useState(DEF_DP_TENURE);

  const pPrice = React.useMemo(
    () =>
      parseValidatedNumber(priceRaw, {
        label: "Property Price",
        min: 100_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [priceRaw]
  );

  const pDp = React.useMemo(
    () =>
      parseValidatedNumber(dpRaw, {
        label: dpMode === "PERCENT" ? "Down Payment (%)" : "Down Payment Amount",
        min: 0,
        max: dpMode === "PERCENT" ? 100 : pPrice.value ?? 10_000_000_000,
        maxDecimals: dpMode === "PERCENT" ? 2 : 0,
      }),
    [dpRaw, dpMode, pPrice.value]
  );

  const pRate = React.useMemo(
    () =>
      parseValidatedNumber(rateRaw, {
        label: "Illustrative Interest Rate",
        min: 0,
        max: 40,
        maxDecimals: 3,
      }),
    [rateRaw]
  );

  const pTenure = React.useMemo(
    () =>
      parseValidatedNumber(tenureRaw, {
        label: "Loan Tenure (Years)",
        min: 1,
        max: 40,
        integerOnly: true,
        allowZero: false,
      }),
    [tenureRaw]
  );

  const errors = [pPrice.error, pDp.error, pRate.error, pTenure.error].filter(
    (e): e is string => Boolean(e)
  );

  const result = React.useMemo(() => {
    if (
      errors.length > 0 ||
      !pPrice.value ||
      pDp.value === null ||
      pRate.value === null ||
      !pTenure.value
    ) {
      return null;
    }
    try {
      return calculateDownPaymentPlan({
        propertyPriceInr: pPrice.value,
        downPaymentMode: dpMode,
        downPaymentValue: pDp.value,
        annualInterestRatePct: pRate.value,
        tenureYears: pTenure.value,
      });
    } catch {
      return null;
    }
  }, [errors.length, pPrice.value, dpMode, pDp.value, pRate.value, pTenure.value]);

  const handleModeSwitch = (nextMode: "PERCENT" | "AMOUNT") => {
    if (nextMode === dpMode) return;
    setDpMode(nextMode);
    if (pPrice.value && pDp.value !== null) {
      if (nextMode === "AMOUNT") {
        setDpRaw(String(Math.round((pPrice.value * pDp.value) / 100)));
      } else {
        setDpRaw(
          String(Math.min(100, Math.round((pDp.value / pPrice.value) * 1000) / 10))
        );
      }
    }
  };

  const handleReset = () => {
    setPriceRaw(DEF_DP_PRICE);
    setDpMode("PERCENT");
    setDpRaw(DEF_DP_PCT);
    setRateRaw(DEF_DP_RATE);
    setTenureRaw(DEF_DP_TENURE);
  };

  const summaryText = result
    ? `property25 — Down Payment Plan\nProperty Price: ${formatInrExact(result.propertyPriceInr)}\nDown Payment (${result.downPaymentPct}%): ${formatInrExact(result.downPaymentInr)}\nIllustrative Loan Principal (${result.loanToValuePct}% LTV): ${formatInrExact(result.illustrativeLoanPrincipalInr)}\nEstimated Monthly EMI: ${formatInrExact(result.monthlyEmiInr)}\nTotal Loan Interest: ${formatInrExact(result.totalInterestInr)}`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/down-payment-calculator"
      badge="Upfront Equity Planning"
      badgeIcon={<Wallet className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />}
      breadcrumbLabel="Down Payment Planner"
      title="Property Down Payment & LTV Planner"
      description="See how your upfront down payment percentage or amount changes your loan principal, Loan-to-Value (LTV) ratio, monthly EMI, and lifetime interest."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      workspaceLayout="balanced"
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Purchase &amp; Equity Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Toggle between percentage and exact INR down payment
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="dp-price"
            label="Property Price"
            rawValue={priceRaw}
            onRawChange={setPriceRaw}
            numericValue={pPrice.value}
            prefix="₹"
            sliderMin={1_000_000}
            sliderMax={100_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹10 Lakh"
            sliderMaxLabel="₹10 Cr"
            compactDisplayMode="INR_COMPACT"
            error={pPrice.error}
          />

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                Down Payment Input Mode
              </span>
              <div className="inline-flex rounded-[10px] border border-border bg-section p-0.5">
                {(["PERCENT", "AMOUNT"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={dpMode === mode}
                    onClick={() => handleModeSwitch(mode)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      dpMode === mode
                        ? "bg-primary text-white shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {mode === "PERCENT" ? "% of Price" : "Exact ₹"}
                  </button>
                ))}
              </div>
            </div>

            <NumericFieldWithSlider
              id="dp-value"
              label={dpMode === "PERCENT" ? "Down Payment (%)" : "Down Payment Amount"}
              rawValue={dpRaw}
              onRawChange={setDpRaw}
              numericValue={pDp.value}
              prefix={dpMode === "AMOUNT" ? "₹" : undefined}
              suffix={dpMode === "PERCENT" ? "%" : undefined}
              sliderMin={0}
              sliderMax={dpMode === "PERCENT" ? 100 : pPrice.value ?? 10_000_000}
              sliderStep={dpMode === "PERCENT" ? 1 : 100_000}
              sliderMinLabel={dpMode === "PERCENT" ? "0%" : "₹0"}
              sliderMaxLabel={
                dpMode === "PERCENT"
                  ? "100%"
                  : formatIndianCompactInr(pPrice.value ?? 10_000_000)
              }
              compactDisplayMode={dpMode === "PERCENT" ? "PERCENT" : "INR_COMPACT"}
              error={pDp.error}
            />
          </div>

          <NumericFieldWithSlider
            id="dp-rate"
            label="Illustrative Loan Rate (% p.a.)"
            rawValue={rateRaw}
            onRawChange={setRateRaw}
            numericValue={pRate.value}
            suffix="%"
            sliderMin={0}
            sliderMax={18}
            sliderStep={0.05}
            sliderMinLabel="0%"
            sliderMaxLabel="18%"
            compactDisplayMode="PERCENT"
            error={pRate.error}
          />

          <NumericFieldWithSlider
            id="dp-tenure"
            label="Loan Tenure (Years)"
            rawValue={tenureRaw}
            onRawChange={setTenureRaw}
            numericValue={pTenure.value}
            suffix="Yrs"
            sliderMin={1}
            sliderMax={30}
            sliderStep={1}
            sliderMinLabel="1 Yr"
            sliderMaxLabel="30 Yrs"
            error={pTenure.error}
          />
        </div>
      }
      resultsSlot={
        result ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-warm/65 p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Upfront Down Payment ({result.downPaymentPct}%)
                </p>
                <p
                  data-testid="dp-amount-value"
                  className="mt-1.5 font-display text-3xl font-extrabold text-primary tabular-nums"
                >
                  {formatInrExact(result.downPaymentInr)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatIndianCompactInr(result.downPaymentInr)} own contribution
                </p>
              </div>
              <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Estimated Monthly EMI
                </p>
                <p className="mt-1.5 font-display text-3xl font-extrabold text-foreground tabular-nums">
                  {formatInrExact(result.monthlyEmiInr)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  On {formatIndianCompactInr(result.illustrativeLoanPrincipalInr)} loan (
                  {result.loanToValuePct}% LTV)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Loan Principal
                </p>
                <p className="mt-1 font-display text-base font-bold text-foreground tabular-nums">
                  {formatInrExact(result.illustrativeLoanPrincipalInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {result.loanToValuePct}% of property price
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Loan Interest
                </p>
                <p className="mt-1 font-display text-base font-bold text-slate-blue-700 tabular-nums">
                  {formatInrExact(result.totalInterestInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Over {pTenure.value} years
                </p>
              </div>
              <div className="rounded-xl border border-border bg-warm/45 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Loan Repayment
                </p>
                <p className="mt-1 font-display text-base font-extrabold text-foreground tabular-nums">
                  {formatInrExact(result.totalLoanRepaymentInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Principal + Interest
                </p>
              </div>
            </div>

            <HorizontalComparisonBars
              title="Funding & Lifetime Cost Split"
              items={[
                {
                  id: "dp",
                  label: `Down Payment (${result.downPaymentPct}%)`,
                  value: result.downPaymentInr,
                  displayValue: formatInrExact(result.downPaymentInr),
                  colorHex: P25_CHART_COLORS.primary,
                },
                {
                  id: "loan",
                  label: `Illustrative Loan Principal (${result.loanToValuePct}% LTV)`,
                  value: result.illustrativeLoanPrincipalInr,
                  displayValue: formatInrExact(result.illustrativeLoanPrincipalInr),
                  colorHex: P25_CHART_COLORS.secondary,
                },
                {
                  id: "interest",
                  label: "Estimated Interest Over Tenure",
                  value: result.totalInterestInr,
                  displayValue: formatInrExact(result.totalInterestInr),
                  colorHex: P25_CHART_COLORS.deepSlate,
                },
              ]}
            />

            <AssumptionDisclosure title="LTV & Separate Transaction Charges" tone="amber">
              <p>{result.ltvNotice}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar
              summaryText={summaryText}
              shareUrl={
                pPrice.value
                  ? `/resources/down-payment-calculator?price=${Math.round(pPrice.value)}`
                  : null
              }
            />
          </div>
        ) : (
          <CalculationErrorState messages={errors} onReset={handleReset} />
        )
      }
    >
      <HowThisWorksSection
        heading="How Down Payment & LTV Affect Your Purchase"
        items={[
          {
            title: "Loan-to-Value (LTV) Guidelines",
            body: "Indian housing lenders typically finance 75% to 90% of a property's assessed value depending on loan ticket size and RBI/lender policy—a higher down payment reduces both EMI and interest outgo.",
          },
          {
            title: "Transaction Charges Are Separate",
            body: "Down payment applies purely toward the seller/developer property price. Stamp duty, registration fees, GST, and brokerage require additional liquid cash.",
          },
          {
            title: "Valuation vs Agreement Price",
            body: "Lenders compute LTV on the lower of agreement value or independent technical valuation, which can increase the actual upfront cash needed.",
          },
        ]}
        limitationNote="Down payment illustrations do not guarantee mortgage financeability at the selected percentage. Confirm exact LTV ceilings with your bank or housing finance company."
      />
    </CalculatorShell>
  );
}
