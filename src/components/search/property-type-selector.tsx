"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { HeroTypeOption } from "@/lib/search/hero-search-model";
import { cn } from "@/lib/utils/cn";

export interface PropertyTypeSelectorProps {
  options: readonly HeroTypeOption[];
  selected: readonly string[];
  onChange: (next: string[]) => void;
  className?: string;
}

/** Multi-select property type field for the search bar. */
export function PropertyTypeSelector({ options, selected, onChange, className }: PropertyTypeSelectorProps) {
  const chosen = options.filter((option) => selected.includes(option.id));
  const summary =
    chosen.length === 0 ? "Any type" : chosen.length === 1 ? chosen[0]!.label : `${chosen.length} selected`;

  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "group flex min-w-0 items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          className,
        )}
      >
        <span className="min-w-0">
          <span className="block text-xs font-medium text-muted-foreground">Property type</span>
          <span className="block truncate text-sm font-semibold leading-6 text-foreground group-hover:text-primary">
            {summary}
          </span>
        </span>
        <ChevronDown
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-fast group-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-1.5" aria-label="Property types">
        <fieldset>
          <legend className="sr-only">Property types</legend>
          {options.map((option) => (
            <label
              key={option.id}
              className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm font-medium text-foreground transition-colors duration-fast hover:bg-warm"
            >
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={selected.includes(option.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...selected, option.id]
                      : selected.filter((id) => id !== option.id),
                  )
                }
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}
