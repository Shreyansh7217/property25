"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  BHK_OPTIONS,
  POSSESSION_OPTIONS,
} from "@/lib/constants/marketplace";
import type {
  PossessionStatusValue,
  TransactionTypeValue,
} from "@/validations/search";
import { cn } from "@/lib/utils/cn";

export interface FilterSectionProps {
  transactionType: TransactionTypeValue;
  selectedBedrooms: readonly number[];
  onToggleBedroom: (bhk: number) => void;
  possessionStatus?: PossessionStatusValue;
  onPossessionChange: (status: PossessionStatusValue | undefined) => void;
  reraVerifiedOnly: boolean;
  onReraVerifiedChange: (checked: boolean) => void;
  onResetFilters: () => void;
  className?: string;
}

/**
 * Reusable FilterSection component for BHK configuration, possession timeline,
 * and RERA verification filtering.
 */
export function FilterSection({
  transactionType,
  selectedBedrooms,
  onToggleBedroom,
  possessionStatus,
  onPossessionChange,
  reraVerifiedOnly,
  onReraVerifiedChange,
  onResetFilters,
  className,
}: FilterSectionProps) {
  const showBhkFilter =
    transactionType === "BUY" || transactionType === "RENT";

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-md border border-border bg-surface-muted/50 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-4">
        {showBhkFilter ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              BHK:
            </span>
            {BHK_OPTIONS.map((bhk) => {
              const active = selectedBedrooms.includes(bhk.value);
              return (
                <button
                  key={bhk.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleBedroom(bhk.value)}
                  className={cn(
                    "rounded border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  )}
                >
                  {bhk.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {transactionType !== "PG" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Possession:
            </span>
            {POSSESSION_OPTIONS.map((option) => {
              const active = possessionStatus === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onPossessionChange(active ? undefined : option.value)
                  }
                  className={cn(
                    "rounded border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-surface-muted"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
          <Checkbox
            checked={reraVerifiedOnly}
            onCheckedChange={(checked) => onReraVerifiedChange(checked === true)}
          />
          <span>Verified / RERA Registered Only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={onResetFilters}
        className="self-start text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:self-center"
      >
        Reset Filters
      </button>
    </div>
  );
}

