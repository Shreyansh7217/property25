"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";

const ANY = "ANY";

export interface RangeSelectorProps {
  /** Used in the accessible names: "Minimum Budget", "Maximum Budget". */
  name: string;
  min?: number;
  max?: number;
  steps: readonly number[];
  format: (value: number) => string;
  onChange: (range: { min?: number; max?: number }) => void;
  /** `plain` drops the field borders so the pair can sit inside a search bar segment. */
  plain?: boolean;
  className?: string;
}

/**
 * A linked minimum and maximum. Options that would put the minimum above the maximum are
 * disabled, so an impossible range cannot be submitted.
 */
export function RangeSelector({ name, min, max, steps, format, onChange, plain, className }: RangeSelectorProps) {
  // A value from a shared link may not be one of the steps; it still has to show in the control.
  const options = [...new Set([...steps, min, max])]
    .filter((value): value is number => value !== undefined)
    .sort((a, b) => a - b);
  const parse = (value: string) => (value === ANY ? undefined : Number(value));
  const triggerClass = plain
    ? "h-6 gap-1 rounded-sm border-0 bg-transparent p-0 text-sm font-semibold tabular-nums hover:text-primary [&>svg]:size-3.5"
    : "h-11 rounded-md bg-surface text-sm font-medium tabular-nums";

  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2", className)}>
      <Select value={min === undefined ? ANY : String(min)} onValueChange={(value) => onChange({ min: parse(value), max })}>
        <SelectTrigger aria-label={`Minimum ${name}`} className={triggerClass}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>No min</SelectItem>
          {options.map((value) => (
            <SelectItem key={value} value={String(value)} disabled={max !== undefined && value >= max}>
              {format(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span aria-hidden="true" className="text-muted-foreground">
        –
      </span>
      <Select value={max === undefined ? ANY : String(max)} onValueChange={(value) => onChange({ min, max: parse(value) })}>
        <SelectTrigger aria-label={`Maximum ${name}`} className={triggerClass}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>No max</SelectItem>
          {options.map((value) => (
            <SelectItem key={value} value={String(value)} disabled={min !== undefined && value <= min}>
              {format(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
