"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { PROPERTY_TYPE_OPTIONS } from "@/lib/constants/marketplace";
import type {
  PropertyTypeValue,
  SearchIntentValue,
  TransactionTypeValue,
} from "@/validations/search";
import { cn } from "@/lib/utils/cn";

export interface PropertyTypeSelectorProps {
  transactionType: TransactionTypeValue;
  intent?: SearchIntentValue;
  selectedTypes: readonly PropertyTypeValue[];
  onToggleType: (type: PropertyTypeValue) => void;
  className?: string;
}

/**
 * Multi-select chip selector for Indian residential, commercial, PG, and plot property types.
 */
export function PropertyTypeSelector({
  transactionType,
  intent,
  selectedTypes,
  onToggleType,
  className,
}: PropertyTypeSelectorProps) {
  const applicableOptions = React.useMemo(
    () =>
      PROPERTY_TYPE_OPTIONS.filter((option) =>
        intent
          ? option.applicableIntents.includes(intent)
          : option.applicableModes.includes(transactionType),
      ),
    [transactionType, intent],
  );

  return (
    <div
      role="group"
      aria-label="Property types"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {applicableOptions.map((option) => {
        const isSelected = selectedTypes.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggleType(option.value)}
            className={cn(
              "inline-flex min-h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isSelected
                ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm",
            )}
          >
            {isSelected ? <Check className="h-3 w-3 shrink-0" aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
