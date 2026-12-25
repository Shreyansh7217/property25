"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { formatBudgetLabel } from "@/components/search/filter-helpers";
import type { QuickSelectRange } from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

/**
 * Non-linear discrete Indian real estate budget stops.
 * Index 0 = open minimum (undefined). Last index = open maximum (undefined),
 * ensuring high-value properties above the top stop (e.g. ₹62 Cr) are never excluded.
 */
export const SALE_BUDGET_STOPS: readonly (number | undefined)[] = [
  undefined, // Any
  1_000_000, // ₹10 L
  2_000_000, // ₹20 L
  3_000_000, // ₹30 L
  4_000_000, // ₹40 L
  5_000_000, // ₹50 L
  6_000_000, // ₹60 L
  7_500_000, // ₹75 L
  10_000_000, // ₹1 Cr
  12_500_000, // ₹1.25 Cr
  15_000_000, // ₹1.5 Cr
  20_000_000, // ₹2 Cr
  25_000_000, // ₹2.5 Cr
  30_000_000, // ₹3 Cr
  40_000_000, // ₹4 Cr
  50_000_000, // ₹5 Cr
  75_000_000, // ₹7.5 Cr
  100_000_000, // ₹10 Cr
  150_000_000, // ₹15 Cr
  250_000_000, // ₹25 Cr
  500_000_000, // ₹50 Cr
  undefined, // ₹50 Cr+ (open max)
];

export const RENT_BUDGET_STOPS: readonly (number | undefined)[] = [
  undefined, // Any
  5_000,
  10_000,
  15_000,
  20_000,
  25_000,
  35_000,
  50_000,
  75_000,
  100_000,
  150_000,
  200_000,
  300_000,
  500_000,
  undefined, // ₹5 L+ (open max)
];

const SALE_SCALE_TICKS = ["Any", "₹50 L", "₹2 Cr", "₹10 Cr", "₹50 Cr+"] as const;
const RENT_SCALE_TICKS = ["Any", "₹20K", "₹50K", "₹1.5 L", "₹5 L+"] as const;

function parseBudgetInput(raw: string): {
  value: number | undefined;
  error: string | null;
} {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return { value: undefined, error: null };
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return {
      value: undefined,
      error: "Budget must be a non-negative number in INR.",
    };
  }
  return { value: Math.round(num), error: null };
}

