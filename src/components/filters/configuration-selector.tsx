"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type ResidentialConfigValue =
  | "STUDIO"
  | "1_RK"
  | "1_BHK"
  | "2_BHK"
  | "3_BHK"
  | "4_BHK"
  | "5_PLUS_BHK";

export const RESIDENTIAL_CONFIG_OPTIONS: readonly {
  value: ResidentialConfigValue;
  label: string;
}[] = [
  { value: "STUDIO", label: "Studio" },
  { value: "1_RK", label: "1 RK" },
  { value: "1_BHK", label: "1 BHK" },
  { value: "2_BHK", label: "2 BHK" },
  { value: "3_BHK", label: "3 BHK" },
  { value: "4_BHK", label: "4 BHK" },
  { value: "5_PLUS_BHK", label: "5+ BHK" },
];

export interface ConfigurationSelectorProps {
  /** Only renders for residential categories; safely returns null for Commercial or Plots/Land */
  category?: "RESIDENTIAL" | "COMMERCIAL" | "PLOTS_LAND" | "PG";
  selectionMode?: "single" | "multiple";
  options?: readonly { value: ResidentialConfigValue; label: string }[];
  value?: readonly ResidentialConfigValue[];
  defaultValue?: readonly ResidentialConfigValue[];
  onValueChange?: (next: ResidentialConfigValue[]) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Reusable Indian residential BHK/Studio/1 RK selector.
 * Automatically suppresses residential configuration controls for commercial or land categories.
 */
export function ConfigurationSelector({
  category = "RESIDENTIAL",
  selectionMode = "multiple",
  options = RESIDENTIAL_CONFIG_OPTIONS,
  value,
  defaultValue = [],
  onValueChange,
  disabled = false,
  className,
}: ConfigurationSelectorProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<ResidentialConfigValue[]>([...defaultValue]);
  const selected = isControlled ? value : internal;

  if (category === "COMMERCIAL" || category === "PLOTS_LAND") {
    return null;
  }

  const toggle = (item: ResidentialConfigValue) => {
    if (disabled) return;
    const isActive = selected.includes(item);
    let next: ResidentialConfigValue[];
    if (selectionMode === "single") {
      next = isActive ? [] : [item];
    } else {
      next = isActive
        ? selected.filter((entry) => entry !== item)
        : [...selected, item];
    }
    if (!isControlled) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <div
      role="group"
      aria-label="Property configuration (BHK)"
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => toggle(option.value)}
            className={cn(
              "inline-flex min-h-10 min-w-[68px] items-center justify-center rounded-md border px-3 text-sm font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
              isSelected
                ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                : "border-border bg-surface text-foreground hover:border-secondary hover:bg-section"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
