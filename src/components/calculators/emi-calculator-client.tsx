"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Landmark, Sparkles } from "lucide-react";
import {
  AssumptionDisclosure,
  CalculationErrorState,
  CalculatorActionBar,
  CalculatorResetButton,
  CalculatorShell,
  HowThisWorksSection,
  NumericFieldWithSlider,
  type PropertyPrefillContext,
} from "@/components/calculators/calculator-primitives";
import {
  FinancialDonutChart,
  LoanBalanceCurveChart,
} from "@/components/calculators/financial-charts";
import {
  calculateDetailedEmi,
  calculateLoanPrepayment,
  type PrepaymentStrategy,
  type TenureUnit,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  formatIndianCompactInr,
  formatInrExact,
  formatTenureLabel,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";

const DEFAULT_PRINCIPAL = "7500000";
const DEFAULT_RATE = "8.5";
const DEFAULT_TENURE_YEARS = "20";

export function EmiCalculatorClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const prefillPrice =
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? Math.round(initialPrefill.priceInr)
      : null;

  const [principalRaw, setPrincipalRaw] = React.useState(
    prefillPrice ? String(prefillPrice) : DEFAULT_PRINCIPAL
  );
  const [rateRaw, setRateRaw] = React.useState(DEFAULT_RATE);
  const [tenureUnit, setTenureUnit] = React.useState<TenureUnit>("YEARS");
  const [tenureRaw, setTenureRaw] = React.useState(DEFAULT_TENURE_YEARS);
  const [startMonthIso, setStartMonthIso] = React.useState("");
  const [showAllYears, setShowAllYears] = React.useState(false);
  const [expandedYears, setExpandedYears] = React.useState<Record<number, boolean>>({});

  // Prepayment scenario state
  const [prepayEnabled, setPrepayEnabled] = React.useState(false);
  const [oneTimePrepayRaw, setOneTimePrepayRaw] = React.useState("500000");
  const [prepayMonthRaw, setPrepayMonthRaw] = React.useState("24");
  const [recurringExtraRaw, setRecurringExtraRaw] = React.useState("0");
  const [prepayStrategy, setPrepayStrategy] =
    React.useState<PrepaymentStrategy>("REDUCE_TENURE");

  const parsedPrincipal = React.useMemo(
    () =>
      parseValidatedNumber(principalRaw, {
        label: "Loan Principal Amount",
        min: 10_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [principalRaw]
  );

  const parsedRate = React.useMemo(
    () =>
      parseValidatedNumber(rateRaw, {
        label: "Annual Interest Rate",
        min: 0,
        max: 40,
        allowZero: true,
        maxDecimals: 3,
      }),
    [rateRaw]
  );

  const parsedTenure = React.useMemo(
    () =>
      parseValidatedNumber(tenureRaw, {
        label: tenureUnit === "YEARS" ? "Loan Tenure (Years)" : "Loan Tenure (Months)",
        min: 1,
        max: tenureUnit === "YEARS" ? 40 : 480,
        allowZero: false,
        integerOnly: true,
      }),
    [tenureRaw, tenureUnit]
  );

  const fieldErrors = [
    parsedPrincipal.error,
    parsedRate.error,
    parsedTenure.error,
  ].filter((e): e is string => Boolean(e));

  const emiResult = React.useMemo(() => {
    if (
      !parsedPrincipal.valid ||
      !parsedRate.valid ||
      !parsedTenure.valid ||
      parsedPrincipal.value === null ||
      parsedRate.value === null ||
      parsedTenure.value === null
    ) {
      return null;
    }
    try {
      return calculateDetailedEmi({
        loanPrincipalInr: parsedPrincipal.value,
        annualInterestRatePct: parsedRate.value,
        tenureValue: parsedTenure.value,
        tenureUnit,
        startMonthIso: startMonthIso || null,
      });
    } catch {
      return null;
    }
  }, [parsedPrincipal, parsedRate, parsedTenure, tenureUnit, startMonthIso]);

  // Prepayment validation & simulation
  const parsedOneTime = React.useMemo(
    () =>
      parseValidatedNumber(oneTimePrepayRaw, {
        label: "One-Time Prepayment",
        min: 0,
        max: parsedPrincipal.value ?? 10_000_000_000,
        required: false,
      }),
    [oneTimePrepayRaw, parsedPrincipal.value]
  );

  const parsedRecurring = React.useMemo(
    () =>
      parseValidatedNumber(recurringExtraRaw, {
        label: "Extra Monthly Payment",
        min: 0,
        max: parsedPrincipal.value ?? 100_000_000,
        required: false,
      }),
    [recurringExtraRaw, parsedPrincipal.value]
  );

  const maxMonthForPrepay = emiResult?.totalMonths ?? 480;
  const parsedPrepayMonth = React.useMemo(
    () =>
      parseValidatedNumber(prepayMonthRaw, {
        label: "Prepayment Month",
        min: 1,
        max: maxMonthForPrepay,
        integerOnly: true,
        allowZero: false,
      }),
    [prepayMonthRaw, maxMonthForPrepay]
  );

  const prepaymentResult = React.useMemo(() => {
    if (
      !prepayEnabled ||
      !emiResult ||
      !parsedPrincipal.value ||
      parsedRate.value === null ||
      !parsedOneTime.valid ||
      !parsedRecurring.valid ||
      !parsedPrepayMonth.valid
    ) {
      return null;
    }
    try {
      return calculateLoanPrepayment({
        outstandingPrincipalInr: parsedPrincipal.value,
        annualInterestRatePct: parsedRate.value,
        remainingMonths: emiResult.totalMonths,
        oneTimePrepaymentInr: parsedOneTime.value ?? 0,
        prepaymentMonth: parsedPrepayMonth.value ?? 1,
        recurringExtraMonthlyInr: parsedRecurring.value ?? 0,
        strategy: prepayStrategy,
        startMonthIso: startMonthIso || null,
      });
    } catch {
      return null;
    }
  }, [
    prepayEnabled,
    emiResult,
    parsedPrincipal.value,
    parsedRate.value,
    parsedOneTime,
    parsedRecurring,
    parsedPrepayMonth,
    prepayStrategy,
    startMonthIso,
  ]);

  const handleTenureUnitSwitch = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    setTenureUnit(nextUnit);
    if (parsedTenure.valid && parsedTenure.value !== null) {
      if (nextUnit === "MONTHS") {
        setTenureRaw(String(Math.min(480, Math.round(parsedTenure.value * 12))));
      } else {
        setTenureRaw(String(Math.max(1, Math.min(40, Math.round(parsedTenure.value / 12)))));
      }
    }
  };

  const handleReset = () => {
    setPrincipalRaw(DEFAULT_PRINCIPAL);
    setRateRaw(DEFAULT_RATE);
    setTenureUnit("YEARS");
    setTenureRaw(DEFAULT_TENURE_YEARS);
    setStartMonthIso("");
    setShowAllYears(false);
    setExpandedYears({});
    setPrepayEnabled(false);
    setOneTimePrepayRaw("500000");
    setPrepayMonthRaw("24");
    setRecurringExtraRaw("0");
    setPrepayStrategy("REDUCE_TENURE");
  };

  const balancePoints = React.useMemo(() => {
    if (!emiResult) return [];
    const prepayByYear = new Map<number, number>();
    if (prepaymentResult) {
      for (const row of prepaymentResult.revised.yearlySchedule) {
        prepayByYear.set(row.year, row.closingBalanceInr);
      }
    }
    const pts = [
      {
        year: 0,
        baselineBalance: emiResult.principalAmountInr,
        comparisonBalance: prepaymentResult ? emiResult.principalAmountInr : null,
      },
      ...emiResult.yearlySchedule.map((row) => ({
        year: row.year,
        baselineBalance: row.closingBalanceInr,
        comparisonBalance: prepaymentResult
          ? prepayByYear.get(row.year) ?? 0
          : null,
      })),
    ];
    return pts;
  }, [emiResult, prepaymentResult]);

  const displayedYears = emiResult
    ? showAllYears
      ? emiResult.yearlySchedule
      : emiResult.yearlySchedule.slice(0, 6)
    : [];

  const summaryText = emiResult
    ? `property25 — Home Loan EMI Estimate\nLoan Principal: ${formatInrExact(emiResult.principalAmountInr)} (${formatIndianCompactInr(emiResult.principalAmountInr)})\nInterest Rate: ${parsedRate.value}% p.a. (fixed nominal monthly reducing)\nTenure: ${formatTenureLabel(emiResult.totalMonths)} (${emiResult.totalMonths} months)\nEstimated Monthly EMI: ${formatInrExact(emiResult.monthlyEmiInr)}\nTotal Interest: ${formatInrExact(emiResult.totalInterestInr)}\nTotal Repayment: ${formatInrExact(emiResult.totalRepaymentInr)}`
    : "";

  const safeShareUrl =
    emiResult && parsedPrincipal.value
      ? `/resources/emi-calculator?price=${Math.round(parsedPrincipal.value)}`
      : null;

  return (
    <CalculatorShell
      activeHref="/resources/emi-calculator"
      badge="Home Loan Planning"
      badgeIcon={<Landmark className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
      breadcrumbLabel="Home Loan EMI Calculator"
      title="Home Loan EMI, Amortization & Prepayment Calculator"
      description="Estimate monthly reducing-balance home loan EMIs, visualize principal vs interest over time, inspect month-by-month repayment schedules, and model part-prepayments."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      inputsSlot={
        <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">Loan Parameters</h2>
              <p className="text-xs text-muted-foreground">
                Type exact figures or drag sliders for instant updates
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="emi-principal"
            label="Loan Principal Amount"
            rawValue={principalRaw}
            onRawChange={setPrincipalRaw}
            numericValue={parsedPrincipal.value}
            prefix="₹"
            sliderMin={500_000}
            sliderMax={100_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹5 Lakh"
            sliderMaxLabel="₹10 Cr"
            compactDisplayMode="INR_COMPACT"
            error={parsedPrincipal.error}
            sliderAriaLabel="Loan Principal Slider"
          />

          {prefillPrice ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-section/60 px-3 py-2 text-[11px]">
              <span className="font-semibold text-muted-foreground">Quick LTV presets:</span>
              {[
                { label: "80% Loan", factor: 0.8 },
                { label: "75% Loan", factor: 0.75 },
                { label: "100% Price", factor: 1.0 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPrincipalRaw(String(Math.round(prefillPrice * preset.factor)))}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1 font-semibold text-primary transition hover:border-accent hover:text-accent"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}

          <NumericFieldWithSlider
            id="emi-rate"
            label="Annual Interest Rate (% p.a.)"
            rawValue={rateRaw}
            onRawChange={setRateRaw}
            numericValue={parsedRate.value}
            suffix="% p.a."
            sliderMin={0}
            sliderMax={18}
            sliderStep={0.05}
            sliderMinLabel="0%"
            sliderMaxLabel="18%"
            compactDisplayMode="PERCENT"
            error={parsedRate.error}
            helperText="Assumes a constant fixed nominal annual rate. Adjust manually to test lender quotes."
            sliderAriaLabel="Interest Rate Slider"
          />

          {/* Tenure + Years/Months Toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Tenure Unit
              </span>
              <div
                role="group"
                aria-label="Tenure unit"
                className="inline-flex rounded-lg border border-border bg-section p-0.5"
              >
                {(["YEARS", "MONTHS"] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    aria-pressed={tenureUnit === unit}
                    onClick={() => handleTenureUnitSwitch(unit)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      tenureUnit === unit
                        ? "bg-primary text-white"
                        : "text-muted-foreground hover:text-primary"
                    }`}
                  >
                    {unit === "YEARS" ? "Years" : "Months"}
                  </button>
                ))}
              </div>
            </div>

            <NumericFieldWithSlider
              id="emi-tenure"
              label={tenureUnit === "YEARS" ? "Loan Tenure (Years)" : "Loan Tenure (Months)"}
              rawValue={tenureRaw}
              onRawChange={setTenureRaw}
              numericValue={parsedTenure.value}
              suffix={tenureUnit === "YEARS" ? "Yrs" : "Mos"}
              sliderMin={tenureUnit === "YEARS" ? 1 : 12}
              sliderMax={tenureUnit === "YEARS" ? 30 : 360}
              sliderStep={tenureUnit === "YEARS" ? 1 : 6}
              sliderMinLabel={tenureUnit === "YEARS" ? "1 Yr" : "12 Mos"}
              sliderMaxLabel={tenureUnit === "YEARS" ? "30 Yrs" : "360 Mos"}
              error={parsedTenure.error}
              sliderAriaLabel="Loan Tenure Slider"
            />
          </div>

          {/* Optional Start Month */}
          <div className="space-y-1.5 border-t border-border pt-4">
            <label
              htmlFor="emi-start-month"
              className="block text-xs font-semibold uppercase tracking-wider text-primary"
            >
              Optional First EMI Month
            </label>
            <input
              id="emi-start-month"
              type="month"
              value={startMonthIso}
              onChange={(e) => setStartMonthIso(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            <p className="text-[11px] text-muted-foreground">
              Adds calendar month labels (e.g., Jan 2027) to your repayment schedule.
            </p>
          </div>
        </div>
      }
      resultsSlot={
        emiResult ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            {/* Primary EMI Hero Box */}
            <div className="rounded-2xl bg-inverse p-5 text-inverse-foreground shadow-subtle sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                    Estimated Monthly EMI
                  </p>
                  <p
                    data-testid="emi-monthly-value"
                    className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
                  >
                    {formatInrExact(emiResult.monthlyEmiInr)}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {formatTenureLabel(emiResult.totalMonths)} ({emiResult.totalMonths} monthly
                    instalments) at {parsedRate.value}% p.a. fixed nominal rate
                  </p>
                </div>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-inverse-foreground">
                  Monthly Reducing Balance
                </span>
              </div>
            </div>

            {/* 3 Summary Metrics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-section p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Principal
                </p>
                <p className="mt-1 font-display text-base font-bold text-primary">
                  {formatInrExact(emiResult.principalAmountInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {emiResult.principalSharePct}% of total
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Interest
                </p>
                <p className="mt-1 font-display text-base font-bold text-amber-700">
                  {formatInrExact(emiResult.totalInterestInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {emiResult.interestSharePct}% of total
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Repayment
                </p>
                <p className="mt-1 font-display text-base font-bold text-primary">
                  {formatInrExact(emiResult.totalRepaymentInr)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {formatIndianCompactInr(emiResult.totalRepaymentInr)}
                </p>
              </div>
            </div>

            {/* Accessible SVG Donut Chart */}
            <FinancialDonutChart
              title="Loan Repayment Breakdown"
              centerLabel="Total Payable"
              centerValue={formatIndianCompactInr(emiResult.totalRepaymentInr)}
              segments={[
                {
                  label: "Loan Principal",
                  value: emiResult.principalAmountInr,
                  color: "#2563EB",
                  sublabel: "Original borrowed amount",
                },
                {
                  label: "Total Interest",
                  value: emiResult.totalInterestInr,
                  color: "#D97706",
                  sublabel: `At ${parsedRate.value}% p.a. constant rate`,
                },
              ]}
            />

            {/* Loan Balance Curve (automatically overlays Prepayment when enabled!) */}
            <LoanBalanceCurveChart
              title="Remaining Loan Principal Curve"
              baselineLabel="Standard Schedule"
              comparisonLabel={prepaymentResult ? "With Prepayment" : undefined}
              points={balancePoints}
            />

            <AssumptionDisclosure title="Fixed Nominal Rate & Rounding Assumption">
              <p>{emiResult.assumptions.explanation}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar
              summaryText={summaryText}
              shareUrl={safeShareUrl}
              sharePrivacyNote="Share link includes only the loan amount—never any personal income or contact data."
            />
          </div>
        ) : (
          <CalculationErrorState messages={fieldErrors} onReset={handleReset} />
        )
      }
    >
      {/* PHASE 11 — INTEGRATED PREPAYMENT SCENARIO PLANNER */}
      {emiResult ? (
        <section
          aria-labelledby="prepayment-heading"
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Part-Prepayment Scenario Simulator</span>
              </p>
              <h2
                id="prepayment-heading"
                className="mt-1 font-display text-xl font-bold text-foreground"
              >
                Evaluate Prepayment Interest Savings
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Simulate an actual month-by-month revised amortization schedule with a lump-sum or recurring extra principal payment.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={prepayEnabled}
              onClick={() => setPrepayEnabled((prev) => !prev)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                prepayEnabled
                  ? "bg-primary text-white"
                  : "border border-accent bg-accent-subtle text-accent hover:bg-accent hover:text-white"
              }`}
            >
              {prepayEnabled ? "Hide Prepayment Simulator" : "Model a Prepayment Scenario"}
            </button>
          </div>

          {prepayEnabled ? (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <NumericFieldWithSlider
                  id="prepay-lump-sum"
                  label="One-Time Lump-Sum Prepayment"
                  rawValue={oneTimePrepayRaw}
                  onRawChange={setOneTimePrepayRaw}
                  numericValue={parsedOneTime.value}
                  prefix="₹"
                  sliderMin={0}
                  sliderMax={Math.max(100_000, Math.round(emiResult.principalAmountInr * 0.5))}
                  sliderStep={50_000}
                  sliderMinLabel="₹0"
                  sliderMaxLabel={formatIndianCompactInr(
                    Math.max(100_000, Math.round(emiResult.principalAmountInr * 0.5))
                  )}
                  compactDisplayMode="INR_COMPACT"
                  error={parsedOneTime.error}
                />

                <NumericFieldWithSlider
                  id="prepay-month"
                  label="Prepayment Payment Month #"
                  rawValue={prepayMonthRaw}
                  onRawChange={setPrepayMonthRaw}
                  numericValue={parsedPrepayMonth.value}
                  suffix="Month"
                  sliderMin={1}
                  sliderMax={Math.max(1, emiResult.totalMonths - 1)}
                  sliderStep={1}
                  sliderMinLabel="Month 1"
                  sliderMaxLabel={`Month ${Math.max(1, emiResult.totalMonths - 1)}`}
                  error={parsedPrepayMonth.error}
                />

                <NumericFieldWithSlider
                  id="prepay-recurring"
                  label="Optional Extra Monthly Principal Payment"
                  rawValue={recurringExtraRaw}
                  onRawChange={setRecurringExtraRaw}
                  numericValue={parsedRecurring.value}
                  prefix="₹"
                  sliderMin={0}
                  sliderMax={100_000}
                  sliderStep={1_000}
                  sliderMinLabel="₹0/mo"
                  sliderMaxLabel="₹1 Lakh/mo"
                  compactDisplayMode="INR_COMPACT"
                  error={parsedRecurring.error}
                  helperText="Applied monthly starting from your selected prepayment month."
                />

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-primary">
                    Prepayment Strategy
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      [
                        {
                          value: "REDUCE_TENURE",
                          title: "Reduce Tenure",
                          desc: "Keep EMI same, close loan faster",
                        },
                        {
                          value: "REDUCE_EMI",
                          title: "Reduce Monthly EMI",
                          desc: "Keep tenure same, lower monthly EMI",
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={prepayStrategy === opt.value}
                        onClick={() => setPrepayStrategy(opt.value)}
                        className={`rounded-xl border p-3 text-left transition ${
                          prepayStrategy === opt.value
                            ? "border-accent bg-accent-subtle/60 text-primary"
                            : "border-border bg-section/50 text-muted-foreground hover:border-slate-300"
                        }`}
                      >
                        <p className="text-xs font-bold text-primary">{opt.title}</p>
                        <p className="mt-0.5 text-[11px]">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-7">
                {prepaymentResult ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                          Estimated Interest Saved
                        </p>
                        <p
                          data-testid="prepay-interest-saved"
                          className="mt-1 font-display text-xl font-bold text-emerald-900"
                        >
                          {formatInrExact(prepaymentResult.estimatedInterestSavedInr)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-section p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {prepayStrategy === "REDUCE_TENURE"
                            ? "Revised Tenure"
                            : "Revised Monthly EMI"}
                        </p>
                        <p className="mt-1 font-display text-xl font-bold text-primary">
                          {prepayStrategy === "REDUCE_TENURE"
                            ? formatTenureLabel(prepaymentResult.revised.totalMonths)
                            : formatInrExact(prepaymentResult.revised.revisedMonthlyEmiInr)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-700">
                          {prepayStrategy === "REDUCE_TENURE"
                            ? `${prepaymentResult.monthsSaved} months saved`
                            : `${formatInrExact(prepaymentResult.monthlyEmiReductionInr)}/mo lower`}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-section p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Revised Total Interest
                        </p>
                        <p className="mt-1 font-display text-xl font-bold text-primary">
                          {formatInrExact(prepaymentResult.revised.totalInterestInr)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Down from {formatInrExact(prepaymentResult.original.totalInterestInr)}
                        </p>
                      </div>
                    </div>

                    {/* Before vs After Table */}
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
                        <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold text-primary">Metric</th>
                            <th className="px-4 py-2.5 font-semibold text-primary">Before</th>
                            <th className="px-4 py-2.5 font-semibold text-accent">
                              After Prepayment
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-primary">Monthly EMI</td>
                            <td className="px-4 py-2.5">
                              {formatInrExact(prepaymentResult.original.monthlyEmiInr)}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-primary">
                              {formatInrExact(prepaymentResult.revised.revisedMonthlyEmiInr)}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-primary">Loan Duration</td>
                            <td className="px-4 py-2.5">
                              {formatTenureLabel(prepaymentResult.original.totalMonths)}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-primary">
                              {formatTenureLabel(prepaymentResult.revised.totalMonths)}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-primary">Total Interest</td>
                            <td className="px-4 py-2.5 text-amber-700">
                              {formatInrExact(prepaymentResult.original.totalInterestInr)}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-emerald-700">
                              {formatInrExact(prepaymentResult.revised.totalInterestInr)}
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-primary">
                              Total Cash Outflow
                            </td>
                            <td className="px-4 py-2.5">
                              {formatInrExact(prepaymentResult.original.totalRepaymentInr)}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-primary">
                              {formatInrExact(prepaymentResult.revised.totalRepaymentInr)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <AssumptionDisclosure title="Prepayment Assumptions">
                      <p>{prepaymentResult.disclosure}</p>
                    </AssumptionDisclosure>
                  </>
                ) : (
                  <CalculationErrorState
                    title="Adjust prepayment parameters"
                    messages={[
                      parsedOneTime.error,
                      parsedPrepayMonth.error,
                      parsedRecurring.error,
                    ].filter((e): e is string => Boolean(e))}
                  />
                )}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* PHASE 10 — EXPANDABLE ANNUAL + MONTHLY AMORTIZATION SCHEDULE */}
      {emiResult ? (
        <section
          aria-labelledby="amortization-heading"
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2
                id="amortization-heading"
                className="font-display text-xl font-bold text-foreground"
              >
                Yearly &amp; Monthly Amortization Schedule
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Click any year row to expand monthly principal, interest, and closing balance breakdown.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {emiResult.yearlySchedule.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setShowAllYears((prev) => !prev)}
                  className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-accent/40 hover:text-accent"
                >
                  {showAllYears
                    ? "Show First 6 Years"
                    : `Show All ${emiResult.yearlySchedule.length} Years`}
                </button>
              ) : null}
              <Link
                href="/resources/home-loan-comparison"
                className="rounded-xl border border-border bg-section px-3.5 py-2 text-xs font-semibold text-primary transition hover:border-accent hover:text-accent"
              >
                Compare Multiple Loan Offers →
              </Link>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
              <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold text-primary">Period</th>
                  <th className="px-4 py-3 font-semibold text-primary">Principal Paid</th>
                  <th className="px-4 py-3 font-semibold text-primary">Interest Paid</th>
                  <th className="px-4 py-3 font-semibold text-primary">Total Payment</th>
                  <th className="px-4 py-3 font-semibold text-primary">Closing Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {displayedYears.map((row) => {
                  const isOpen = Boolean(expandedYears[row.year]);
                  return (
                    <React.Fragment key={row.year}>
                      <tr className="bg-surface hover:bg-section/60">
                        <td className="px-4 py-3 font-semibold text-primary">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setExpandedYears((prev) => ({
                                ...prev,
                                [row.year]: !prev[row.year],
                              }))
                            }
                            className="inline-flex items-center gap-1.5 text-left font-semibold text-primary hover:text-accent"
                          >
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{row.label}</span>
                          </button>
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-700">
                          {formatInrExact(row.principalPaidInr)}
                        </td>
                        <td className="px-4 py-3 font-medium text-amber-700">
                          {formatInrExact(row.interestPaidInr)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatInrExact(row.totalPaidInr)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-primary">
                          {formatInrExact(row.closingBalanceInr)}
                        </td>
                      </tr>
                      {isOpen
                        ? row.months.map((m) => (
                            <tr
                              key={m.monthNumber}
                              className="bg-section/40 text-xs text-muted-foreground"
                            >
                              <td className="py-2 pl-10 pr-4 font-medium text-primary">
                                {m.periodLabel}
                              </td>
                              <td className="px-4 py-2 text-emerald-700">
                                {formatInrExact(m.principalPaidInr)}
                              </td>
                              <td className="px-4 py-2 text-amber-700">
                                {formatInrExact(m.interestPaidInr)}
                              </td>
                              <td className="px-4 py-2">{formatInrExact(m.emiPaidInr)}</td>
                              <td className="px-4 py-2 font-medium text-primary">
                                {formatInrExact(m.closingBalanceInr)}
                              </td>
                            </tr>
                          ))
                        : null}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <HowThisWorksSection
        heading="How the Home Loan EMI Formula Works"
        items={[
          {
            title: "Standard Reducing-Balance Formula",
            body: "Monthly EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is loan principal, r is monthly nominal interest rate (annual rate / 12), and n is total monthly instalments. At 0% interest, EMI equals P / n.",
          },
          {
            title: "Early-Year Interest Weighting",
            body: "In reducing-balance amortization, early EMIs allocate a larger share toward interest because the outstanding balance is highest. Making part-prepayments early in the tenure lowers future interest substantially.",
          },
          {
            title: "Fixed vs Floating Real-World Loans",
            body: "Most Indian residential home loans are repo-linked floating-rate loans. When external benchmarks change, lenders usually adjust tenure or EMI—this tool models a constant entered rate as a baseline.",
          },
        ]}
        limitationNote="EMI calculations are educational estimates only and do not constitute loan sanction, interest rate quotes, or financial advice. Confirm actual processing fees, credit-linked spreads, and insurance terms with your lending institution."
      />
    </CalculatorShell>
  );
}
