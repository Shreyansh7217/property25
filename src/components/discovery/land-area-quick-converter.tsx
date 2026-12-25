"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Info, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EXTENDED_AREA_UNITS_CATALOG,
  type ExtendedAreaUnitCode,
} from "@/lib/calculators/area-and-yield-engine";

const QUICK_UNIT_CODES: readonly ExtendedAreaUnitCode[] = [
  "SQFT",
  "SQYD",
  "SQM",
  "ACRE",
  "HECTARE",
  "GUNTHA",
  "GROUND",
  "CENT",
  "MARLA_PUNJAB_HARYANA",
  "KANAL_PUNJAB_HARYANA",
  "KATHA_WEST_BENGAL",
  "BIGHA_UP_NCR_PUCCA",
  "BIGHA_RAJASTHAN_PUCCA",
];

function formatConvertedValue(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1000) {
    return value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  if (value >= 1) {
    return value.toLocaleString("en-IN", { maximumFractionDigits: 4 });
  }
  return value.toLocaleString("en-IN", { maximumFractionDigits: 6 });
}

/**
 * Compact Verified Land Area Converter Preview (Property25 Phase 22)
 * - Powered strictly by Property25's verified `EXTENDED_AREA_UNITS_CATALOG` constants.
 * - Explicitly distinguishes standard pan-India units from state-specific regional units
 *   (never assumes a universal nationwide Bigha, Biswa, or Katha).
 */
export function LandAreaQuickConverter({
  initialValue = 1800,
  initialFromUnit = "SQFT",
  initialToUnit = "SQYD",
  compact = false,
}: {
  initialValue?: number;
  initialFromUnit?: ExtendedAreaUnitCode;
  initialToUnit?: ExtendedAreaUnitCode;
  compact?: boolean;
}) {
  const units = React.useMemo(
    () =>
      QUICK_UNIT_CODES.map((code) =>
        EXTENDED_AREA_UNITS_CATALOG.find((u) => u.code === code)
      ).filter((u): u is NonNullable<typeof u> => Boolean(u)),
    []
  );

  const [inputStr, setInputStr] = React.useState(String(initialValue));
  const [fromUnit, setFromUnit] = React.useState<ExtendedAreaUnitCode>(initialFromUnit);
  const [toUnit, setToUnit] = React.useState<ExtendedAreaUnitCode>(initialToUnit);

  const parsedValue = Number(inputStr.replace(/,/g, "").trim());
  const isValid = inputStr.trim() !== "" && Number.isFinite(parsedValue) && parsedValue > 0;

  const fromMeta = units.find((u) => u.code === fromUnit) ?? units[0]!;
  const toMeta = units.find((u) => u.code === toUnit) ?? units[1]!;

  const sqftTotal = isValid ? parsedValue * fromMeta.sqftPerUnit : 0;
  const convertedValue = isValid ? sqftTotal / toMeta.sqftPerUnit : 0;
  const acresEquivalent = isValid ? sqftTotal / 43560 : 0;
  const sqmEquivalent = isValid ? sqftTotal * 0.09290304 : 0;

  const hasRegionalUnit = fromMeta.isRegional || toMeta.isRegional;

  return (
    <section
      aria-labelledby="quick-land-area-converter-heading"
      data-testid="land-area-quick-converter"
      className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verified Land Measurement Utility</span>
          </p>
          <h2
            id="quick-land-area-converter-heading"
            className="mt-1 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
          >
            Quick Land Area Converter
          </h2>
          {!compact ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Convert standard plot units and state-explicit Indian revenue measurements with exact constants.
            </p>
          ) : null}
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="gap-1 rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong hover:bg-warm/45"
        >
          <Link href="/resources/area-converter">
            <span>Full Area Converter</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <label
            htmlFor="quick-area-value"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Plot Area
          </label>
          <input
            id="quick-area-value"
            type="number"
            min="0.01"
            step="any"
            value={inputStr}
            onChange={(e) => setInputStr(e.target.value)}
            aria-invalid={!isValid}
            className="h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 text-sm font-semibold text-foreground tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="quick-area-from"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            From Unit
          </label>
          <div className="relative">
            <select
              id="quick-area-from"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as ExtendedAreaUnitCode)}
              className="h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            >
              {units.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="sm:col-span-5">
          <label
            htmlFor="quick-area-to"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            Convert To
          </label>
          <div className="relative">
            <select
              id="quick-area-to"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value as ExtendedAreaUnitCode)}
              className="h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            >
              {units.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Live Output Strip */}
      <div
        aria-live="polite"
        className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-warm/50 p-4 sm:flex-row sm:items-center"
      >
        {isValid ? (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Converted Measurement
              </p>
              <p
                data-testid="quick-area-result"
                className="mt-0.5 font-display text-xl font-bold text-foreground tabular-nums sm:text-2xl"
              >
                {formatConvertedValue(convertedValue)}{" "}
                <span className="text-base font-semibold text-slate-blue-700">
                  {toMeta.shortLabel}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span>
                <strong className="text-foreground">
                  {formatConvertedValue(sqftTotal)}
                </strong>{" "}
                sq.ft.
              </span>
              <span>
                <strong className="text-foreground">
                  {formatConvertedValue(sqmEquivalent)}
                </strong>{" "}
                sq.m.
              </span>
              <span>
                <strong className="text-foreground">
                  {formatConvertedValue(acresEquivalent)}
                </strong>{" "}
                acres
              </span>
            </div>
          </>
        ) : (
          <p role="alert" className="text-xs font-medium text-destructive">
            Enter a valid positive plot area value to calculate conversions.
          </p>
        )}
      </div>

      <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span>
          {hasRegionalUnit
            ? `Regional convention note: ${fromMeta.isRegional ? fromMeta.regionNote : toMeta.regionNote} Local units such as Bigha, Biswa, and Katha vary by state and tehsil — confirm exact deed area on revenue records.`
            : "Standard international & metric definitions: 1 sq.yd = 9 sq.ft exact · 1 Acre = 43,560 sq.ft exact · 1 Hectare = 10,000 sq.m exact. Regional units (Bigha/Biswa/Marla) vary by state."}
        </span>
      </p>
    </section>
  );
}
