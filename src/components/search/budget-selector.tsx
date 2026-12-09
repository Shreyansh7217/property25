"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BUY_BUDGET_BRACKETS,
  RENT_BUDGET_BRACKETS,
} from "@/lib/constants/marketplace";
import type { TransactionTypeValue } from "@/validations/search";
import { cn } from "@/lib/utils/cn";

export interface BudgetSelectorProps {
  transactionType: TransactionTypeValue;
  minBudget?: number;
  maxBudget?: number;
  onMinBudgetChange: (budget: number | undefined) => void;
  onMaxBudgetChange: (budget: number | undefined) => void;
  className?: string;
}

/**
 * Indian Rupee budget selector adapting automatically between
 * Crore/Lakh purchase brackets and monthly rental brackets.
 */
export function BudgetSelector({
  transactionType,
  minBudget,
  maxBudget,
  onMinBudgetChange,
  onMaxBudgetChange,
  className,
}: BudgetSelectorProps) {
  const isRental = transactionType === "RENT" || transactionType === "PG";
  const brackets = isRental ? RENT_BUDGET_BRACKETS : BUY_BUDGET_BRACKETS;

  return (
    <div className={cn("grid w-full min-w-0 grid-cols-2 gap-1.5 sm:w-[19rem]", className)}>
      <Select
        value={minBudget !== undefined ? String(minBudget) : "ANY"}
        onValueChange={(value) => {
          const parsed = value === "ANY" ? undefined : Number(value);
          onMinBudgetChange(
            parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined
          );
        }}
      >
        <SelectTrigger
          aria-label="Minimum Budget"
          className="h-9 min-w-0 rounded-lg border-border bg-surface text-xs font-medium text-primary shadow-subtle transition-colors duration-fast hover:border-slate-300"
        >
          <SelectValue placeholder="Min budget" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ANY">No minimum</SelectItem>
          {brackets.map((bracket) => (
            <SelectItem key={bracket.value} value={String(bracket.value)}>
              From {bracket.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={maxBudget !== undefined ? String(maxBudget) : "ANY"}
        onValueChange={(value) => {
          const parsed = value === "ANY" ? undefined : Number(value);
          onMaxBudgetChange(
            parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined
          );
        }}
      >
        <SelectTrigger
          aria-label="Maximum Budget"
          className="h-9 min-w-0 rounded-lg border-border bg-surface text-xs font-medium text-primary shadow-subtle transition-colors duration-fast hover:border-slate-300"
        >
          <SelectValue placeholder="Max budget" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ANY">No maximum</SelectItem>
          {brackets.map((bracket) => (
            <SelectItem key={bracket.value} value={String(bracket.value)}>
              Up to {bracket.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
