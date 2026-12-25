"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Ruler,
  TrendingUp,
} from "lucide-react";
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
  HorizontalComparisonBars,
  P25_CHART_COLORS,
} from "@/components/calculators/financial-charts";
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
// LAND AREA CONVERTER & PRICE-PER-AREA CALCULATOR
// ---------------------------------------------------------------------------

const STANDARD_UNITS = EXTENDED_AREA_UNITS_CATALOG.filter((u) => !u.isRegional);
const REGIONAL_UNITS = EXTENDED_AREA_UNITS_CATALOG.filter((u) => u.isRegional);

const QUICK_PLOT_PRESETS = [
  { label: "900 sq.ft.", amount: "900", unit: "SQFT" as ExtendedAreaUnitCode },
  { label: "1,200 sq.ft.", amount: "1200", unit: "SQFT" as ExtendedAreaUnitCode },
  { label: "1,800 sq.ft.", amount: "1800", unit: "SQFT" as ExtendedAreaUnitCode },
  { label: "200 sq.yd.", amount: "200", unit: "SQYD" as ExtendedAreaUnitCode },
  { label: "1 Acre", amount: "1", unit: "ACRE" as ExtendedAreaUnitCode },
] as const;

const REFERENCE_REGIONAL_CODES: readonly ExtendedAreaUnitCode[] = [
  "GUNTHA",
  "GROUND",
  "CENT",
  "MARLA_PUNJAB_HARYANA",
  "KANAL_PUNJAB_HARYANA",
  "BIGHA_UP_NCR_PUCCA",
  "BIGHA_WEST_BENGAL",
];

