"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Copy,
  Ruler,
  TrendingUp,
} from "lucide-react";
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
import { HorizontalComparisonBars } from "@/components/calculators/financial-charts";
import {
  AREA_SEMANTIC_METADATA,
  calculateDetailedRentalYield,
  calculatePricePerArea,
  convertExtendedPropertyArea,
  EXTENDED_AREA_UNITS_CATALOG,
  type ExtendedAreaUnitCode,
  type PropertyAreaSemanticType,
} from "@/lib/calculators/area-and-yield-engine";
import {
  formatIndianCompactInr,
  formatIndianNumber,
  formatInrExact,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";

// ---------------------------------------------------------------------------
// PHASES 21–23 — AREA CONVERTER & PRICE-PER-AREA CALCULATOR
// ---------------------------------------------------------------------------

const STANDARD_UNITS = EXTENDED_AREA_UNITS_CATALOG.filter((u) => !u.isRegional);
const REGIONAL_UNITS = EXTENDED_AREA_UNITS_CATALOG.filter((u) => u.isRegional);

export function AreaConverterClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const prefillArea =
    initialPrefill?.areaValue && initialPrefill.areaValue > 0
      ? String(initialPrefill.areaValue)
      : "1200";
  const prefillPrice =
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? String(Math.round(initialPrefill.priceInr))
      : "12000000";
  const prefillAreaType: PropertyAreaSemanticType =
    initialPrefill?.areaType ?? "CARPET";

  const [amountRaw, setAmountRaw] = React.useState(prefillArea);
  const [fromUnit, setFromUnit] = React.useState<ExtendedAreaUnitCode>("SQFT");
  const [toUnit, setToUnit] = React.useState<ExtendedAreaUnitCode>("SQM");
  const [copiedValue, setCopiedValue] = React.useState(false);

  // Integrated Price-per-Area section
  const [ppaPriceRaw, setPpaPriceRaw] = React.useState(prefillPrice);
  const [ppaAreaType, setPpaAreaType] =
    React.useState<PropertyAreaSemanticType>(prefillAreaType);

  const pAmount = React.useMemo(
    () =>
      parseValidatedNumber(amountRaw, {
        label: "Area Value",
        min: 0,
        max: 1_000_000_000,
        maxDecimals: 6,
      }),
    [amountRaw]
  );

  const pPpaPrice = React.useMemo(
    () =>
      parseValidatedNumber(ppaPriceRaw, {
        label: "Property Price",
        min: 10_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [ppaPriceRaw]
  );

  const conversionResult = React.useMemo(() => {
    if (!pAmount.valid || pAmount.value === null) return null;
    try {
      return convertExtendedPropertyArea({
        amount: pAmount.value,
        fromUnit,
        toUnit,
      });
    } catch {
      return null;
    }
  }, [pAmount, fromUnit, toUnit]);

  const pricePerAreaResult = React.useMemo(() => {
    if (
      !pPpaPrice.valid ||
      !pPpaPrice.value ||
      !pAmount.valid ||
      !pAmount.value ||
      pAmount.value <= 0
    ) {
      return null;
    }
    try {
      return calculatePricePerArea({
        propertyPriceInr: pPpaPrice.value,
        areaValue: pAmount.value,
        areaUnit: fromUnit,
        areaType: ppaAreaType,
      });
    } catch {
      return null;
    }
  }, [pPpaPrice, pAmount, fromUnit, ppaAreaType]);

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const handleCopyResult = async () => {
    if (!conversionResult) return;
    const text = `${formatIndianNumber(conversionResult.inputAmount, true)} ${conversionResult.fromUnit.label} = ${formatIndianNumber(conversionResult.convertedValue, true)} ${conversionResult.toUnit.label}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedValue(true);
      setTimeout(() => setCopiedValue(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const handleReset = () => {
    setAmountRaw("1200");
    setFromUnit("SQFT");
    setToUnit("SQM");
    setPpaPriceRaw("12000000");
    setPpaAreaType("CARPET");
  };

  const summaryText = conversionResult
    ? `property25 — Property Area Conversion\nInput: ${conversionResult.inputAmount} ${conversionResult.fromUnit.label}\nConverted: ${conversionResult.convertedValue} ${conversionResult.toUnit.label}\nFormula: ${conversionResult.conversionFormulaText}\nEquivalents: ${conversionResult.equivalentSqft} sq.ft. | ${conversionResult.equivalentSqm} sq.m. | ${conversionResult.equivalentSqyd} sq.yd.`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/area-converter"
      badge="Exact & Regional Land Units"
      badgeIcon={<Ruler className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
      breadcrumbLabel="Area Converter & Price/Sq.Ft."
      title="Indian Property Area Converter & Price-per-Area Calculator"
      description="Convert accurately between Square Feet, Square Metres, Square Yards (Gaj), Acres, Hectares, and verified state-specific Indian revenue units—plus compute comparable rates per sq.ft. by area type."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Measurement Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Regional units always show explicit state definitions
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="area-amount"
            label="Area Value"
            rawValue={amountRaw}
            onRawChange={setAmountRaw}
            numericValue={pAmount.value}
            sliderMin={100}
            sliderMax={10_000}
            sliderStep={50}
            sliderMinLabel="100"
            sliderMaxLabel="10,000"
            showSlider={false}
            error={pAmount.error}
          />

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="area-from-unit"
                className="block text-xs font-semibold uppercase tracking-wider text-primary"
              >
                From Unit
              </label>
              <select
                id="area-from-unit"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value as ExtendedAreaUnitCode)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
              >
                <optgroup label="Standard Pan-India & Metric Units">
                  {STANDARD_UNITS.map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="State-Specific Indian Regional Land Units">
                  {REGIONAL_UNITS.map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwap}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-section px-3.5 text-xs font-semibold text-primary transition hover:border-accent hover:text-accent"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Swap Units</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="area-to-unit"
                className="block text-xs font-semibold uppercase tracking-wider text-primary"
              >
                To Unit
              </label>
              <select
                id="area-to-unit"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value as ExtendedAreaUnitCode)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
              >
                <optgroup label="Standard Pan-India & Metric Units">
                  {STANDARD_UNITS.map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="State-Specific Indian Regional Land Units">
                  {REGIONAL_UNITS.map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Integrated Price-per-Area Inputs */}
          <div className="space-y-4 border-t border-border pt-5">
            <div>
              <h3 className="font-display text-sm font-bold text-foreground">
                Price per Area Calculator
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Compute comparable rate per sq.ft., sq.m., and sq.yd. using strict area semantics.
              </p>
            </div>

            <NumericFieldWithSlider
              id="ppa-price"
              label="Property Price (For Rate / Area)"
              rawValue={ppaPriceRaw}
              onRawChange={setPpaPriceRaw}
              numericValue={pPpaPrice.value}
              prefix="₹"
              sliderMin={500_000}
              sliderMax={100_000_000}
              sliderStep={100_000}
              sliderMinLabel="₹5L"
              sliderMaxLabel="₹10Cr"
              compactDisplayMode="INR_COMPACT"
              showSlider={false}
              error={pPpaPrice.error}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="ppa-area-type"
                className="block text-xs font-semibold uppercase tracking-wider text-primary"
              >
                Area Measurement Type
              </label>
              <select
                id="ppa-area-type"
                value={ppaAreaType}
                onChange={(e) =>
                  setPpaAreaType(e.target.value as PropertyAreaSemanticType)
                }
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary focus:border-accent focus:outline-none"
              >
                {(
                  ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"] as const
                ).map((t) => (
                  <option key={t} value={t}>
                    {AREA_SEMANTIC_METADATA[t].label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                {AREA_SEMANTIC_METADATA[ppaAreaType].explanation}
              </p>
            </div>
          </div>
        </div>
      }
      resultsSlot={
        conversionResult ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            {/* Primary Conversion Result */}
            <div className="rounded-2xl bg-inverse p-5 text-inverse-foreground shadow-subtle sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                    Converted Area Result
                  </p>
                  <p
                    data-testid="area-converted-value"
                    className="mt-1.5 font-display text-3xl font-bold text-white sm:text-4xl"
                  >
                    {formatIndianNumber(conversionResult.convertedValue, true)}{" "}
                    <span className="text-xl font-semibold text-inverse-foreground/90">
                      {conversionResult.toUnit.shortLabel}
                    </span>
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {conversionResult.conversionFormulaText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20 print:hidden"
                >
                  {copiedValue ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedValue ? "Copied" : "Copy Result"}</span>
                </button>
              </div>
            </div>

            {/* Regional Land Unit Disclosure whenever regional unit selected */}
            {conversionResult.involvesRegionalUnit ? (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">Regional Land Unit Notice</p>
                  <p>
                    {conversionResult.fromUnit.isRegional
                      ? `${conversionResult.fromUnit.label}: ${conversionResult.fromUnit.regionNote} (${conversionResult.fromUnit.basisDescription}).`
                      : null}{" "}
                    {conversionResult.toUnit.isRegional
                      ? `${conversionResult.toUnit.label}: ${conversionResult.toUnit.regionNote} (${conversionResult.toUnit.basisDescription}).`
                      : null}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Multi-Unit Reference Matrix */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Square Feet</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatIndianNumber(conversionResult.equivalentSqft)} sq.ft.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Square Metres</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatIndianNumber(conversionResult.equivalentSqm)} sq.m.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Square Yards (Gaj)</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatIndianNumber(conversionResult.equivalentSqyd)} sq.yd.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Acres</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatIndianNumber(conversionResult.equivalentAcres, true)} ac
                </p>
              </div>
            </div>

            {/* PHASE 23 — PRICE PER AREA OUTPUT CARD */}
            {pricePerAreaResult ? (
              <div className="space-y-3 rounded-xl border border-border bg-section/60 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-foreground">
                    Comparable Price per Unit ({pricePerAreaResult.areaTypeLabel})
                  </h3>
                  <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    {formatIndianCompactInr(pricePerAreaResult.propertyPriceInr)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] text-muted-foreground">Price / Sq.Ft.</p>
                    <p
                      data-testid="price-per-sqft-value"
                      className="mt-1 font-display text-lg font-bold text-primary"
                    >
                      {formatInrExact(pricePerAreaResult.pricePerSqftInr)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] text-muted-foreground">Price / Sq.M.</p>
                    <p className="mt-1 font-display text-lg font-bold text-primary">
                      {formatInrExact(pricePerAreaResult.pricePerSqmInr)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] text-muted-foreground">Price / Sq.Yd.</p>
                    <p className="mt-1 font-display text-lg font-bold text-primary">
                      {formatInrExact(pricePerAreaResult.pricePerSqydInr)}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  <strong className="text-primary">Comparability Rule:</strong>{" "}
                  {pricePerAreaResult.comparabilityWarning}
                </p>
              </div>
            ) : null}

            <AssumptionDisclosure title="Exact Conversion Standards">
              <p>
                Standard conversions use exact international definitions: 1 sq.yd. = 9 sq.ft., 1 sq.ft. = 0.09290304 sq.m., 1 Acre = 43,560 sq.ft., and 1 Hectare = 10,000 sq.m. Regional units (Bigha, Biswa, Katha, Marla, Kanal, Guntha, Ground, Cent) vary by Indian state and local Tehsil survey records.
              </p>
            </AssumptionDisclosure>

            <CalculatorActionBar summaryText={summaryText} allowShareLink={false} />
          </div>
        ) : (
          <CalculationErrorState
            messages={[pAmount.error].filter((e): e is string => Boolean(e))}
            onReset={handleReset}
          />
        )
      }
    >
      <HowThisWorksSection
        heading="Understanding Indian Land & RERA Area Measurements"
        items={[
          {
            title: "RERA Carpet Area Standard",
            body: "Under RERA, residential apartments in India are legally transacted on Carpet Area—the net usable floor area inside walls—making price per carpet sq.ft. the most transparent comparison benchmark.",
          },
          {
            title: "Why Regional Units Require a State",
            body: "A Bigha in West Bengal is 14,400 sq.ft., whereas a Western UP Pucca Bigha is 27,225 sq.ft. and a Himachal Bigha is 8,712 sq.ft. Always verify your deed's exact revenue unit.",
          },
          {
            title: "Avoid Mixing Area Bases",
            body: "A ₹10,000/sq.ft. rate on Super Built-up Area with 30% loading is equivalent to ₹13,000/sq.ft. on Carpet Area. Always match the area type before comparing two listings.",
          },
        ]}
        limitationNote="For sale deeds, mutations, and land surveys, always confirm official area figures on the registered conveyance deed, RERA brochure, or state revenue records (7/12, Jamabandi, Khatauni, RTC)."
      />
    </CalculatorShell>
  );
}

// ---------------------------------------------------------------------------
// PHASES 24–25 — GROSS & UNLEVERED NET RENTAL YIELD CALCULATOR
// ---------------------------------------------------------------------------

const DEF_YIELD_PRICE = "12000000";
const DEF_YIELD_RENT = "42000";
const DEF_YIELD_MAINT = "48000";
const DEF_YIELD_OTHER = "12000";
const DEF_YIELD_VACANCY = "1";

export function RentalYieldCalculatorClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const [priceRaw, setPriceRaw] = React.useState(
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? String(Math.round(initialPrefill.priceInr))
      : DEF_YIELD_PRICE
  );
  const [rentRaw, setRentRaw] = React.useState(
    initialPrefill?.monthlyRentInr && initialPrefill.monthlyRentInr > 0
      ? String(Math.round(initialPrefill.monthlyRentInr))
      : DEF_YIELD_RENT
  );
  const [maintRaw, setMaintRaw] = React.useState(
    initialPrefill?.maintenanceMonthlyInr && initialPrefill.maintenanceMonthlyInr > 0
      ? String(Math.round(initialPrefill.maintenanceMonthlyInr * 12))
      : DEF_YIELD_MAINT
  );
  const [otherExpRaw, setOtherExpRaw] = React.useState(DEF_YIELD_OTHER);
  const [vacancyRaw, setVacancyRaw] = React.useState(DEF_YIELD_VACANCY);
  const [acqCostRaw, setAcqCostRaw] = React.useState("0");
  const [includeAcqInDenom, setIncludeAcqInDenom] = React.useState(false);

  const pPrice = React.useMemo(
    () =>
      parseValidatedNumber(priceRaw, {
        label: "Property Purchase Price",
        min: 100_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [priceRaw]
  );
  const pRent = React.useMemo(
    () =>
      parseValidatedNumber(rentRaw, {
        label: "Expected Monthly Rent",
        min: 0,
        max: 50_000_000,
      }),
    [rentRaw]
  );
  const pMaint = React.useMemo(
    () =>
      parseValidatedNumber(maintRaw, {
        label: "Annual Maintenance Costs",
        min: 0,
        max: 50_000_000,
        required: false,
      }),
    [maintRaw]
  );
  const pOther = React.useMemo(
    () =>
      parseValidatedNumber(otherExpRaw, {
        label: "Annual Property Tax & Other Expenses",
        min: 0,
        max: 50_000_000,
        required: false,
      }),
    [otherExpRaw]
  );
  const pVacancy = React.useMemo(
    () =>
      parseValidatedNumber(vacancyRaw, {
        label: "Expected Vacancy (Months/Year)",
        min: 0,
        max: 11.5,
        maxDecimals: 1,
        required: false,
      }),
    [vacancyRaw]
  );
  const pAcq = React.useMemo(
    () =>
      parseValidatedNumber(acqCostRaw, {
        label: "Acquisition Costs (Stamp Duty, Registration, Brokerage)",
        min: 0,
        max: 5_000_000_000,
        required: false,
      }),
    [acqCostRaw]
  );

  const errors = [
    pPrice.error,
    pRent.error,
    pMaint.error,
    pOther.error,
    pVacancy.error,
    pAcq.error,
  ].filter((e): e is string => Boolean(e));

  const result = React.useMemo(() => {
    if (errors.length > 0 || !pPrice.value || pRent.value === null) return null;
    try {
      return calculateDetailedRentalYield({
        propertyPurchasePriceInr: pPrice.value,
        monthlyRentInr: pRent.value,
        annualMaintenanceInr: pMaint.value ?? 0,
        annualOtherExpensesInr: pOther.value ?? 0,
        vacancyMonthsPerYear: pVacancy.value ?? 0,
        acquisitionCostsInr: pAcq.value ?? 0,
        includeAcquisitionCostsInDenominator: includeAcqInDenom,
      });
    } catch {
      return null;
    }
  }, [
    errors.length,
    pPrice.value,
    pRent.value,
    pMaint.value,
    pOther.value,
    pVacancy.value,
    pAcq.value,
    includeAcqInDenom,
  ]);

  // Quick stress scenario (+1 extra vacant month)
  const stressVacancyResult = React.useMemo(() => {
    if (!result || !pPrice.value || pRent.value === null) return null;
    const higherVacancy = Math.min(11, (pVacancy.value ?? 0) + 1);
    try {
      return calculateDetailedRentalYield({
        propertyPurchasePriceInr: pPrice.value,
        monthlyRentInr: pRent.value,
        annualMaintenanceInr: pMaint.value ?? 0,
        annualOtherExpensesInr: pOther.value ?? 0,
        vacancyMonthsPerYear: higherVacancy,
        acquisitionCostsInr: pAcq.value ?? 0,
        includeAcquisitionCostsInDenominator: includeAcqInDenom,
      });
    } catch {
      return null;
    }
  }, [result, pPrice.value, pRent.value, pMaint.value, pOther.value, pVacancy.value, pAcq.value, includeAcqInDenom]);

  const handleReset = () => {
    setPriceRaw(DEF_YIELD_PRICE);
    setRentRaw(DEF_YIELD_RENT);
    setMaintRaw(DEF_YIELD_MAINT);
    setOtherExpRaw(DEF_YIELD_OTHER);
    setVacancyRaw(DEF_YIELD_VACANCY);
    setAcqCostRaw("0");
    setIncludeAcqInDenom(false);
  };

  const summaryText = result
    ? `property25 — Rental Yield Analysis (Illustrative)\nProperty Price: ${formatInrExact(result.propertyPurchasePriceInr)}\nGross Annual Rent: ${formatInrExact(result.grossAnnualRentInr)}\nEffective Annual Rent (${result.assumptions.occupancyPct}% occupied): ${formatInrExact(result.effectiveAnnualRentInr)}\nAnnual Operating Costs: ${formatInrExact(result.totalAnnualOperatingExpensesInr)}\nNet Operating Income (NOI): ${formatInrExact(result.netOperatingIncomeInr)}\nGross Rental Yield: ${result.grossYieldPct}%\nIllustrative Net Rental Yield (${result.denominatorBasisLabel}): ${result.netYieldPct}%`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/rental-yield-calculator"
      badge="Cashflow Analysis"
      badgeIcon={<TrendingUp className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
      breadcrumbLabel="Rental Yield Calculator"
      title="Gross & Net Rental Yield Calculator"
      description="Evaluate gross rental yield vs unlevered net operating yield after society maintenance, municipal property tax, vacancy assumptions, and optional acquisition costs."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Property &amp; Rental Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Every operating assumption stays visible and editable
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="ry-price"
            label="Property Purchase Price"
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

          <NumericFieldWithSlider
            id="ry-rent"
            label="Expected Monthly Rent"
            rawValue={rentRaw}
            onRawChange={setRentRaw}
            numericValue={pRent.value}
            prefix="₹"
            sliderMin={5_000}
            sliderMax={500_000}
            sliderStep={1_000}
            sliderMinLabel="₹5,000"
            sliderMaxLabel="₹5 Lakh"
            compactDisplayMode="INR_COMPACT"
            error={pRent.error}
            sliderAriaLabel="Monthly Rent Range Control"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumericFieldWithSlider
              id="ry-maint"
              label="Annual Maintenance Costs"
              rawValue={maintRaw}
              onRawChange={setMaintRaw}
              numericValue={pMaint.value}
              prefix="₹"
              sliderMin={0}
              sliderMax={500_000}
              sliderStep={2_000}
              sliderMinLabel="₹0"
              sliderMaxLabel="₹5L"
              showSlider={false}
              error={pMaint.error}
              helperText="Society maintenance borne by landlord"
            />
            <NumericFieldWithSlider
              id="ry-other"
              label="Property Tax & Other Annual Costs"
              rawValue={otherExpRaw}
              onRawChange={setOtherExpRaw}
              numericValue={pOther.value}
              prefix="₹"
              sliderMin={0}
              sliderMax={500_000}
              sliderStep={1_000}
              sliderMinLabel="₹0"
              sliderMaxLabel="₹5L"
              showSlider={false}
              error={pOther.error}
              helperText="Municipal tax, insurance, painting, brokerage"
            />
          </div>

          <NumericFieldWithSlider
            id="ry-vacancy"
            label="Vacancy Assumption (Months / Year)"
            rawValue={vacancyRaw}
            onRawChange={setVacancyRaw}
            numericValue={pVacancy.value}
            suffix="Mos/Yr"
            sliderMin={0}
            sliderMax={6}
            sliderStep={0.5}
            sliderMinLabel="0 mos (100%)"
            sliderMaxLabel="6 mos (50%)"
            error={pVacancy.error}
          />

          <div className="space-y-3 rounded-xl border border-border bg-section/60 p-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={includeAcqInDenom}
                onChange={(e) => setIncludeAcqInDenom(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-accent"
              />
              <span>Include Stamp Duty &amp; Acquisition Costs in Net Yield Denominator</span>
            </label>
            {includeAcqInDenom ? (
              <NumericFieldWithSlider
                id="ry-acq"
                label="Total Acquisition Costs (Stamp Duty, Registration, Brokerage)"
                rawValue={acqCostRaw}
                onRawChange={setAcqCostRaw}
                numericValue={pAcq.value}
                prefix="₹"
                sliderMin={0}
                sliderMax={20_000_000}
                sliderStep={50_000}
                sliderMinLabel="₹0"
                sliderMaxLabel="₹2 Cr"
                showSlider={false}
                error={pAcq.error}
              />
            ) : null}
          </div>
        </div>
      }
      resultsSlot={
        result ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-inverse p-5 text-inverse-foreground shadow-subtle sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Gross Rental Yield
                </p>
                <p
                  data-testid="rental-gross-yield"
                  className="mt-1.5 font-display text-3xl font-bold text-white sm:text-4xl"
                >
                  {result.grossYieldPct}%
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Gross Annual Rent ({formatInrExact(result.grossAnnualRentInr)}) ÷ Property Price
                </p>
              </div>
              <div className="border-t border-white/15 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Illustrative Net Rental Yield
                </p>
                <p
                  data-testid="rental-net-yield"
                  className={`mt-1.5 font-display text-3xl font-bold sm:text-4xl ${
                    result.isNegativeCashflow ? "text-amber-300" : "text-emerald-300"
                  }`}
                >
                  {result.netYieldPct}%
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  NOI ({formatInrExact(result.netOperatingIncomeInr)}) ÷{" "}
                  {result.denominatorBasisLabel}
                </p>
              </div>
            </div>

            {result.isNegativeCashflow ? (
              <AssumptionDisclosure title="Negative Operating Cash Flow" tone="amber">
                <p>
                  Entered operating expenses ({formatInrExact(result.totalAnnualOperatingExpensesInr)}) exceed effective annual rental income ({formatInrExact(result.effectiveAnnualRentInr)}), producing negative net operating income.
                </p>
              </AssumptionDisclosure>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Gross Annual Rent</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatInrExact(result.grossAnnualRentInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Effective Rent</p>
                <p className="mt-1 font-display text-sm font-bold text-primary">
                  {formatInrExact(result.effectiveAnnualRentInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Operating Costs</p>
                <p className="mt-1 font-display text-sm font-bold text-amber-700">
                  {formatInrExact(result.totalAnnualOperatingExpensesInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section p-3.5">
                <p className="text-[11px] text-muted-foreground">Net Operating Income</p>
                <p className="mt-1 font-display text-sm font-bold text-emerald-700">
                  {formatInrExact(result.netOperatingIncomeInr)}
                </p>
              </div>
            </div>

            <HorizontalComparisonBars
              title="Annual Rental Income vs Operating Deductions"
              items={[
                {
                  id: "gross",
                  label: "Gross Annual Rent (12 months)",
                  value: result.grossAnnualRentInr,
                  displayValue: formatInrExact(result.grossAnnualRentInr),
                  colorClass: "bg-primary",
                },
                {
                  id: "effective",
                  label: `Effective Annual Rent (${result.assumptions.occupancyPct}% occupancy)`,
                  value: result.effectiveAnnualRentInr,
                  displayValue: formatInrExact(result.effectiveAnnualRentInr),
                  colorClass: "bg-accent",
                },
                {
                  id: "expenses",
                  label: "Annual Maintenance & Property Expenses",
                  value: result.totalAnnualOperatingExpensesInr,
                  displayValue: formatInrExact(result.totalAnnualOperatingExpensesInr),
                  colorClass: "bg-amber-500",
                },
                {
                  id: "noi",
                  label: "Net Operating Income (Before Tax & Financing)",
                  value: Math.max(0, result.netOperatingIncomeInr),
                  displayValue: formatInrExact(result.netOperatingIncomeInr),
                  colorClass: "bg-emerald-600",
                },
              ]}
            />

            {/* PHASE 25 — TRANSPARENT ASSUMPTIONS PANEL */}
            <div className="space-y-2.5 rounded-xl border border-border bg-section/60 p-4 text-xs">
              <p className="font-semibold text-primary">Transparent Assumptions Panel</p>
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Occupancy Assumption</dt>
                  <dd className="font-medium text-primary">
                    {result.assumptions.occupancyPct}% ({pVacancy.value ?? 0} months vacant/year)
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Investment Denominator</dt>
                  <dd className="font-medium text-primary">
                    {result.denominatorBasisLabel} (
                    {formatInrExact(result.investmentDenominatorInr)})
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-muted-foreground">Financing Exclusion</dt>
                  <dd className="font-medium text-primary">
                    {result.assumptions.financingTreatment}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-muted-foreground">Tax Treatment</dt>
                  <dd className="font-medium text-primary">
                    {result.assumptions.taxTreatment}
                  </dd>
                </div>
              </dl>
              {stressVacancyResult ? (
                <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                  <strong className="text-primary">Vacancy Sensitivity (+1 vacant month):</strong>{" "}
                  Net yield shifts from <strong>{result.netYieldPct}%</strong> to{" "}
                  <strong>{stressVacancyResult.netYieldPct}%</strong> (NOI:{" "}
                  {formatInrExact(stressVacancyResult.netOperatingIncomeInr)}).
                </p>
              ) : null}
            </div>

            <AssumptionDisclosure title="No Guaranteed Rental Returns" tone="amber">
              <p>{result.assumptions.disclaimer}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar summaryText={summaryText} allowShareLink={false} />
          </div>
        ) : (
          <CalculationErrorState messages={errors} onReset={handleReset} />
        )
      }
    >
      <HowThisWorksSection
        heading="How Gross vs Net Rental Yield Works"
        items={[
          {
            title: "Gross Rental Yield Formula",
            body: "Gross Yield (%) = (Monthly Rent × 12 ÷ Property Purchase Price) × 100. It provides a quick top-line ratio before vacancy or landlord expenses.",
          },
          {
            title: "Unlevered Net Yield (NOI Basis)",
            body: "Net Yield deducts vacancy loss, maintenance, municipal taxes, and repairs—never mortgage principal repayment—to measure standalone property operating return.",
          },
          {
            title: "Acquisition Cost Denominator",
            body: "Enabling Stamp Duty & Acquisition Costs in the denominator shows your realistic yield on total capital deployed rather than headline agreement price alone.",
          },
        ]}
        limitationNote="Rental yield is an educational illustration of your entered figures—not an investment recommendation, rental guarantee, or capital appreciation forecast."
      />
    </CalculatorShell>
  );
}
