"use client";

import * as React from "react";
import { Building2, Clock, Compass, Loader2, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ComboboxInput, ComboboxList, ComboboxOption } from "@/components/ui/combobox";

export type LocationEntityType = "CITY" | "LOCALITY" | "SECTOR" | "PROJECT";

export interface MarketplaceLocationOption {
  id: string;
  name: string;
  secondaryContext: string;
  entityType: LocationEntityType;
  citySlug?: string;
  localitySlug?: string;
}

export interface MarketplaceLocationAutocompleteProps {
  /** Async fetcher supplied by caller (e.g. GET /api/locations/autocomplete); receives AbortSignal */
  fetchSuggestions: (
    query: string,
    signal: AbortSignal
  ) => Promise<readonly MarketplaceLocationOption[]>;
  recentSearches?: readonly MarketplaceLocationOption[];
  selectionMode?: "single" | "multiple";
  maxSelections?: number;
  selectedLocations?: readonly MarketplaceLocationOption[];
  defaultSelectedLocations?: readonly MarketplaceLocationOption[];
  onSelectedLocationsChange?: (next: MarketplaceLocationOption[]) => void;
  placeholder?: string;
  debounceMs?: number;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

function getEntityIcon(entityType: LocationEntityType) {
  switch (entityType) {
    case "PROJECT":
      return <Building2 className="size-4 text-slate-blue-700" aria-hidden="true" />;
    case "SECTOR":
      return <Compass className="size-4 text-slate-blue-700" aria-hidden="true" />;
    default:
      return <MapPin className="size-4 text-slate-blue-700" aria-hidden="true" />;
  }
}

function getEntityBadge(entityType: LocationEntityType): string {
  switch (entityType) {
    case "CITY":
      return "City";
    case "SECTOR":
      return "Sector";
    case "PROJECT":
      return "Project";
    default:
      return "Locality";
  }
}

/**
 * Reusable marketplace LocationAutocomplete component (prepared for Phase 07 Hero & Search).
 * - Supports Cities, Localities, Sectors, and Projects with secondary context
 * - Single or multi-location chip selection
 * - AbortController + monotonic request counter prevents stale async responses
 * - Displays genuine recent searches only when passed by caller (never fabricates history)
 */
export function MarketplaceLocationAutocomplete({
  fetchSuggestions,
  recentSearches = [],
  selectionMode = "multiple",
  maxSelections = 3,
  selectedLocations,
  defaultSelectedLocations = [],
  onSelectedLocationsChange,
  placeholder = "Search city, locality, sector, or project...",
  debounceMs = 220,
  disabled = false,
  ariaLabel = "Search property location",
  className,
}: MarketplaceLocationAutocompleteProps) {
  const inputId = React.useId();
  const listboxId = `${inputId}-listbox`;

  const isControlled = selectedLocations !== undefined;
  const [internalSelected, setInternalSelected] = React.useState<MarketplaceLocationOption[]>([
    ...defaultSelectedLocations,
  ]);
  const selected = isControlled ? selectedLocations : internalSelected;

  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<readonly MarketplaceLocationOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [activeIndex, setActiveIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const requestSeqRef = React.useRef(0);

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

  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setLoading(false);
      setApiError(null);
      return;
    }

    const controller = new AbortController();
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setApiError(null);

    const timer = window.setTimeout(async () => {
      try {
        const rows = await fetchSuggestions(trimmed, controller.signal);
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setSuggestions(rows);
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setApiError(
          err instanceof Error && err.message
            ? err.message
            : "Unable to load location suggestions."
        );
        setSuggestions([]);
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [debounceMs, fetchSuggestions, open, query]);

  const displayedList = query.trim().length > 0 ? suggestions : recentSearches;
  const showingRecents = query.trim().length === 0 && recentSearches.length > 0;

  React.useEffect(() => {
    setActiveIndex(open && displayedList.length > 0 ? 0 : -1);
  }, [displayedList, open]);

  const commitSelected = (next: MarketplaceLocationOption[]) => {
    if (!isControlled) setInternalSelected(next);
    onSelectedLocationsChange?.(next);
  };

  const handleSelectOption = (option: MarketplaceLocationOption) => {
    const alreadySelected = selected.some((item) => item.id === option.id);
    if (selectionMode === "single") {
      commitSelected([option]);
      setQuery(option.name);
      setOpen(false);
      return;
    }

    if (alreadySelected) {
      setQuery("");
      setOpen(false);
      return;
    }

    if (selected.length < maxSelections) {
      commitSelected([...selected, option]);
    }
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  };

  const removeLocation = (id: string) => {
    commitSelected(selected.filter((item) => item.id !== id));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (event.key === "Backspace" && !query && selectionMode === "multiple" && selected.length > 0) {
      const last = selected[selected.length - 1];
      if (last) removeLocation(last.id);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (displayedList.length > 0) {
        setActiveIndex((prev) => (prev + 1) % displayedList.length);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (displayedList.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? displayedList.length - 1 : prev - 1));
      }
      return;
    }
    if (event.key === "Enter" && open && activeIndex >= 0) {
      const target = displayedList[activeIndex];
      if (target) {
        event.preventDefault();
        handleSelectOption(target);
      }
    }
  };

  const activeOptionId =
    open && activeIndex >= 0 && displayedList[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={cn("relative w-full min-w-0", className)}>
      <div
        className={cn(
          "flex min-h-[var(--control-height,44px)] w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-surface px-2.5 py-1.5 transition-[border-color,box-shadow] duration-fast focus-within:border-ring focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1",
          disabled && "cursor-not-allowed bg-disabled opacity-70"
        )}
      >
        <Search className="ml-0.5 size-4 shrink-0 text-slate-blue-700" aria-hidden="true" />

        {selectionMode === "multiple"
          ? selected.map((loc) => (
              <span
                key={loc.id}
                className="inline-flex min-h-7 max-w-[200px] items-center gap-1 rounded border border-primary/25 bg-primary-subtle pl-2 pr-1 text-xs font-semibold text-primary"
              >
                <span className="truncate">{loc.name}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${loc.name}`}
                  onClick={() => removeLocation(loc.id)}
                  className="inline-flex size-5 items-center justify-center rounded text-primary hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))
          : null}

        <ComboboxInput
          ref={inputRef}
          id={inputId}
          value={query}
          disabled={disabled}
          expanded={open}
          listboxId={listboxId}
          activeOptionId={activeOptionId}
          aria-label={ariaLabel}
          placeholder={
            selectionMode === "multiple" && selected.length >= maxSelections
              ? `Maximum ${maxSelections} locations selected`
              : placeholder
          }
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="h-8 min-w-[140px] flex-1 border-0 bg-transparent px-1 py-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        />

        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
        ) : null}

        {(query || selected.length > 0) && !disabled ? (
          <button
            type="button"
            aria-label="Clear location search"
            onClick={() => {
              setQuery("");
              commitSelected([]);
              inputRef.current?.focus();
            }}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-[var(--layer-dropdown,50)] overflow-hidden rounded-lg border border-border bg-surface shadow-dropdown">
          {apiError ? (
            <div role="alert" className="px-4 py-3.5 text-sm font-medium text-destructive">
              {apiError}
            </div>
          ) : loading && displayedList.length === 0 ? (
            <div role="status" className="flex items-center gap-2 px-4 py-3.5 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              <span>Searching matching locations...</span>
            </div>
          ) : displayedList.length === 0 ? (
            <div role="status" className="px-4 py-3.5 text-sm text-muted-foreground">
              {query.trim()
                ? `No matching cities, localities, or projects found for "${query.trim()}".`
                : "Type a city, locality, sector, or project name to search."}
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-1.5 border-b border-border/70 bg-warm px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                {showingRecents ? <Clock className="size-3.5" aria-hidden="true" /> : null}
                <span>{showingRecents ? "Recent Searches" : "Matching Locations"}</span>
              </div>
              <ComboboxList id={listboxId} aria-label="Location suggestions">
                <ul className="py-1">
                  {displayedList.map((option, idx) => {
                    const isSelected = selected.some((item) => item.id === option.id);
                    const isActive = idx === activeIndex;
                    return (
                      <ComboboxOption
                        key={option.id}
                        id={`${listboxId}-opt-${idx}`}
                        selected={isSelected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          handleSelectOption(option);
                        }}
                        className={cn(isActive && !isSelected && "bg-surface-muted")}
                      >
                        <span className="shrink-0">{getEntityIcon(option.entityType)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{option.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {option.secondaryContext}
                          </p>
                        </div>
                        <span className="shrink-0 rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-slate-blue-700">
                          {getEntityBadge(option.entityType)}
                        </span>
                      </ComboboxOption>
                    );
                  })}
                </ul>
              </ComboboxList>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
