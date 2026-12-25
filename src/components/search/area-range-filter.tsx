"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  AREA_METRICS,
  AREA_METRIC_LABELS,
  AREA_UNIT_LABELS,
  SEARCH_AREA_UNITS,
} from "@/components/search/filter-helpers";
import {
  AREA_TO_SQFT_MULTIPLIER,
  type AreaMetricValue,
  type QuickSelectRange,
  type SearchAreaUnitValue,
} from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

const BUILDING_AREA_STOPS_SQFT: readonly (number | undefined)[] = [
  undefined,
  400,
  600,
  800,
  1000,
  1250,
  1500,
  1800,
  2200,
  2500,
  3000,
  4000,
  5000,
  7500,
  10000,
  undefined,
];

const PLOT_AREA_STOPS_SQFT: readonly (number | undefined)[] = [
  undefined,
  500,
  1000,
  1500,
  2000,
  2500,
  3500,
  5000,
  7500,
  10000,
  15000,
  25000,
  undefined,
];

function parsePositiveArea(raw: string): {
  value: number | undefined;
  error: string | null;
} {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return { value: undefined, error: null };
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) {
    return {
      value: undefined,
      error: "Area must be a positive number.",
    };
  }
  return { value: num, error: null };
}

function areaToStopIndex(
  val: number | undefined,
  stops: readonly (number | undefined)[],
  edge: "min" | "max"
): number {
  const maxIdx = stops.length - 1;
  if (val === undefined) return edge === "min" ? 0 : maxIdx;
  let bestIdx = edge === "min" ? 1 : maxIdx - 1;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (let i = 1; i < maxIdx; i++) {
    const s = stops[i];
    if (s === undefined) continue;
    const diff = Math.abs(s - val);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  if (edge === "max" && stops[maxIdx - 1] !== undefined && val > stops[maxIdx - 1]!) {
    return maxIdx;
  }
  return bestIdx;
}

export interface AreaRangeFilterProps {
  supportsPlot: boolean;
  areaMetric: AreaMetricValue;
  areaUnit: SearchAreaUnitValue;
  minArea?: number;
  maxArea?: number;
  quickSelectRanges: readonly QuickSelectRange[];
  onChange: (patch: {
    areaMetric?: AreaMetricValue;
    areaUnit?: SearchAreaUnitValue;
    minArea?: number;
    maxArea?: number;
  }) => void;
}

/**
 * Property Area Range Filter (Phase 12 — Concept C):
 * - Explicit measurement basis (Carpet, Built-up, Super Built-up, or Plot Area).
 * - Multi-unit selection (Sq. Ft., Sq. Yd., Sq. Mtr., Acres, Hectares for plots)
 *   with transparent Sq. Ft. conversion preview using backend `AREA_TO_SQFT_MULTIPLIER`.
 * - Non-linear dual-handle slider in Sq. Ft. mode committing only via `onValueCommit`.
 */
export function AreaRangeFilter({
  supportsPlot,
  areaMetric,
  areaUnit,
  minArea,
  maxArea,
  quickSelectRanges,
  onChange,
}: AreaRangeFilterProps) {
  const stops = supportsPlot ? PLOT_AREA_STOPS_SQFT : BUILDING_AREA_STOPS_SQFT;
  const maxStopIdx = stops.length - 1;

  const [minDraft, setMinDraft] = React.useState(
    minArea !== undefined ? String(minArea) : ""
  );
  const [maxDraft, setMaxDraft] = React.useState(
    maxArea !== undefined ? String(maxArea) : ""
  );
  const [sliderIndices, setSliderIndices] = React.useState<[number, number]>(() => [
    areaToStopIndex(minArea, stops, "min"),
    areaToStopIndex(maxArea, stops, "max"),
  ]);
  const [isDragging, setIsDragging] = React.useState(false);

  React.useEffect(() => {
    setMinDraft(minArea !== undefined ? String(minArea) : "");
  }, [minArea]);

  React.useEffect(() => {
    setMaxDraft(maxArea !== undefined ? String(maxArea) : "");
  }, [maxArea]);

  React.useEffect(() => {
    if (!isDragging && areaUnit === "SQFT") {
      setSliderIndices([
        areaToStopIndex(minArea, stops, "min"),
        areaToStopIndex(maxArea, stops, "max"),
      ]);
    }
  }, [minArea, maxArea, areaUnit, stops, isDragging]);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleCommit = (nextMinStr: string, nextMaxStr: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const pMin = parsePositiveArea(nextMinStr);
      const pMax = parsePositiveArea(nextMaxStr);
      if (pMin.error || pMax.error) return;
      if (
        pMin.value !== undefined &&
        pMax.value !== undefined &&
        pMax.value < pMin.value
      ) {
        return;
      }
      if (pMin.value !== minArea || pMax.value !== maxArea) {
        onChange({ minArea: pMin.value, maxArea: pMax.value });
      }
    }, 360);
  };

  const pMin = parsePositiveArea(minDraft);
  const pMax = parsePositiveArea(maxDraft);
  const invertedError =
    !pMin.error &&
    !pMax.error &&
    pMin.value !== undefined &&
    pMax.value !== undefined &&
    pMax.value < pMin.value;

  const areaError =
    pMin.error ??
    pMax.error ??
    (invertedError
      ? "Maximum area must be greater than or equal to minimum area."
      : null);

  const allowedUnits: SearchAreaUnitValue[] = supportsPlot
    ? [...SEARCH_AREA_UNITS]
    : SEARCH_AREA_UNITS.filter((u) => u !== "HECTARE");

  const multiplier = AREA_TO_SQFT_MULTIPLIER[areaUnit];
  const convertedPreview =
    areaUnit !== "SQFT" &&
    !areaError &&
    (pMin.value !== undefined || pMax.value !== undefined)
      ? `${pMin.value !== undefined ? Math.round(pMin.value * multiplier).toLocaleString("en-IN") : "Any"} – ${pMax.value !== undefined ? Math.round(pMax.value * multiplier).toLocaleString("en-IN") : "Any"} sq.ft.`
      : null;

  return (
    <div className="space-y-3">
      {/* Measurement Basis */}
      {!supportsPlot ? (
        <div className="space-y-1.5">
          <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
            Measurement Basis
          </span>
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label="Area measurement basis"
          >
            {AREA_METRICS.filter((m) => m !== "plot").map((metric) => (
              <button
                key={metric}
                type="button"
                aria-pressed={areaMetric === metric}
                onClick={() => onChange({ areaMetric: metric as AreaMetricValue })}
                className={cn(
                  "min-h-8 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  areaMetric === metric
                    ? "border-primary/35 bg-primary-subtle text-primary"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                {AREA_METRIC_LABELS[metric]}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/70 px-2.5 py-1 text-[11px] font-semibold text-foreground">
          <span>Basis: Plot Area</span>
        </div>
      )}

      {/* Area Unit */}
      <div className="space-y-1.5">
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
          Area Unit
        </span>
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label="Area measurement unit"
        >
          {allowedUnits.map((unit) => (
            <button
              key={unit}
              type="button"
              aria-pressed={areaUnit === unit}
              onClick={() => onChange({ areaUnit: unit })}
              className={cn(
                "min-h-8 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                areaUnit === unit
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              {AREA_UNIT_LABELS[unit]}
            </button>
          ))}
        </div>
      </div>

      {/* Non-Linear Area Slider (Sq. Ft. domain, commit-only network updates) */}
      {areaUnit === "SQFT" ? (
        <div className="space-y-1 px-0.5">
          <Slider
            min={0}
            max={maxStopIdx}
            step={1}
            minStepsBetweenThumbs={1}
            value={sliderIndices}
            thumbLabels={[
              `Minimum ${AREA_METRIC_LABELS[areaMetric]} in Sq. Ft.`,
              `Maximum ${AREA_METRIC_LABELS[areaMetric]} in Sq. Ft.`,
            ]}
            thumbValueTexts={[
              stops[sliderIndices[0]] !== undefined
                ? `${stops[sliderIndices[0]]!.toLocaleString("en-IN")} sq.ft.`
                : "Any",
              stops[sliderIndices[1]] !== undefined
                ? `${stops[sliderIndices[1]]!.toLocaleString("en-IN")} sq.ft.`
                : "Any",
            ]}
            onValueChange={(values) => {
              const [lo, hi] = values;
              if (lo === undefined || hi === undefined) return;
              setIsDragging(true);
              setSliderIndices([lo, hi]);
              const nextMin = lo === 0 ? undefined : stops[lo];
              const nextMax = hi === maxStopIdx ? undefined : stops[hi];
              setMinDraft(nextMin !== undefined ? String(nextMin) : "");
              setMaxDraft(nextMax !== undefined ? String(nextMax) : "");
            }}
            onValueCommit={(values) => {
              setIsDragging(false);
              const [lo, hi] = values;
              if (lo === undefined || hi === undefined) return;
              if (timerRef.current) clearTimeout(timerRef.current);
              const nextMin = lo === 0 ? undefined : stops[lo];
              const nextMax = hi === maxStopIdx ? undefined : stops[hi];
              setMinDraft(nextMin !== undefined ? String(nextMin) : "");
              setMaxDraft(nextMax !== undefined ? String(nextMax) : "");
              if (nextMin !== minArea || nextMax !== maxArea) {
                onChange({ minArea: nextMin, maxArea: nextMax });
              }
            }}
          />
          <div
            aria-hidden="true"
            className="flex items-center justify-between text-[10px] font-medium text-muted-foreground tabular-nums"
          >
            <span>Any</span>
            <span>{supportsPlot ? "2,500" : "1,250"}</span>
            <span>{supportsPlot ? "7,500" : "3,000"}</span>
            <span>{supportsPlot ? "25k+ sq.ft." : "10k+ sq.ft."}</span>
          </div>
        </div>
      ) : null}

      {/* Min / Max Numeric Inputs */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
            Min ({AREA_UNIT_LABELS[areaUnit]})
          </span>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Min"
            aria-label={`Minimum ${AREA_METRIC_LABELS[areaMetric]} in ${AREA_UNIT_LABELS[areaUnit]}`}
            aria-invalid={Boolean(areaError)}
            value={minDraft}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMinDraft(nextVal);
              scheduleCommit(nextVal, maxDraft);
            }}
            className="h-9 rounded-lg text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
        <div>
          <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
            Max ({AREA_UNIT_LABELS[areaUnit]})
          </span>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Max"
            aria-label={`Maximum ${AREA_METRIC_LABELS[areaMetric]} in ${AREA_UNIT_LABELS[areaUnit]}`}
            aria-invalid={Boolean(areaError)}
            value={maxDraft}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMaxDraft(nextVal);
              scheduleCommit(minDraft, nextVal);
            }}
            className="h-9 rounded-lg text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
      </div>

      {convertedPreview ? (
        <div className="rounded-md border border-border/80 bg-warm/65 px-2.5 py-1.5 text-[11px] font-semibold text-foreground tabular-nums">
          Equivalent: {convertedPreview}
        </div>
      ) : null}

      {areaError ? (
        <p role="alert" className="text-[11px] font-semibold text-destructive">
          {areaError}
        </p>
      ) : null}

      {quickSelectRanges.length > 0 && areaUnit === "SQFT" ? (
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Preset area ranges"
        >
          {quickSelectRanges.map((range) => {
            const active = minArea === range.min && maxArea === range.max;
            return (
              <button
                key={range.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (timerRef.current) clearTimeout(timerRef.current);
                  const nextMin = active ? undefined : range.min;
                  const nextMax = active ? undefined : range.max;
                  setMinDraft(nextMin !== undefined ? String(nextMin) : "");
                  setMaxDraft(nextMax !== undefined ? String(nextMax) : "");
                  onChange({ minArea: nextMin, maxArea: nextMax });
                }}
                className={cn(
                  "min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary/35 bg-primary-subtle font-semibold text-primary"
                    : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
                )}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span>
          Matches strictly against recorded{" "}
          <strong className="font-semibold text-foreground">
            {AREA_METRIC_LABELS[areaMetric]}
          </strong>{" "}
          converted to Sq. Ft.
        </span>
      </p>
    </div>
  );
}
