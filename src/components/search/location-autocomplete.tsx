"use client";

import * as React from "react";
import { Clock, Loader2, Search, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ComboboxInput, ComboboxList } from "@/components/ui/combobox";
import { STATIC_LOCATION_TAXONOMY } from "@/lib/constants/marketplace";
import {
  fetchLocationSuggestions,
  normalizeSearchQuery,
  readCachedLocationSuggestions,
} from "@/lib/search/location-cache";
import {
  clearRecentLocations,
  clearRecentSearches,
  RECENT_SEARCHES_UPDATED_EVENT,
  readRecentLocations,
  readRecentSearches,
  removeRecentLocation,
  removeRecentSearch,
  saveRecentLocation,
  type RecentSearchRecord,
} from "@/lib/search/recent-searches";
import { SearchSuggestionRow } from "@/components/search/search-suggestion-row";
import {
  SearchEmptyState,
  SearchErrorState,
  SearchLoadingState,
} from "@/components/search/search-states";
import type { LocationSuggestionItem } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface LocationAutocompleteProps {
  city?: string;
  value: string;
  onChange: (nextValue: string) => void;
  onSelectSuggestion?: (suggestion: LocationSuggestionItem) => void;
  onRestoreRecentSearch?: (url: string) => void;
  onBroadenToAllIndia?: () => void;
  placeholder?: string;
  label?: string | null;
  id?: string;
  className?: string;
  inputClassName?: string;
  showRecent?: boolean;
  /** Renders results inline (non-popover) for dedicated full-screen MobileSearchOverlay */
  inlineResults?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  debounceMs?: number;
  /** Also suggest builders, societies and property references. Their items carry `href`. */
  directory?: boolean;
  /** Classes for the floating results panel, e.g. when it should be wider than the field. */
  panelClassName?: string;
  /** Hide when a neighbouring control already shows the city. */
  showCityBadge?: boolean;
}