function formatSwapInputValue(exact: number): string {
  if (!Number.isFinite(exact) || exact <= 0) return "0";
  // Trim trailing fractional zeros while keeping high readability for editing
  const rounded = Number(exact.toFixed(6));
  return String(rounded);
}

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

  // Full-precision anchor preserved across consecutive unit swaps to eliminate rounding drift
  const swapAnchorSqftRef = React.useRef<number | null>(null);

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

  const handleManualAmountChange = (nextRaw: string) => {
    swapAnchorSqftRef.current = null;
    setAmountRaw(nextRaw);
  };

  const handleFromUnitChange = (nextUnit: ExtendedAreaUnitCode) => {
    swapAnchorSqftRef.current = null;
    setFromUnit(nextUnit);
  };

  const handlePresetApply = (amount: string, unit: ExtendedAreaUnitCode) => {
    swapAnchorSqftRef.current = null;
    setAmountRaw(amount);
    setFromUnit(unit);
  };

  const conversionResult = React.useMemo(() => {
    if (!pAmount.valid || pAmount.value === null) return null;
    try {
      const fromMeta = EXTENDED_AREA_UNITS_CATALOG.find((u) => u.code === fromUnit);
      const effectiveAmount =
        swapAnchorSqftRef.current !== null && fromMeta
          ? swapAnchorSqftRef.current / fromMeta.sqftPerUnit
          : pAmount.value;
      return convertExtendedPropertyArea({
        amount: effectiveAmount,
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

  /**
   * Precision-preserving unit swap (Prompt 23 Section 34):
   * - Swaps source & destination units.
   * - Preserves the represented physical area using the converted numeric value as new source.
   * - Maintains exact underlying square feet so repeated back-and-forth swaps incur zero drift.
   */
  const handleSwap = () => {
    if (conversionResult && fromUnit !== toUnit) {
      const exactSqft =
        swapAnchorSqftRef.current ??
        conversionResult.inputAmount * conversionResult.fromUnit.sqftPerUnit;
      swapAnchorSqftRef.current = exactSqft;
      const newSourceExact = exactSqft / conversionResult.toUnit.sqftPerUnit;
      setAmountRaw(formatSwapInputValue(newSourceExact));
    }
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
    swapAnchorSqftRef.current = null;
    setAmountRaw("1200");
    setFromUnit("SQFT");
    setToUnit("SQM");
    setPpaPriceRaw("12000000");
    setPpaAreaType("CARPET");
  };

  const referenceRows = React.useMemo(() => {
    if (!conversionResult) return [];
    const totalSqft =
      swapAnchorSqftRef.current ??
      conversionResult.inputAmount * conversionResult.fromUnit.sqftPerUnit;
    const targetUnits = [
      ...STANDARD_UNITS,
      ...REGIONAL_UNITS.filter((u) => REFERENCE_REGIONAL_CODES.includes(u.code)),
    ];
    return targetUnits.map((unit) => {
      const exact = totalSqft / unit.sqftPerUnit;
      return {
        code: unit.code,
        label: unit.label,
        shortLabel: unit.shortLabel,
        regionLabel: unit.regionLabel,
        isRegional: unit.isRegional,
        value: Number(exact.toFixed(exact >= 100 ? 2 : 4)),
      };
    });
  }, [conversionResult]);

  const summaryText = conversionResult
    ? `property25 — Property Area Conversion\nInput: ${formatIndianNumber(conversionResult.inputAmount, true)} ${conversionResult.fromUnit.label}\nConverted: ${formatIndianNumber(conversionResult.convertedValue, true)} ${conversionResult.toUnit.label}\nFormula: ${conversionResult.conversionFormulaText}\nEquivalents: ${conversionResult.equivalentSqft} sq.ft. | ${conversionResult.equivalentSqm} sq.m. | ${conversionResult.equivalentSqyd} sq.yd. | ${conversionResult.equivalentAcres} acres`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/area-converter"
      badge="Exact & Regional Land Units"
      badgeIcon={<Ruler className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />}
      breadcrumbLabel="Area Converter & Price/Sq.Ft."
      title="Indian Property Area Converter & Price-per-Area Calculator"
      description="Convert accurately between Square Feet, Square Metres, Square Yards (Gaj), Acres, Hectares, and verified state-specific Indian revenue units—plus compute comparable rates per sq.ft. by area type."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      workspaceLayout="balanced"
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Measurement Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Regional Indian units always display explicit state conventions
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="area-amount"
            label="Area Value"
            rawValue={amountRaw}
            onRawChange={handleManualAmountChange}
            numericValue={pAmount.value}
            sliderMin={100}
            sliderMax={10_000}
            sliderStep={50}
            sliderMinLabel="100"
            sliderMaxLabel="10,000"
            showSlider={false}
            error={pAmount.error}
          />

          {/* Common Plot Size Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            <span className="mr-1 text-[11px] font-semibold text-muted-foreground">
              Common sizes:
            </span>
            {QUICK_PLOT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePresetApply(preset.amount, preset.unit)}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="area-from-unit"
                className="block text-[13px] font-semibold text-foreground"
              >
                From Unit
              </label>
              <div className="relative">
                <select
                  id="area-from-unit"
                  value={fromUnit}
                  onChange={(e) =>
                    handleFromUnitChange(e.target.value as ExtendedAreaUnitCode)
                  }
                  className="h-12 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-10 text-sm font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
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
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleSwap}
                data-testid="area-swap-units-btn"
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-border bg-warm/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeftRight
                  className="h-3.5 w-3.5 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>Swap Units</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="area-to-unit"
                className="block text-[13px] font-semibold text-foreground"
              >
                To Unit
              </label>
              <div className="relative">
                <select
                  id="area-to-unit"
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value as ExtendedAreaUnitCode)}
                  className="h-12 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-10 text-sm font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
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
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Integrated Price-per-Area Inputs */}
          <div className="space-y-4 border-t border-border pt-5">
            <div>
              <h3 className="font-display text-sm font-bold text-foreground">
                Price per Area Calculator
              </h3>
              <p className="text-[11.5px] text-muted-foreground">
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
                className="block text-[13px] font-semibold text-foreground"
              >
                Area Measurement Type
              </label>
              <div className="relative">
                <select
                  id="ppa-area-type"
                  value={ppaAreaType}
                  onChange={(e) =>
                    setPpaAreaType(e.target.value as PropertyAreaSemanticType)
                  }
                  className="h-12 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-10 text-sm font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                >
                  {(
                    ["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT"] as const
                  ).map((t) => (
                    <option key={t} value={t}>
                      {AREA_SEMANTIC_METADATA[t].label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                  aria-hidden="true"
                />
              </div>
              <p className="text-[11.5px] text-muted-foreground">
                {AREA_SEMANTIC_METADATA[ppaAreaType].explanation}
              </p>
            </div>
          </div>
        </div>
      }
      resultsSlot={
        conversionResult ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            {/* Primary Conversion Result (Warm Ivory Creme + Burgundy Prime Typography) */}
            <CalculatorResultHero
              eyebrow="Converted Area Result"
              valueTestId="area-converted-value"
              value={
                <>
                  {formatIndianNumber(conversionResult.convertedValue, true)}{" "}
                  <span className="text-xl font-semibold text-slate-blue-700 sm:text-2xl">
                    {conversionResult.toUnit.shortLabel}
                  </span>
                </>
              }
              subtitle={conversionResult.conversionFormulaText}
              rightSlot={
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground shadow-subtle transition hover:border-border-strong hover:text-primary print:hidden"
                >
                  {copiedValue ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  )}
                  <span>{copiedValue ? "Copied" : "Copy Result"}</span>
                </button>
              }
            />

            {/* Regional Land Unit Disclosure whenever regional unit selected */}
            {conversionResult.involvesRegionalUnit ? (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-800"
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

            {/* Multi-Unit Standard Reference Tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">Square Feet</p>
                <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatIndianNumber(conversionResult.equivalentSqft)} sq.ft.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">Square Metres</p>
                <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatIndianNumber(conversionResult.equivalentSqm)} sq.m.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Square Yards (Gaj)
                </p>
                <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatIndianNumber(conversionResult.equivalentSqyd)} sq.yd.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">Acres</p>
                <p className="mt-1 font-display text-sm font-bold text-slate-blue-700 tabular-nums">
                  {formatIndianNumber(conversionResult.equivalentAcres, true)} ac
                </p>
              </div>
            </div>

            {/* Comparable Price per Area Output */}
            {pricePerAreaResult ? (
              <div className="space-y-3 rounded-xl border border-border bg-warm/35 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-foreground">
                    Comparable Price per Unit ({pricePerAreaResult.areaTypeLabel})
                  </h3>
                  <span className="rounded-md border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-slate-blue-700 tabular-nums">
                    {formatIndianCompactInr(pricePerAreaResult.propertyPriceInr)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Price / Sq.Ft.
                    </p>
                    <p
                      data-testid="price-per-sqft-value"
                      className="mt-1 font-display text-lg font-bold text-foreground tabular-nums"
                    >
                      {formatInrExact(pricePerAreaResult.pricePerSqftInr)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Price / Sq.M.
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-foreground tabular-nums">
                      {formatInrExact(pricePerAreaResult.pricePerSqmInr)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Price / Sq.Yd.
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-foreground tabular-nums">
                      {formatInrExact(pricePerAreaResult.pricePerSqydInr)}
                    </p>
                  </div>
                </div>

                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  <strong className="font-semibold text-foreground">
                    Comparability Rule:
                  </strong>{" "}
                  {pricePerAreaResult.comparabilityWarning}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <Link
                href="/categories/land-plots"
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-4 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-primary/90"
              >
                <span>Explore Plots &amp; Land</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/properties?purpose=buy&category=land-plots"
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
              >
                <span>Search Plotted Inventory</span>
              </Link>
            </div>

            <AssumptionDisclosure title="Exact Conversion Standards">
              <p>
                Standard conversions use exact international definitions: 1 sq.yd. = 9
                sq.ft., 1 sq.ft. = 0.09290304 sq.m., 1 Acre = 43,560 sq.ft., and 1
                Hectare = 10,000 sq.m. Regional units (Bigha, Biswa, Katha, Marla, Kanal,
                Guntha, Ground, Cent) vary by Indian state and local Tehsil survey
                records.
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
      {/* QUICK AREA CONVERSION REFERENCE TABLE (Prompt 23 Section 35) */}
      {conversionResult && referenceRows.length > 0 ? (
        <section
          aria-labelledby="area-reference-table-heading"
          data-testid="area-conversion-table"
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                Multi-Unit Reference Matrix
              </p>
              <h2
                id="area-reference-table-heading"
                className="mt-1 font-display text-xl font-bold text-foreground"
              >
                Quick Conversion Table for{" "}
                {formatIndianNumber(conversionResult.inputAmount, true)}{" "}
                {conversionResult.fromUnit.shortLabel}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Calculated from a single exact base in square feet with state-explicit scope for Indian regional revenue units.
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
              <thead className="bg-warm/55 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold text-foreground">
                    Unit
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-foreground">
                    Converted Value
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-foreground">
                    Applicable Region / Standard
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {referenceRows.map((row) => (
                  <tr key={row.code} className="bg-surface hover:bg-warm/30">
                    <td className="px-4 py-2.5 font-semibold text-foreground">
                      {row.label}
                    </td>
                    <td className="px-4 py-2.5 font-display font-bold text-primary tabular-nums">
                      {formatIndianNumber(row.value, true)} {row.shortLabel}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          row.isRegional
                            ? "border border-border bg-warm/60 text-slate-blue-700"
                            : "bg-section text-muted-foreground"
                        }`}
                      >
                        {row.regionLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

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
// GROSS & UNLEVERED NET RENTAL YIELD CALCULATOR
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
  }, [
    result,
    pPrice.value,
    pRent.value,
    pMaint.value,
    pOther.value,
    pVacancy.value,
    pAcq.value,
    includeAcqInDenom,
  ]);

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
      badgeIcon={<TrendingUp className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />}
      breadcrumbLabel="Rental Yield Calculator"
      title="Gross & Net Rental Yield Calculator"
      description="Evaluate gross rental yield vs unlevered net operating yield after society maintenance, municipal property tax, vacancy assumptions, and optional acquisition costs."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      workspaceLayout="balanced"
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

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <NumericFieldWithSlider
              id="ry-maint"
              label="Annual Maintenance"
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
              label="Property Tax & Other"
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

          <div className="space-y-3 rounded-xl border border-border bg-warm/35 p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-foreground">
              <input
                type="checkbox"
                checked={includeAcqInDenom}
                onChange={(e) => setIncludeAcqInDenom(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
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
            {/* Warm Ivory Creme Dual Yield Header — Zero Arbitrary Green Investment Grading */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-warm/65 p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Estimated Gross Rental Yield
                </p>
                <p
                  data-testid="rental-gross-yield"
                  className="mt-1.5 font-display text-3xl font-extrabold text-primary tabular-nums sm:text-[42px] sm:leading-[1.1]"
                >
                  {result.grossYieldPct}%
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                  Gross Annual Rent ({formatInrExact(result.grossAnnualRentInr)}) ÷
                  Property Price
                </p>
              </div>
              <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Illustrative Net Rental Yield
                </p>
                <p
                  data-testid="rental-net-yield"
                  className={`mt-1.5 font-display text-3xl font-extrabold tabular-nums sm:text-[42px] sm:leading-[1.1] ${
                    result.isNegativeCashflow ? "text-destructive" : "text-slate-blue-700"
                  }`}
                >
                  {result.netYieldPct}%
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                  NOI ({formatInrExact(result.netOperatingIncomeInr)}) ÷{" "}
                  {result.denominatorBasisLabel}
                </p>
              </div>
            </div>

            {result.isNegativeCashflow ? (
              <AssumptionDisclosure title="Negative Operating Cash Flow" tone="amber">
                <p>
                  Entered operating expenses (
                  {formatInrExact(result.totalAnnualOperatingExpensesInr)}) exceed
                  effective annual rental income (
                  {formatInrExact(result.effectiveAnnualRentInr)}), producing negative
                  net operating income.
                </p>
              </AssumptionDisclosure>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Gross Annual Rent
                </p>
                <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatInrExact(result.grossAnnualRentInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Effective Rent
                </p>
                <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
                  {formatInrExact(result.effectiveAnnualRentInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Operating Costs
                </p>
                <p className="mt-1 font-display text-sm font-bold text-slate-blue-700 tabular-nums">
                  {formatInrExact(result.totalAnnualOperatingExpensesInr)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Net Operating Income
                </p>
                <p
                  className={`mt-1 font-display text-sm font-bold tabular-nums ${
                    result.isNegativeCashflow ? "text-destructive" : "text-primary"
                  }`}
                >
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
                  colorHex: P25_CHART_COLORS.primary,
                },
                {
                  id: "effective",
                  label: `Effective Annual Rent (${result.assumptions.occupancyPct}% occupancy)`,
                  value: result.effectiveAnnualRentInr,
                  displayValue: formatInrExact(result.effectiveAnnualRentInr),
                  colorHex: P25_CHART_COLORS.secondary,
                },
                {
                  id: "expenses",
                  label: "Annual Maintenance & Property Expenses",
                  value: result.totalAnnualOperatingExpensesInr,
                  displayValue: formatInrExact(result.totalAnnualOperatingExpensesInr),
                  colorHex: P25_CHART_COLORS.deepSlate,
                },
                {
                  id: "noi",
                  label: "Net Operating Income (Before Tax & Financing)",
                  value: Math.max(0, result.netOperatingIncomeInr),
                  displayValue: formatInrExact(result.netOperatingIncomeInr),
                  colorHex: P25_CHART_COLORS.primary,
                },
              ]}
            />

            {/* Transparent Assumptions Panel */}
            <div className="space-y-2.5 rounded-xl border border-border bg-warm/35 p-4 text-xs">
              <p className="font-semibold text-foreground">Transparent Assumptions Panel</p>
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    Occupancy Assumption
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {result.assumptions.occupancyPct}% ({pVacancy.value ?? 0} months
                    vacant/year)
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">
                    Investment Denominator
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {result.denominatorBasisLabel} (
                    {formatInrExact(result.investmentDenominatorInr)})
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-muted-foreground">
                    Financing Exclusion
                  </dt>
                  <dd className="font-medium text-foreground">
                    {result.assumptions.financingTreatment}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-muted-foreground">Tax Treatment</dt>
                  <dd className="font-medium text-foreground">
                    {result.assumptions.taxTreatment}
                  </dd>
                </div>
              </dl>
              {stressVacancyResult ? (
                <p className="border-t border-border pt-2 text-[11.5px] text-muted-foreground">
                  <strong className="font-semibold text-foreground">
                    Vacancy Sensitivity (+1 vacant month):
                  </strong>{" "}
                  Net yield shifts from{" "}
                  <strong className="text-foreground tabular-nums">
                    {result.netYieldPct}%
                  </strong>{" "}
                  to{" "}
                  <strong className="text-foreground tabular-nums">
                    {stressVacancyResult.netYieldPct}%
                  </strong>{" "}
                  (NOI:{" "}
                  <span className="tabular-nums">
                    {formatInrExact(stressVacancyResult.netOperatingIncomeInr)}
                  </span>
                  ).
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <Link
                href="/properties?purpose=rent"
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-4 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-primary/90"
              >
                <span>Browse Rental Properties</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/categories/commercial"
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-4 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
              >
                <span>Explore Commercial Lease Spaces</span>
              </Link>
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
