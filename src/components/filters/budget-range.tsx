"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { CurrencyInput } from "@/components/ui/specialized-inputs";

export type BudgetMode = "SALE" | "RENT";

export interface BudgetRangeValue {
  min?: number;
  max?: number;
}

export interface BudgetRangeProps {
  mode?: BudgetMode;
  value?: BudgetRangeValue;
  defaultValue?: BudgetRangeValue;
  onValueChange?: (next: BudgetRangeValue) => void;
  /** Set false when nested inside FilterGroup which renders its own Clear control */
  showClearButton?: boolean;
  className?: string;
}

const SALE_CONFIG = {
  minBound: 1_000_000, // ₹10 L
  maxBound: 100_000_000, // ₹10 Cr
  step: 500_000, // ₹5 L
  presets: [
    { label: "Under ₹50 L", min: undefined, max: 5_000_000 },
    { label: "₹50 L – ₹1 Cr", min: 5_000_000, max: 10_000_000 },
    { label: "₹1 Cr – ₹2.5 Cr", min: 10_000_000, max: 25_000_000 },
    { label: "₹2.5 Cr+", min: 25_000_000, max: undefined },
  ],
} as const;

const RENT_CONFIG = {
  minBound: 5_000, // ₹5,000/mo
  maxBound: 300_000, // ₹3 L/mo
  step: 2_500,
  presets: [
    { label: "Under ₹20k/mo", min: undefined, max: 20_000 },
    { label: "₹20k – ₹40k/mo", min: 20_000, max: 40_000 },
    { label: "₹40k – ₹80k/mo", min: 40_000, max: 80_000 },
    { label: "₹80k+/mo", min: 80_000, max: undefined },
  ],
} as const;

function formatBudgetLabel(amount: number | undefined, mode: BudgetMode): string {
  if (amount === undefined) return "Any";
  const formatted = formatIndianPrice(amount);
  return mode === "RENT"
    ? `${formatted.fullFormatted}/mo`
    : formatted.compactFormatted;
}

/**
 * Reusable Indian property budget filter with separate SALE (Lakhs/Crores)
 * and RENT (Monthly ₹/mo) domains, synced dual slider + numeric inputs,
 * min > max validation, and clean presets without fabricated histograms.
 */
export function BudgetRange({
  mode = "SALE",
  value,
  defaultValue = {},
  onValueChange,
  showClearButton = true,
  className,
}: BudgetRangeProps) {
  const cfg = mode === "RENT" ? RENT_CONFIG : SALE_CONFIG;
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<BudgetRangeValue>(defaultValue);
  const current = isControlled ? value : internal;

  const [minDraft, setMinDraft] = React.useState(current.min ? String(current.min) : "");
  const [maxDraft, setMaxDraft] = React.useState(current.max ? String(current.max) : "");
  const [validationError, setValidationError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMinDraft(current.min !== undefined ? String(current.min) : "");
    setMaxDraft(current.max !== undefined ? String(current.max) : "");
    if (
      current.min !== undefined &&
      current.max !== undefined &&
      current.min > current.max
    ) {
      setValidationError("Minimum budget cannot exceed maximum budget.");
    } else {
      setValidationError(null);
    }
  }, [current.max, current.min]);

  const commit = (next: BudgetRangeValue) => {
    if (next.min !== undefined && next.max !== undefined && next.min > next.max) {
      setValidationError("Minimum budget cannot exceed maximum budget.");
      return;
    }
    setValidationError(null);
    if (!isControlled) {
      setInternal(next);
    }
    onValueChange?.(next);
  };

  const sliderMin = current.min ?? cfg.minBound;
  const sliderMax = current.max ?? cfg.maxBound;
  const hasSelection = current.min !== undefined || current.max !== undefined;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold tabular-nums text-foreground">
          {hasSelection
            ? `${formatBudgetLabel(current.min, mode)} — ${formatBudgetLabel(current.max, mode)}`
            : mode === "RENT"
              ? "Any monthly rent"
              : "Any purchase budget"}
        </div>
        {showClearButton && hasSelection ? (
          <Button
            type="button"
            variant="ghost"
            size="compact"
            leadingIcon={<RotateCcw />}
            onClick={() => {
              setMinDraft("");
              setMaxDraft("");
              commit({});
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <Slider
        min={cfg.minBound}
        max={cfg.maxBound}
        step={cfg.step}
        value={[
          Math.max(cfg.minBound, Math.min(cfg.maxBound, sliderMin)),
          Math.max(cfg.minBound, Math.min(cfg.maxBound, sliderMax)),
        ]}
        thumbLabels={[
          mode === "RENT" ? "Minimum monthly rent" : "Minimum budget",
          mode === "RENT" ? "Maximum monthly rent" : "Maximum budget",
        ]}
        onValueChange={(values) => {
          const [nextMin, nextMax] = values;
          if (nextMin === undefined || nextMax === undefined) return;
          commit({
            min: nextMin <= cfg.minBound ? undefined : nextMin,
            max: nextMax >= cfg.maxBound ? undefined : nextMax,
          });
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-muted-foreground">
            {mode === "RENT" ? "Min Rent (INR/mo)" : "Min Budget (INR)"}
          </label>
          <CurrencyInput
            aria-label={mode === "RENT" ? "Minimum monthly rent in INR" : "Minimum budget in INR"}
            placeholder={mode === "RENT" ? "e.g. 20000" : "e.g. 5000000"}
            value={minDraft}
            aria-invalid={Boolean(validationError) || undefined}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "");
              setMinDraft(digits);
              const parsed = digits ? Number(digits) : undefined;
              if (parsed !== undefined && current.max !== undefined && parsed > current.max) {
                setValidationError("Minimum budget cannot exceed maximum budget.");
              } else {
                commit({ min: parsed, max: current.max });
              }
            }}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-muted-foreground">
            {mode === "RENT" ? "Max Rent (INR/mo)" : "Max Budget (INR)"}
          </label>
          <CurrencyInput
            aria-label={mode === "RENT" ? "Maximum monthly rent in INR" : "Maximum budget in INR"}
            placeholder={mode === "RENT" ? "e.g. 60000" : "e.g. 20000000"}
            value={maxDraft}
            aria-invalid={Boolean(validationError) || undefined}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "");
              setMaxDraft(digits);
              const parsed = digits ? Number(digits) : undefined;
              if (current.min !== undefined && parsed !== undefined && current.min > parsed) {
                setValidationError("Minimum budget cannot exceed maximum budget.");
              } else {
                commit({ min: current.min, max: parsed });
              }
            }}
          />
        </div>
      </div>

      {validationError ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {validationError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick budget presets">
        {cfg.presets.map((preset) => {
          const isSelected = current.min === preset.min && current.max === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => commit({ min: preset.min, max: preset.max })}
              className={cn(
                "min-h-9 rounded-md border px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary bg-primary-subtle text-primary"
                  : "border-border bg-surface text-foreground hover:border-secondary hover:bg-section"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