function filterLocalSuggestions(
  query: string,
  city?: string
): LocationSuggestionItem[] {
  const normalizedQuery = normalizeSearchQuery(query).toLowerCase();
  const normalizedCity =
    city && city !== "ALL_INDIA" ? normalizeSearchQuery(city).toLowerCase() : undefined;

  if (!normalizedQuery) return [];

  return STATIC_LOCATION_TAXONOMY.filter((item) => {
    if (
      normalizedCity &&
      item.city.toLowerCase() !== normalizedCity &&
      !item.city.toLowerCase().includes(normalizedQuery)
    ) {
      return false;
    }
    return (
      item.locality.toLowerCase().includes(normalizedQuery) ||
      item.city.toLowerCase().includes(normalizedQuery) ||
      (item.subLocality?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (item.pincode?.includes(normalizedQuery) ?? false)
    );
  }).slice(0, 6);
}

export interface LocationSuggestionGroupProps {
  title: string;
  items: readonly LocationSuggestionItem[];
  startIndex: number;
  highlightedIndex: number;
  selectedId?: string;
  query: string;
  inputId: string;
  onHighlight: (idx: number) => void;
  onSelect: (item: LocationSuggestionItem) => void;
}

/**
 * Accessible grouped suggestion section rendered inside LocationAutocomplete.
 * Never displays empty group headings.
 */
export function LocationSuggestionGroup({
  title,
  items,
  startIndex,
  highlightedIndex,
  selectedId,
  query,
  inputId,
  onHighlight,
  onSelect,
}: LocationSuggestionGroupProps) {
  if (items.length === 0) return null;

  return (
    <div role="group" aria-label={title}>
      <div className="border-y border-border/60 bg-surface-muted/70 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700 first:border-t-0">
        {title}
      </div>
      <ul role="presentation" className="divide-y divide-border/50">
        {items.map((item, idx) => {
          const globalIndex = startIndex + idx;
          return (
            <SearchSuggestionRow
              key={`${item.kind ?? "loc"}-${item.id}`}
              item={item}
              optionId={`${inputId}-option-${item.id}`}
              query={query}
              isHighlighted={globalIndex === highlightedIndex}
              isCurrentSelection={Boolean(selectedId && selectedId === item.id)}
              onHighlight={() => onHighlight(globalIndex)}
              onSelect={onSelect}
            />
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Unified Pan-India Location Autocomplete Combobox (`LocationAutocomplete` / `LocationCombobox`)
 * Phase 13 — Signature Property25 Intelligent Search:
 * - Queries `/api/locations/suggest` across Cities, Regions, Localities, Sectors,
 *   Districts, States/UTs, and Published Projects with context-keyed LRU caching.
 * - Strict AbortController + monotonic request sequence prevents stale responses
 *   during rapid typing, deletion, or mid-request city changes.
 * - Distinct Loading (3-row skeleton), Empty (recovery actions), and Error (Retry) states.
 * - Privacy-safe browser-local Recent Searches & Recent Locations with individual removal + Clear.
 * - Full WAI-ARIA 1.2 combobox keyboard support (`ArrowDown`, `ArrowUp`, `Home`, `End`, `Enter`, `Escape`).
 * - Supports both desktop popover mode and `inlineResults` full-screen mobile overlay mode.
 */
export function LocationAutocomplete({
  city,
  value,
  onChange,
  onSelectSuggestion,
  onRestoreRecentSearch,
  onBroadenToAllIndia,
  placeholder = "Search city, locality, sector, or project...",
  label = "Search locality, project, or society",
  id: inputId,
  className,
  inputClassName,
  showRecent = true,
  inlineResults = false,
  autoFocus = false,
  disabled = false,
  debounceMs = 220,
  directory = false,
  panelClassName,
  showCityBadge = true,
}: LocationAutocompleteProps) {
  const generatedId = React.useId();
  const id = inputId ?? `location-${generatedId}`;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const requestSeqRef = React.useRef(0);
  const listboxId = `${id}-listbox`;

  const [isOpen, setIsOpen] = React.useState(inlineResults);
  const [highlightedIndex, setHighlightedIndex] = React.useState<number>(-1);
  const [isLoading, setIsLoading] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [retryCounter, setRetryCounter] = React.useState(0);
  const [selectedItem, setSelectedItem] =
    React.useState<LocationSuggestionItem | null>(null);
  const [remoteSuggestions, setRemoteSuggestions] = React.useState<
    LocationSuggestionItem[] | null
  >(null);
  const [recentLocations, setRecentLocations] = React.useState<
    LocationSuggestionItem[]
  >([]);
  const [recentSearches, setRecentSearches] = React.useState<RecentSearchRecord[]>(
    []
  );

  const panelVisible = inlineResults || isOpen;
  // "No match" may only be said once the directory has answered.
  const awaitingAnswer = isLoading || (remoteSuggestions === null && !apiError);
  const normalizedQuery = normalizeSearchQuery(value);

  const refreshRecentHistory = React.useCallback(() => {
    if (!showRecent) return;
    setRecentLocations(readRecentLocations());
    setRecentSearches(readRecentSearches());
  }, [showRecent]);

  React.useEffect(() => {
    refreshRecentHistory();
    if (!showRecent || typeof window === "undefined") return;
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, refreshRecentHistory);
    return () =>
      window.removeEventListener(
        RECENT_SEARCHES_UPDATED_EVENT,
        refreshRecentHistory
      );
  }, [refreshRecentHistory, showRecent]);

  React.useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  const localMatches = React.useMemo(
    () => filterLocalSuggestions(value, city),
    [value, city]
  );

  // Authoritative server suggestions take precedence; localMatches only bridge
  // synchronous pre-debounce feedback when non-empty and no error occurred.
  const suggestions = React.useMemo(() => {
    if (apiError) return [];
    if (remoteSuggestions !== null) return remoteSuggestions;
    return localMatches;
  }, [apiError, remoteSuggestions, localMatches]);

  const groupedSuggestions = React.useMemo(() => {
    const citiesAndRegions: LocationSuggestionItem[] = [];
    const localities: LocationSuggestionItem[] = [];
    const projects: LocationSuggestionItem[] = [];
    const builders: LocationSuggestionItem[] = [];
    const listings: LocationSuggestionItem[] = [];
    const districtsAndStates: LocationSuggestionItem[] = [];

    for (const item of suggestions) {
      if (item.kind === "SEARCH_REGION" || item.kind === "CITY") {
        citiesAndRegions.push(item);
      } else if (item.kind === "PROJECT" || item.kind === "SOCIETY") {
        projects.push(item);
      } else if (item.kind === "BUILDER") {
        builders.push(item);
      } else if (item.kind === "PROPERTY") {
        listings.push(item);
      } else if (item.kind === "DISTRICT" || item.kind === "STATE") {
        districtsAndStates.push(item);
      } else {
        localities.push(item);
      }
    }

    return { citiesAndRegions, localities, projects, builders, listings, districtsAndStates };
  }, [suggestions]);

  const flatOrderedSuggestions = React.useMemo(
    () => [
      ...groupedSuggestions.citiesAndRegions,
      ...groupedSuggestions.localities,
      ...groupedSuggestions.projects,
      ...groupedSuggestions.builders,
      ...groupedSuggestions.listings,
      ...groupedSuggestions.districtsAndStates,
    ],
    [groupedSuggestions]
  );

  // Reset selected badge if parent city changes to a different city
  React.useEffect(() => {
    if (
      selectedItem &&
      city &&
      city !== "ALL_INDIA" &&
      selectedItem.city &&
      selectedItem.city.toLowerCase() !== city.toLowerCase() &&
      selectedItem.slug?.toLowerCase() !== city.toLowerCase()
    ) {
      setSelectedItem(null);
    }
  }, [city, selectedItem]);

  // Debounced, context-cached Pan-India directory query with AbortController + sequence guard
  React.useEffect(() => {
    if (!panelVisible || disabled) return;

    const seq = ++requestSeqRef.current;
    const bypassCache = retryCounter > 0;

    if (!bypassCache) {
      const cached = readCachedLocationSuggestions({
        query: normalizedQuery,
        city,
        limit: 10,
        directory,
      });
      if (cached) {
        setApiError(null);
        setRemoteSuggestions(cached.items);
        setIsLoading(false);
        return;
      }
    }

    let cancelled = false;
    const controller = new AbortController();
    setApiError(null);
    setIsLoading(true);

    const delay = bypassCache ? 0 : normalizedQuery.length === 0 ? 60 : debounceMs;
    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchLocationSuggestions({
          query: normalizedQuery,
          city,
          limit: 10,
          signal: controller.signal,
          bypassCache,
          directory,
        });
        if (cancelled || controller.signal.aborted || seq !== requestSeqRef.current) {
          return;
        }
        setRemoteSuggestions(result.items);
        setApiError(null);
        setIsLoading(false);
      } catch (err) {
        if (
          cancelled ||
          controller.signal.aborted ||
          seq !== requestSeqRef.current ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setRemoteSuggestions(null);
        setApiError(
          err instanceof Error && err.message
            ? err.message
            : "Network error while contacting location directory."
        );
        setIsLoading(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedQuery, city, panelVisible, disabled, debounceMs, retryCounter, directory]);

  // Close popover on outside click (popover mode only)
  React.useEffect(() => {
    if (inlineResults || !isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [inlineResults, isOpen]);

  const handleSelect = (item: LocationSuggestionItem) => {
    if (item.href) {
      setIsOpen(inlineResults);
      setHighlightedIndex(-1);
      onSelectSuggestion?.(item);
      return;
    }
    setSelectedItem(item);
    onChange(item.locality);
    onSelectSuggestion?.(item);
    if (showRecent) {
      setRecentLocations(saveRecentLocation(item));
    }
    if (!inlineResults) {
      setIsOpen(false);
    }
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    requestSeqRef.current += 1;
    setSelectedItem(null);
    setRemoteSuggestions(null);
    setApiError(null);
    setRetryCounter(0);
    onChange("");
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleRetry = () => {
    setApiError(null);
    setRetryCounter((prev) => prev + 1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!panelVisible) {
        setIsOpen(true);
        setHighlightedIndex(flatOrderedSuggestions.length > 0 ? 0 : -1);
      } else {
        setHighlightedIndex((prev) =>
          flatOrderedSuggestions.length === 0
            ? -1
            : (prev + 1) % flatOrderedSuggestions.length
        );
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!panelVisible) {
        setIsOpen(true);
        setHighlightedIndex(
          flatOrderedSuggestions.length > 0
            ? flatOrderedSuggestions.length - 1
            : -1
        );
      } else {
        setHighlightedIndex((prev) =>
          flatOrderedSuggestions.length === 0
            ? -1
            : prev <= 0
              ? flatOrderedSuggestions.length - 1
              : prev - 1
        );
      }
    } else if (
      event.key === "Home" &&
      panelVisible &&
      flatOrderedSuggestions.length > 0
    ) {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (
      event.key === "End" &&
      panelVisible &&
      flatOrderedSuggestions.length > 0
    ) {
      event.preventDefault();
      setHighlightedIndex(flatOrderedSuggestions.length - 1);
    } else if (event.key === "Enter" && panelVisible && highlightedIndex >= 0) {
      const target = flatOrderedSuggestions[highlightedIndex];
      if (target) {
        event.preventDefault();
        handleSelect(target);
      }
    } else if (event.key === "Escape") {
      if (!inlineResults && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    }
  };

  const activeDescendantId =
    panelVisible &&
    highlightedIndex >= 0 &&
    flatOrderedSuggestions[highlightedIndex]
      ? `${id}-option-${flatOrderedSuggestions[highlightedIndex].id}`
      : undefined;

  React.useEffect(() => {
    if (activeDescendantId) {
      document
        .getElementById(activeDescendantId)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeDescendantId]);

  const citiesStart = 0;
  const localitiesStart = groupedSuggestions.citiesAndRegions.length;
  const projectsStart = localitiesStart + groupedSuggestions.localities.length;
  const buildersStart = projectsStart + groupedSuggestions.projects.length;
  const listingsStart = buildersStart + groupedSuggestions.builders.length;
  const districtsStart = listingsStart + groupedSuggestions.listings.length;

  const showEmptyFocusRecents =
    showRecent &&
    normalizedQuery.length === 0 &&
    (recentLocations.length > 0 ||
      (Boolean(onRestoreRecentSearch) && recentSearches.length > 0));

  const renderPanelContent = () => (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border bg-warm/70 px-3.5 py-2 text-xs text-muted-foreground">
        <span className="truncate font-semibold text-foreground">
          {city && city !== "ALL_INDIA"
            ? `Searching in ${city} & Across India`
            : "Pan-India Cities, Localities & Projects"}
        </span>
        <span className="hidden shrink-0 font-medium text-slate-blue-700 sm:inline">
          {apiError
            ? "Connection issue"
            : awaitingAnswer
              ? "Searching..."
              : flatOrderedSuggestions.length > 0
                ? "↑↓ Navigate · Enter Select"
                : "Verified Directory"}
        </span>
      </div>

      {/* Scrollable Body (Bounded <= 380px on desktop popover so dropdown never clips viewport) */}
      <div
        className={cn(
          !inlineResults && "max-h-[380px] overflow-y-auto overscroll-contain"
        )}
      >
        {/* Empty-Focus Recent Searches & Recent Locations (Never crowds live typing) */}
      {showEmptyFocusRecents ? (
        <div className="divide-y divide-border/70 border-b border-border bg-surface">
          {onRestoreRecentSearch && recentSearches.length > 0 ? (
            <div className="px-3.5 py-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>Recent Searches</span>
                </div>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setRecentSearches(clearRecentSearches())}
                  aria-label="Clear recent searches"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-slate-blue-700 transition-colors hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear Recent</span>
                </button>
              </div>
              <ul className="space-y-1">
                {recentSearches.slice(0, 3).map((entry) => (
                  <li
                    key={entry.url}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface-muted/40 pl-2.5 pr-1 py-1 transition-colors hover:border-primary/35 hover:bg-primary-subtle/35"
                  >
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        if (!inlineResults) setIsOpen(false);
                        onRestoreRecentSearch(entry.url);
                      }}
                      className="flex min-h-7 min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    >
                      <Clock
                        className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                        aria-hidden="true"
                      />
                      <span className="truncate">{entry.label}</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setRecentSearches(removeRecentSearch(entry.url));
                      }}
                      aria-label={`Remove recent search ${entry.label}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {recentLocations.length > 0 ? (
            <div className="px-3.5 py-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.09em] text-slate-blue-700">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>Recent Locations</span>
                </div>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setRecentLocations(clearRecentLocations());
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear recent location picks"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-slate-blue-700 transition-colors hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentLocations.map((recent) => (
                  <span
                    key={`recent-${recent.id}`}
                    className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-warm/65 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
                  >
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleSelect(recent)}
                      className="inline-flex min-h-7 items-center gap-1 px-2.5 py-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span>{recent.locality}</span>
                      {recent.city && recent.city !== recent.locality ? (
                        <span className="text-xs text-muted-foreground">
                          · {recent.city}
                        </span>
                      ) : null}
                    </button>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setRecentLocations(removeRecentLocation(recent.id));
                      }}
                      aria-label={`Remove ${recent.locality} from recent locations`}
                      className="inline-flex h-7 w-6 items-center justify-center border-l border-border/60 text-muted-foreground hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Suggestions Body: Error > Loading Skeleton > Grouped List > Empty Recovery */}
      {apiError ? (
        <SearchErrorState message={apiError} onRetry={handleRetry} />
      ) : awaitingAnswer && flatOrderedSuggestions.length === 0 ? (
        <ComboboxList
          id={listboxId}
          aria-label="Location suggestions"
          aria-busy={true}
          className="max-h-none overflow-visible"
        >
          <SearchLoadingState />
        </ComboboxList>
      ) : flatOrderedSuggestions.length > 0 ? (
        <ComboboxList
          id={listboxId}
          aria-label="Location suggestions"
          aria-busy={isLoading}
          className="max-h-none overflow-visible"
        >
          <LocationSuggestionGroup
            title="Cities & Search Regions"
            items={groupedSuggestions.citiesAndRegions}
            startIndex={citiesStart}
            highlightedIndex={highlightedIndex}
            selectedId={selectedItem?.id}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
          <LocationSuggestionGroup
            title="Localities & Sectors"
            items={groupedSuggestions.localities}
            startIndex={localitiesStart}
            highlightedIndex={highlightedIndex}
            selectedId={selectedItem?.id}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
          <LocationSuggestionGroup
            title={directory ? "Projects & Societies" : "Published Projects"}
            items={groupedSuggestions.projects}
            startIndex={projectsStart}
            highlightedIndex={highlightedIndex}
            selectedId={selectedItem?.id}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
          <LocationSuggestionGroup
            title="Builders"
            items={groupedSuggestions.builders}
            startIndex={buildersStart}
            highlightedIndex={highlightedIndex}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
          <LocationSuggestionGroup
            title="Property Reference"
            items={groupedSuggestions.listings}
            startIndex={listingsStart}
            highlightedIndex={highlightedIndex}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
          <LocationSuggestionGroup
            title="Districts & States"
            items={groupedSuggestions.districtsAndStates}
            startIndex={districtsStart}
            highlightedIndex={highlightedIndex}
            selectedId={selectedItem?.id}
            query={value}
            inputId={id}
            onHighlight={setHighlightedIndex}
            onSelect={handleSelect}
          />
        </ComboboxList>
      ) : (
        <SearchEmptyState
          query={normalizedQuery}
          scopedCity={city}
          onClearQuery={normalizedQuery ? handleClear : undefined}
          onBroadenToAllIndia={onBroadenToAllIndia}
        />
      )}
      </div>
    </>
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative min-w-0 flex-1", className)}
      onBlur={
        inlineResults
          ? undefined
          : (event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsOpen(false);
                setHighlightedIndex(-1);
              }
            }
      }
    >
      {label ? (
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-slate-blue-700"
          aria-hidden="true"
        />

        <ComboboxInput
          id={id}
          ref={inputRef}
          type="text"
          disabled={disabled}
          expanded={panelVisible && flatOrderedSuggestions.length > 0}
          listboxId={listboxId}
          activeOptionId={activeDescendantId}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setSelectedItem(null);
            setRemoteSuggestions(null);
            setApiError(null);
            setRetryCounter(0);
            onChange(event.target.value);
            setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(
            "pl-10 pr-12",
            isLoading && value.length > 0 && "pr-16",
            showCityBadge && selectedItem?.city && !inlineResults && "sm:pr-40",
            inputClassName
          )}
        />

        <div className="absolute right-2.5 flex items-center gap-1.5">
          {showCityBadge && selectedItem && selectedItem.city && !inlineResults ? (
            <Badge
              variant="accent"
              className="hidden max-w-[120px] truncate px-2 py-0.5 text-xs sm:inline-flex"
              title={`${selectedItem.locality}, ${selectedItem.city}`}
            >
              {selectedItem.city}
            </Badge>
          ) : null}

          {isLoading ? (
            <Loader2
              className="h-4 w-4 animate-spin text-primary"
              aria-label="Loading location suggestions"
            />
          ) : null}

          {value.length > 0 && !disabled ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selected location"
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Screen reader live announcement */}
      <span className="sr-only" role="status" aria-live="polite">
        {panelVisible
          ? apiError
            ? `Error: ${apiError}`
            : isLoading
              ? "Searching Indian locations..."
              : `${flatOrderedSuggestions.length} location ${flatOrderedSuggestions.length === 1 ? "suggestion" : "suggestions"} available`
          : ""}
      </span>

      {/* Inline Results (Mobile Search Overlay) vs Floating Popover (Desktop) */}
      {inlineResults ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
          {renderPanelContent()}
        </div>
      ) : isOpen ? (
        <div
          className={cn(
            "lsf-dropdown-panel absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-surface shadow-floating",
            panelClassName
          )}
        >
          {renderPanelContent()}
        </div>
      ) : null}
    </div>
  );
}

export { LocationAutocomplete as LocationCombobox };
