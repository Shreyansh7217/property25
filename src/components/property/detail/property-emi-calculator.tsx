"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Calculator, ChevronDown, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { calculateDetailedEmi } from "@/lib/calculators/emi-and-loan-engine";
import { formatIndianPrice } from "@/lib/utils/format";

export interface PropertyEMICalculatorProps {
  propertyPrice: number;
  fullCalculatorHref: string;
}

const DEFAULT_DOWN_PAYMENT_PCT = 20;
const DEFAULT_INTEREST_RATE_PCT = 8.5;
const DEFAULT_TENURE_YEARS = 20;

function formatInrCompactOrFull(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "₹0";
  return formatIndianPrice(Math.round(value)).fullFormatted;
}

/**
 * Inline Interactive Home Loan EMI Estimator for Sale Property Detail Pages.
 * - Uses Property25's verified `calculateDetailedEmi()` fixed-rate reducing-balance engine
 *   (`EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)` with exact 0% interest handling `P / n`).
 * - Every assumption supports BOTH exact keyboard numeric entry AND accessible Radix sliders.
 * - Validates boundaries cleanly without producing NaN/Infinity; never claims bank offers or approval.
 */
export function PropertyEMICalculator({
  propertyPrice,
  fullCalculatorHref,
}: PropertyEMICalculatorProps) {
  const safePropertyPrice =
    Number.isFinite(propertyPrice) && propertyPrice > 0
      ? Math.round(propertyPrice)
      : 0;

  const [downPaymentPctStr, setDownPaymentPctStr] = React.useState(
    String(DEFAULT_DOWN_PAYMENT_PCT)
  );
  const [interestRateStr, setInterestRateStr] = React.useState(
    String(DEFAULT_INTEREST_RATE_PCT)
  );
  const [tenureYearsStr, setTenureYearsStr] = React.useState(
    String(DEFAULT_TENURE_YEARS)
  );

  // Sync if navigating across properties
  React.useEffect(() => {
    setDownPaymentPctStr(String(DEFAULT_DOWN_PAYMENT_PCT));
    setInterestRateStr(String(DEFAULT_INTEREST_RATE_PCT));
    setTenureYearsStr(String(DEFAULT_TENURE_YEARS));
  }, [safePropertyPrice]);

  const parsedDownPct = Number(downPaymentPctStr);
  const parsedRate = Number(interestRateStr);
  const parsedTenure = Number(tenureYearsStr);

  const validationError = (() => {
    if (
      downPaymentPctStr.trim() === "" ||
      !Number.isFinite(parsedDownPct) ||
      parsedDownPct < 0 ||
      parsedDownPct >= 95
    ) {
      return "Down payment must be between 0% and 94% of property value.";
    }
    if (
      interestRateStr.trim() === "" ||
      !Number.isFinite(parsedRate) ||
      parsedRate < 0 ||
      parsedRate > 30
    ) {
      return "Annual interest rate must be between 0% and 30%.";
    }
    if (
      tenureYearsStr.trim() === "" ||
      !Number.isFinite(parsedTenure) ||
      !Number.isInteger(parsedTenure) ||
      parsedTenure < 1 ||
      parsedTenure > 35
    ) {
      return "Loan tenure must be a whole number between 1 and 35 years.";
    }
    return null;
  })();

  const downPaymentAmount = validationError
    ? Math.round(safePropertyPrice * (DEFAULT_DOWN_PAYMENT_PCT / 100))
    : Math.round(safePropertyPrice * (parsedDownPct / 100));
  const loanPrincipal = Math.max(1, safePropertyPrice - downPaymentAmount);

  const calculation = React.useMemo(() => {
    if (safePropertyPrice <= 0 || validationError) return null;
    try {
      return calculateDetailedEmi({
        loanPrincipalInr: loanPrincipal,
        annualInterestRatePct: parsedRate,
        tenureValue: parsedTenure,
        tenureUnit: "YEARS",
      });
    } catch {
      return null;
    }
  }, [safePropertyPrice, validationError, loanPrincipal, parsedRate, parsedTenure]);

  if (safePropertyPrice <= 0) return null;

  const handleReset = () => {
    setDownPaymentPctStr(String(DEFAULT_DOWN_PAYMENT_PCT));
    setInterestRateStr(String(DEFAULT_INTEREST_RATE_PCT));
    setTenureYearsStr(String(DEFAULT_TENURE_YEARS));
  };

  const sliderDownPct =
    Number.isFinite(parsedDownPct) && parsedDownPct >= 0 && parsedDownPct <= 90
      ? parsedDownPct
      : DEFAULT_DOWN_PAYMENT_PCT;
  const sliderRate =
    Number.isFinite(parsedRate) && parsedRate >= 0 && parsedRate <= 20
      ? parsedRate
      : DEFAULT_INTEREST_RATE_PCT;
  const sliderTenure =
    Number.isFinite(parsedTenure) && parsedTenure >= 1 && parsedTenure <= 30
      ? parsedTenure
      : DEFAULT_TENURE_YEARS;

  return (
    <details
      data-testid="property-emi-calculator"
      className="group rounded-xl border border-border bg-surface"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5 [&::-webkit-details-marker]:hidden">
        <Calculator className="h-5 w-5 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-base font-bold text-foreground tabular-nums">
            {calculation
              ? `Home loan EMI about ${formatInrCompactOrFull(calculation.monthlyEmiInr)} a month`
              : "Home loan EMI estimate"}
          </span>
          {validationError ? null : (
            <span className="block text-xs text-muted-foreground tabular-nums">
              Our example: {parsedDownPct}% down, {parsedRate}% interest, {parsedTenure} years
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          Change figures
          <ChevronDown
            className="h-4 w-4 transition-transform duration-fast group-open:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </span>
      </summary>

      <div className="space-y-4 border-t border-border p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 lg:col-span-7">
          {/* Down Payment */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pdp-emi-downpayment"
                className="text-xs font-semibold text-slate-blue-700"
              >
                Down Payment (%)
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatIndianPrice(downPaymentAmount).compactFormatted}
                </span>
                <input
                  id="pdp-emi-downpayment"
                  type="number"
                  min={0}
                  max={94}
                  step={1}
                  inputMode="numeric"
                  value={downPaymentPctStr}
                  onChange={(e) => setDownPaymentPctStr(e.target.value)}
                  className="h-8 w-20 rounded-lg border border-border bg-surface px-2.5 text-right text-xs font-bold text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>
            <Slider
              min={0}
              max={90}
              step={5}
              value={[sliderDownPct]}
              onValueChange={(vals) => {
                if (typeof vals[0] === "number") {
                  setDownPaymentPctStr(String(vals[0]));
                }
              }}
              thumbLabels={["Down payment percentage"]}
              thumbValueTexts={[`${sliderDownPct}%`]}
            />
          </div>

          {/* Annual Interest Rate */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pdp-emi-rate"
                className="text-xs font-semibold text-slate-blue-700"
              >
                Assumed Interest Rate (% p.a.)
              </label>
              <input
                id="pdp-emi-rate"
                type="number"
                min={0}
                max={30}
                step={0.1}
                inputMode="decimal"
                value={interestRateStr}
                onChange={(e) => setInterestRateStr(e.target.value)}
                className="h-8 w-20 rounded-lg border border-border bg-surface px-2.5 text-right text-xs font-bold text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Slider
              min={0}
              max={18}
              step={0.25}
              value={[sliderRate]}
              onValueChange={(vals) => {
                if (typeof vals[0] === "number") {
                  setInterestRateStr(String(vals[0]));
                }
              }}
              thumbLabels={["Annual interest rate"]}
              thumbValueTexts={[`${sliderRate}% per annum`]}
            />
          </div>

          {/* Loan Tenure */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pdp-emi-tenure"
                className="text-xs font-semibold text-slate-blue-700"
              >
                Loan Tenure (Years)
              </label>
              <input
                id="pdp-emi-tenure"
                type="number"
                min={1}
                max={35}
                step={1}
                inputMode="numeric"
                value={tenureYearsStr}
                onChange={(e) => setTenureYearsStr(e.target.value)}
                className="h-8 w-20 rounded-lg border border-border bg-surface px-2.5 text-right text-xs font-bold text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Slider
              min={1}
              max={30}
              step={1}
              value={[sliderTenure]}
              onValueChange={(vals) => {
                if (typeof vals[0] === "number") {
                  setTenureYearsStr(String(vals[0]));
                }
              }}
              thumbLabels={["Loan tenure in years"]}
              thumbValueTexts={[`${sliderTenure} years`]}
            />
          </div>

          {validationError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary-subtle/35 px-3 py-2 text-xs font-medium text-primary"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          ) : null}
        </div>

        {/* Derived Results Summary Column */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-warm/40 p-4 lg:col-span-5">
          {calculation ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-blue-700">
                  Estimated Monthly EMI
                </p>
                <p
                  data-testid="pdp-emi-monthly-value"
                  className="mt-1 font-display text-2xl font-extrabold tracking-tight text-primary tabular-nums sm:text-[28px]"
                >
                  {formatInrCompactOrFull(calculation.monthlyEmiInr)}
                  <span className="ml-1 text-xs font-semibold text-slate-blue-700">
                    / mo
                  </span>
                </p>
              </div>

              {/* Data-Derived Principal vs Interest Proportional Bar */}
              <div className="space-y-1.5">
                <div
                  aria-label={`Principal ${calculation.principalSharePct}% vs Interest ${calculation.interestSharePct}%`}
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full bg-primary transition-all duration-200 motion-reduce:transition-none"
                    style={{ width: `${calculation.principalSharePct}%` }}
                  />
                  <div
                    className="h-full bg-slate-blue-700 transition-all duration-200 motion-reduce:transition-none"
                    style={{ width: `${calculation.interestSharePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-medium tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                    Principal ({calculation.principalSharePct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <span className="h-2 w-2 rounded-full bg-slate-blue-700" aria-hidden="true" />
                    Interest ({calculation.interestSharePct}%)
                  </span>
                </div>
              </div>

              <dl className="divide-y divide-border/70 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-slate-blue-700">Loan Amount</dt>
                  <dd className="font-semibold text-foreground">
                    {formatIndianPrice(calculation.principalAmountInr).compactFormatted}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-slate-blue-700">Estimated Total Interest</dt>
                  <dd className="font-semibold text-foreground">
                    {formatIndianPrice(calculation.totalInterestInr).compactFormatted}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <dt className="font-semibold text-foreground">Total Repayment</dt>
                  <dd className="font-bold text-foreground">
                    {formatIndianPrice(calculation.totalRepaymentInr).compactFormatted}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center py-8 text-center text-xs text-muted-foreground">
              Enter valid loan assumptions to preview estimated monthly EMI.
            </div>
          )}

          <div className="space-y-2 border-t border-border/70 pt-3">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="w-full justify-between border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              <Link href={fullCalculatorHref}>
                <span>Full Amortization &amp; EMI Calculator</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              </Link>
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Indicative fixed-rate estimate only. Actual lender interest rates, processing
              fees, insurance, and loan eligibility may differ.
            </p>
          </div>
        </div>
      </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-8 items-center gap-1 rounded-md text-xs font-semibold text-slate-blue-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset figures
        </button>
      </div>
    </details>
  );
}