function amountToStopIndex(
  amount: number | undefined,
  stops: readonly (number | undefined)[],
  edge: "min" | "max"
): number {
  const maxIdx = stops.length - 1;
  if (amount === undefined) return edge === "min" ? 0 : maxIdx;

  let bestIdx = edge === "min" ? 1 : maxIdx - 1;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (let i = 1; i < maxIdx; i++) {
    const stopVal = stops[i];
    if (stopVal === undefined) continue;
    const diff = Math.abs(stopVal - amount);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  if (edge === "max" && stops[maxIdx - 1] !== undefined && amount > stops[maxIdx - 1]!) {
    return maxIdx;
  }
  if (edge === "min" && amount === 0) return 0;
  return bestIdx;
}

function formatStopReadable(
  amount: number | undefined,
  isRental: boolean,
  edge: "min" | "max"
): string {
  if (amount === undefined) {
    return edge === "min" ? "Any" : isRental ? "Any / mo" : "Any";
  }
  const base = formatBudgetLabel(amount);
  return isRental ? `${base}/mo` : base;
}

export interface BudgetRangeFilterProps {
  isRental: boolean;
  minPrice?: number;
  maxPrice?: number;
  quickSelectRanges: readonly QuickSelectRange[];
  idPrefix?: string;
  onChange: (next: { minPrice?: number; maxPrice?: number }) => void;
}

/**
 * Intelligent Indian Property Budget Filter (Phase 12 — Concept C):
 * - Non-linear discrete milestone slider (SALE ₹10 L–₹50 Cr+ vs RENT ₹5K–₹5 L+/mo)
 *   committing ONLY via `onValueCommit` to eliminate mid-drag request storms.
 * - Synced exact INR numeric inputs with live Lakh/Crore helper readouts,
 *   debounced commits, and inline `min > max` / invalid numeric validation.
 * - Backend-configured quick budget brackets (zero fake histograms).
 */
export function BudgetRangeFilter({
  isRental,
  minPrice,
  maxPrice,
  quickSelectRanges,
  idPrefix = "filter",
  onChange,
}: BudgetRangeFilterProps) {
  const stops = isRental ? RENT_BUDGET_STOPS : SALE_BUDGET_STOPS;
  const maxStopIdx = stops.length - 1;
  const scaleTicks = isRental ? RENT_SCALE_TICKS : SALE_SCALE_TICKS;

  const [minDraft, setMinDraft] = React.useState(
    minPrice !== undefined ? String(minPrice) : ""
  );
  const [maxDraft, setMaxDraft] = React.useState(
    maxPrice !== undefined ? String(maxPrice) : ""
  );

  // Local slider preview stops while dragging (zero network calls until pointer release)
  const [sliderIndices, setSliderIndices] = React.useState<[number, number]>(() => [
    amountToStopIndex(minPrice, stops, "min"),
    amountToStopIndex(maxPrice, stops, "max"),
  ]);
  const [isDragging, setIsDragging] = React.useState(false);

  React.useEffect(() => {
    setMinDraft(minPrice !== undefined ? String(minPrice) : "");
  }, [minPrice]);

  React.useEffect(() => {
    setMaxDraft(maxPrice !== undefined ? String(maxPrice) : "");
  }, [maxPrice]);

  React.useEffect(() => {
    if (!isDragging) {
      setSliderIndices([
        amountToStopIndex(minPrice, stops, "min"),
        amountToStopIndex(maxPrice, stops, "max"),
      ]);
    }
  }, [minPrice, maxPrice, stops, isDragging]);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleInputCommit = (nextMinStr: string, nextMaxStr: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const parsedMin = parseBudgetInput(nextMinStr);
      const parsedMax = parseBudgetInput(nextMaxStr);
      if (parsedMin.error || parsedMax.error) return;
      if (
        parsedMin.value !== undefined &&
        parsedMax.value !== undefined &&
        parsedMax.value < parsedMin.value
      ) {
        return;
      }
      if (parsedMin.value !== minPrice || parsedMax.value !== maxPrice) {
        onChange({ minPrice: parsedMin.value, maxPrice: parsedMax.value });
      }
    }, 360);
  };

  const parsedMin = parseBudgetInput(minDraft);
  const parsedMax = parseBudgetInput(maxDraft);
  const invertedError =
    !parsedMin.error &&
    !parsedMax.error &&
    parsedMin.value !== undefined &&
    parsedMax.value !== undefined &&
    parsedMax.value < parsedMin.value;

  const activeError =
    parsedMin.error ??
    parsedMax.error ??
    (invertedError
      ? "Maximum budget must be greater than or equal to minimum budget."
      : null);

  const previewMinVal = isDragging ? stops[sliderIndices[0]] : parsedMin.value;
  const previewMaxVal = isDragging ? stops[sliderIndices[1]] : parsedMax.value;
  const hasRangeSelection =
    previewMinVal !== undefined || previewMaxVal !== undefined;

  const summaryText = activeError
    ? "Invalid budget range"
    : hasRangeSelection
      ? `${formatStopReadable(previewMinVal, isRental, "min")} – ${formatStopReadable(previewMaxVal, isRental, "max")}`
      : isRental
        ? "Any monthly rent"
        : "Any purchase budget";

  const minId = `${idPrefix}-min-budget`;
  const maxId = `${idPrefix}-max-budget`;

  return (
    <div className="space-y-3">
      {/* Live Human-Readable Indian Currency Range Summary */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs tabular-nums",
          activeError
            ? "border-destructive/40 bg-destructive/5"
            : "border-border/80 bg-warm/65"
        )}
      >
        <span
          className={cn(
            "font-semibold",
            activeError
              ? "text-destructive"
              : hasRangeSelection
                ? "text-foreground"
                : "text-muted-foreground"
          )}
        >
          {summaryText}
        </span>
        {(minPrice !== undefined || maxPrice !== undefined) ? (
          <button
            type="button"
            onClick={() => {
              if (timerRef.current) clearTimeout(timerRef.current);
              setMinDraft("");
              setMaxDraft("");
              setSliderIndices([0, maxStopIdx]);
              onChange({ minPrice: undefined, maxPrice: undefined });
            }}
            className="text-[11px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Clear
          </button>
        ) : null}
      </div>

      {/* Non-Linear Dual-Handle Range Slider (Commits ONLY on Pointer Release / Keyboard Commit) */}
      <div className="space-y-1 px-0.5">
        <Slider
          min={0}
          max={maxStopIdx}
          step={1}
          minStepsBetweenThumbs={1}
          value={sliderIndices}
          thumbLabels={[
            isRental ? "Minimum monthly rent" : "Minimum purchase budget",
            isRental ? "Maximum monthly rent" : "Maximum purchase budget",
          ]}
          thumbValueTexts={[
            formatStopReadable(stops[sliderIndices[0]], isRental, "min"),
            formatStopReadable(stops[sliderIndices[1]], isRental, "max"),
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
            if (nextMin !== minPrice || nextMax !== maxPrice) {
              onChange({ minPrice: nextMin, maxPrice: nextMax });
            }
          }}
        />
        <div
          aria-hidden="true"
          className="flex items-center justify-between text-[10px] font-medium text-muted-foreground tabular-nums"
        >
          {scaleTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
      </div>

      {/* Synced Exact Numeric INR Inputs with Instant Lakh/Crore Readouts */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor={minId}
            className="mb-1 block text-[11px] font-semibold text-muted-foreground"
          >
            {isRental ? "Min Rent (₹)" : "Min Budget (₹)"}
          </label>
          <Input
            id={minId}
            type="number"
            inputMode="numeric"
            min={0}
            step={isRental ? 1000 : 100000}
            placeholder="Min"
            aria-label="Minimum budget in INR"
            aria-invalid={Boolean(activeError)}
            value={minDraft}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMinDraft(nextVal);
              scheduleInputCommit(nextVal, maxDraft);
            }}
            className="h-9 rounded-lg text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {parsedMin.value !== undefined && !parsedMin.error ? (
            <span className="mt-1 block text-[10.5px] font-semibold text-slate-blue-700 tabular-nums">
              {formatStopReadable(parsedMin.value, isRental, "min")}
            </span>
          ) : null}
        </div>
        <div>
          <label
            htmlFor={maxId}
            className="mb-1 block text-[11px] font-semibold text-muted-foreground"
          >
            {isRental ? "Max Rent (₹)" : "Max Budget (₹)"}
          </label>
          <Input
            id={maxId}
            type="number"
            inputMode="numeric"
            min={0}
            step={isRental ? 1000 : 100000}
            placeholder="Max"
            aria-label="Maximum budget in INR"
            aria-invalid={Boolean(activeError)}
            value={maxDraft}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMaxDraft(nextVal);
              scheduleInputCommit(minDraft, nextVal);
            }}
            className="h-9 rounded-lg text-xs tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {parsedMax.value !== undefined && !parsedMax.error ? (
            <span className="mt-1 block text-[10.5px] font-semibold text-slate-blue-700 tabular-nums">
              {formatStopReadable(parsedMax.value, isRental, "max")}
            </span>
          ) : null}
        </div>
      </div>

      {activeError ? (
        <p role="alert" className="text-[11px] font-semibold text-destructive">
          {activeError}
        </p>
      ) : null}

      {/* Backend-Configured Quick Budget Brackets */}
      {quickSelectRanges.length > 0 ? (
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Preset budget ranges"
        >
          {quickSelectRanges.map((range) => {
            const active =
              !activeError && minPrice === range.min && maxPrice === range.max;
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
                  onChange({ minPrice: nextMin, maxPrice: nextMax });
                }}
                className={cn(
                  "min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
                )}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
