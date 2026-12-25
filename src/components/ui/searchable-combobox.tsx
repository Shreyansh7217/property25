"use client";

import * as React from "react";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ComboboxInput, ComboboxList, ComboboxOption } from "./combobox";

export interface ComboboxOptionItem<TMeta = unknown> {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  meta?: TMeta;
}

export interface SearchableComboboxProps<TMeta = unknown> {
  options?: readonly ComboboxOptionItem<TMeta>[];
  loadOptions?: (
    query: string,
    signal: AbortSignal
  ) => Promise<readonly ComboboxOptionItem<TMeta>[]>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (
    nextValue: string,
    option: ComboboxOptionItem<TMeta> | null
  ) => void;
  placeholder?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  errorMessage?: string;
  debounceMs?: number;
  clearable?: boolean;
  disabled?: boolean;
  error?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Production searchable combobox with sync/async loading, debouncing,
 * AbortController stale-response protection, keyboard navigation (Arrow/Enter/Escape),
 * clearable selection, and grouped listbox rendering.
 */
export function SearchableCombobox<TMeta = unknown>({
  options: staticOptions = [],
  loadOptions,
  value,
  defaultValue = "",
  onValueChange,
  placeholder = "Search options...",
  emptyMessage = "No matching options found.",
  loadingMessage = "Searching...",
  errorMessage = "Unable to load suggestions right now.",
  debounceMs = 220,
  clearable = true,
  disabled = false,
  error = false,
  id,
  name,
  ariaLabel,
  className,
}: SearchableComboboxProps<TMeta>) {
  const generatedId = React.useId();
  const inputId = id ?? `p25-combobox-${generatedId}`;
  const listboxId = `${inputId}-listbox`;

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const selectedValue = isControlled ? value : internalValue;

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [asyncOptions, setAsyncOptions] = React.useState<readonly ComboboxOptionItem<TMeta>[]>(
    staticOptions
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const requestCounterRef = React.useRef(0);

  const allKnownOptions = loadOptions ? asyncOptions : staticOptions;
  const selectedOption =
    allKnownOptions.find((opt) => opt.value === selectedValue) ??
    staticOptions.find((opt) => opt.value === selectedValue) ??
    null;

  // Keep input text synced when closed and selection exists
  React.useEffect(() => {
    if (!open) {
      setQuery(selectedOption?.label ?? "");
    }
  }, [open, selectedOption]);

  // Outside click dismissal
  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  // Async option loading with debounce + AbortController + monotonic sequence guard
  React.useEffect(() => {
    if (!loadOptions || !open) return;
    const controller = new AbortController();
    const requestId = ++requestCounterRef.current;

    setIsLoading(true);
    setFetchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const result = await loadOptions(query, controller.signal);
        if (controller.signal.aborted || requestId !== requestCounterRef.current) {
          return;
        }
        setAsyncOptions(result);
        setIsLoading(false);
      } catch (err) {
        if (controller.signal.aborted || requestId !== requestCounterRef.current) {
          return;
        }
        setFetchError(err instanceof Error && err.message ? err.message : errorMessage);
        setIsLoading(false);
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [debounceMs, errorMessage, loadOptions, open, query]);

  const filteredOptions = React.useMemo(() => {
    if (loadOptions) return asyncOptions;
    const q = query.trim().toLowerCase();
    if (!q) return staticOptions;
    return staticOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description?.toLowerCase().includes(q) ?? false) ||
        (opt.group?.toLowerCase().includes(q) ?? false)
    );
  }, [asyncOptions, loadOptions, query, staticOptions]);

  // Reset highlighted index when filtered options shift
  React.useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      return;
    }
    const firstEnabled = filteredOptions.findIndex((o) => !o.disabled);
    setActiveIndex(firstEnabled);
  }, [filteredOptions, open]);

  const commitSelection = (option: ComboboxOptionItem<TMeta> | null) => {
    const nextVal = option?.value ?? "";
    if (!isControlled) {
      setInternalValue(nextVal);
    }
    onValueChange?.(nextVal, option);
    setQuery(option?.label ?? "");
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
        setQuery(selectedOption?.label ?? "");
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (filteredOptions.length === 0) return;
      let next = activeIndex;
      for (let i = 0; i < filteredOptions.length; i += 1) {
        next = (next + 1) % filteredOptions.length;
        if (!filteredOptions[next]?.disabled) break;
      }
      setActiveIndex(next);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (filteredOptions.length === 0) return;
      let next = activeIndex <= 0 ? filteredOptions.length - 1 : activeIndex - 1;
      for (let i = 0; i < filteredOptions.length; i += 1) {
        if (!filteredOptions[next]?.disabled) break;
        next = next <= 0 ? filteredOptions.length - 1 : next - 1;
      }
      setActiveIndex(next);
      return;
    }

    if (event.key === "Enter" && open) {
      const candidate = filteredOptions[activeIndex];
      if (candidate && !candidate.disabled) {
        event.preventDefault();
        commitSelection(candidate);
      }
    }
  };

  // Group options while keeping original flat indices for keyboard navigation
  const grouped = React.useMemo(() => {
    const groups = new Map<string, Array<{ option: ComboboxOptionItem<TMeta>; flatIndex: number }>>();
    filteredOptions.forEach((option, flatIndex) => {
      const groupName = option.group ?? "";
      const bucket = groups.get(groupName) ?? [];
      bucket.push({ option, flatIndex });
      groups.set(groupName, bucket);
    });
    return Array.from(groups.entries());
  }, [filteredOptions]);

  const activeOptionId =
    open && activeIndex >= 0 && filteredOptions[activeIndex]
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={cn("relative min-w-0 w-full", className)}>
      {name ? <input type="hidden" name={name} value={selectedValue} /> : null}
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <ComboboxInput
          ref={inputRef}
          id={inputId}
          value={query}
          disabled={disabled}
          expanded={open}
          listboxId={listboxId}
          activeOptionId={activeOptionId}
          aria-label={ariaLabel}
          aria-invalid={error || undefined}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "pl-9 pr-16",
            error && "border-destructive bg-destructive/5 focus-visible:ring-destructive"
          )}
        />
        <div className="absolute right-1.5 flex items-center gap-0.5">
          {isLoading ? (
            <Loader2 className="mr-1 size-4 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : null}
          {clearable && (query || selectedValue) && !disabled ? (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={() => {
                commitSelection(null);
                inputRef.current?.focus();
              }}
              className="inline-flex size-8 items-center justify-center rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={open ? "Close options" : "Open options"}
            onClick={() => {
              setOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            className="inline-flex size-8 items-center justify-center rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground"
          >
            <ChevronDown
              className={cn("size-4 transition-transform duration-fast", open && "rotate-180")}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-[var(--layer-dropdown,50)] overflow-hidden rounded-lg border border-border bg-surface shadow-dropdown">
          {fetchError ? (
            <div role="alert" className="px-3.5 py-4 text-sm text-destructive">
              {fetchError}
            </div>
          ) : isLoading && filteredOptions.length === 0 ? (
            <div role="status" className="flex items-center gap-2 px-3.5 py-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>{loadingMessage}</span>
            </div>
          ) : filteredOptions.length === 0 ? (
            <div role="status" className="px-3.5 py-4 text-sm text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            <ComboboxList id={listboxId} aria-label={ariaLabel ?? "Options"}>
              {grouped.map(([groupName, entries]) => (
                <div key={groupName || "ungrouped"}>
                  {groupName ? (
                    <div className="border-b border-border/60 bg-warm px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                      {groupName}
                    </div>
                  ) : null}
                  <ul className="py-1">
                    {entries.map(({ option, flatIndex }) => {
                      const isSelected = option.value === selectedValue;
                      const isActive = flatIndex === activeIndex;
                      return (
                        <ComboboxOption
                          key={option.value}
                          id={`${listboxId}-option-${flatIndex}`}
                          selected={isSelected}
                          aria-disabled={option.disabled || undefined}
                          onMouseEnter={() => {
                            if (!option.disabled) setActiveIndex(flatIndex);
                          }}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            if (!option.disabled) commitSelection(option);
                          }}
                          className={cn(
                            isActive && !isSelected && "bg-surface-muted",
                            option.disabled && "cursor-not-allowed opacity-50"
                          )}
                        >
                          {option.icon ? (
                            <span className="shrink-0 text-slate-blue-700 [&_svg]:size-4" aria-hidden="true">
                              {option.icon}
                            </span>
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">{option.label}</p>
                            {option.description ? (
                              <p className="truncate text-xs text-muted-foreground">
                                {option.description}
                              </p>
                            ) : null}
                          </div>
                          {isSelected ? (
                            <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          ) : null}
                        </ComboboxOption>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </ComboboxList>
          )}
        </div>
      ) : null}
    </div>
  );
}
