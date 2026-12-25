"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  count?: number;
}

export interface SegmentedControlProps<T extends string = string> {
  options: readonly SegmentedOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  ariaLabel: string;
  size?: "compact" | "default";
  fullWidth?: boolean;
  className?: string;
}

/**
 * Accessible keyboard-navigable segmented control for compact binary/ternary choices
 * (e.g. Buy/Rent, List/Grid/Map view, Monthly/Yearly). Uses both contrast fill and
 * crisp border/weight cues so selected state never relies on color alone.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  ariaLabel,
  size = "default",
  fullWidth = false,
  className,
}: SegmentedControlProps<T>) {
  const isControlled = value !== undefined;
  const fallbackFirst = options.find((opt) => !opt.disabled)?.value;
  const [internalValue, setInternalValue] = React.useState<T | undefined>(
    defaultValue ?? fallbackFirst
  );
  const activeValue = isControlled ? value : internalValue;
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const selectOption = (nextValue: T) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const enabledIndices = options
      .map((opt, idx) => (!opt.disabled ? idx : -1))
      .filter((idx) => idx >= 0);
    if (enabledIndices.length <= 1) return;

    const currentPos = enabledIndices.indexOf(index);
    if (currentPos < 0) return;

    let nextIdx: number | undefined;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      nextIdx = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      nextIdx = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === "Home") {
      event.preventDefault();
      nextIdx = enabledIndices[0];
    } else if (event.key === "End") {
      event.preventDefault();
      nextIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIdx !== undefined) {
      const targetOption = options[nextIdx];
      if (targetOption) {
        selectOption(targetOption.value);
        buttonRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted p-1",
        fullWidth && "flex w-full",
        className
      )}
    >
      {options.map((option, index) => {
        const isSelected = option.value === activeValue;
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttonRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            disabled={option.disabled}
            onClick={() => selectOption(option.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
              size === "compact" ? "min-h-8 px-2.5 text-xs" : "min-h-9 px-3.5 text-sm",
              fullWidth && "flex-1",
              isSelected
                ? "border-primary/25 bg-primary text-primary-foreground shadow-subtle"
                : "border-transparent bg-transparent text-foreground hover:bg-surface/70"
            )}
          >
            {option.icon ? (
              <span className="inline-flex shrink-0 [&_svg]:size-4" aria-hidden="true">
                {option.icon}
              </span>
            ) : null}
            <span>{option.label}</span>
            {option.count !== undefined ? (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] tabular-nums",
                  isSelected
                    ? "bg-primary-foreground/15 text-primary-foreground"
                    : "bg-surface text-muted-foreground"
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
