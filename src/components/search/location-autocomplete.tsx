"use client";

import * as React from "react";
import {
  Building2,
  Clock,
  Compass,
  Landmark,
  Loader2,
  MapPin,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ComboboxInput, ComboboxList, ComboboxOption } from "@/components/ui/combobox";
import { STATIC_LOCATION_TAXONOMY } from "@/lib/constants/marketplace";
import type { LocationSuggestionItem } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface LocationAutocompleteProps {
  city?: string;
  value: string;
  onChange: (nextValue: string) => void;
  onSelectSuggestion?: (suggestion: LocationSuggestionItem) => void;
  placeholder?: string;
  label?: string | null;
  id?: string;
  className?: string;
  inputClassName?: string;
  showRecent?: boolean;
}

const RECENT_STORAGE_KEY = "lsf_recent_locations";

function filterLocalSuggestions(
  query: string,
  city?: string
): LocationSuggestionItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedCity =
    city && city !== "ALL_INDIA" ? city.trim().toLowerCase() : undefined;

  return STATIC_LOCATION_TAXONOMY.filter((item) => {
    if (
      normalizedCity &&
      !normalizedQuery &&
      item.city.toLowerCase() !== normalizedCity
    ) {
      return false;
    }
    if (
      normalizedCity &&
      normalizedQuery &&
      item.city.toLowerCase() !== normalizedCity &&
      !item.city.toLowerCase().includes(normalizedQuery)
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      item.locality.toLowerCase().includes(normalizedQuery) ||
      item.city.toLowerCase().includes(normalizedQuery) ||
      (item.subLocality?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (item.pincode?.includes(normalizedQuery) ?? false)
    );
  }).slice(0, 6);
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-accent-subtle px-0.5 font-semibold text-accent">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function readRecentSelections(): LocationSuggestionItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 4)
      .filter(
        (entry): entry is LocationSuggestionItem =>
          Boolean(
            entry &&
              typeof entry === "object" &&
              "id" in entry &&
              "locality" in entry &&
              "city" in entry
          )
      );
  } catch {
    return [];
  }
}

function persistRecentSelection(item: LocationSuggestionItem) {
  if (typeof window === "undefined") return;
  try {
    const existing = readRecentSelections().filter((entry) => entry.id !== item.id);
    window.localStorage.setItem(
      RECENT_STORAGE_KEY,
      JSON.stringify([item, ...existing].slice(0, 4))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function clearRecentSelections() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function formatSuggestionSubtitle(item: LocationSuggestionItem): string {
  if (item.kind === "CITY") {
    const parts: string[] = [];
    if (item.district) {
      parts.push(`${item.district} District`);
    } else if (item.subLocality) {
      parts.push(item.subLocality);
    }
    if (item.state && item.state !== item.city) {
      parts.push(item.state);
    }
    return parts.join(", ");
  }

  if (item.kind === "SEARCH_REGION") {
    return item.subLocality || "Metropolitan Search Region, India";
  }

  if (item.kind === "DISTRICT") {
    return [item.subLocality || "District", item.state].filter(Boolean).join(", ");
  }

  if (item.kind === "STATE") {
    return item.subLocality || "State / Union Territory";
  }

  if (item.kind === "PROJECT") {
    return [item.subLocality, item.city, item.state].filter(Boolean).join(", ");
  }

  return [
    item.subLocality,
    item.city !== item.locality ? item.city : null,
    item.state,
  ]
    .filter(Boolean)
    .join(", ");
}

function getKindBadgeLabel(kind: LocationSuggestionItem["kind"]): string | null {
  switch (kind) {
    case "SEARCH_REGION":
      return "Region";
    case "CITY":
      return "City";
    case "LOCALITY":
      return "Locality";
    case "SUB_LOCALITY":
      return "Sector";
    case "DISTRICT":
      return "District";
    case "STATE":
      return "State / UT";
    case "PROJECT":
      return "Project";
    default:
      return null;
  }
}

export interface LocationSuggestionGroupProps {
  title: string;
  items: readonly LocationSuggestionItem[];
  startIndex: number;
  highlightedIndex: number;
  query: string;
  inputId: string;
  onHighlight: (idx: number) => void;
  onSelect: (item: LocationSuggestionItem) => void;
}

/**
 * Accessible grouped suggestion list rendered inside LocationAutocomplete / LocationCombobox.
 */
export function LocationSuggestionGroup({
  title,
  items,
  startIndex,
  highlightedIndex,
  query,
  inputId,
  onHighlight,
  onSelect,
}: LocationSuggestionGroupProps) {
  if (items.length === 0) return null;

  return (
    <div role="group" aria-label={title}>
      <div className="bg-section/80 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {title}
      </div>
      <ul role="presentation" className="divide-y divide-border/60">
        {items.map((item, idx) => {
          const globalIndex = startIndex + idx;
          const isHighlighted = globalIndex === highlightedIndex;
          const subtitle = formatSuggestionSubtitle(item);
          const kindLabel = getKindBadgeLabel(item.kind);

          return (
            <ComboboxOption
              key={`${item.kind ?? "loc"}-${item.id}`}
              id={`${inputId}-option-${item.id}`}
              selected={isHighlighted}
              onMouseEnter={() => onHighlight(globalIndex)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelect(item)}
              className="justify-between text-left"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {item.kind === "SEARCH_REGION" || item.kind === "CITY" ? (
                  <Compass
                    className="h-4 w-4 shrink-0 text-supporting"
                    aria-hidden="true"
                  />
                ) : item.kind === "PROJECT" ? (
                  <Building2
                    className="h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                ) : item.kind === "DISTRICT" || item.kind === "STATE" ? (
                  <Landmark
                    className="h-4 w-4 shrink-0 text-ink-slate"
                    aria-hidden="true"
                  />
                ) : (
                  <MapPin
                    className="h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-semibold text-foreground">
                      {renderHighlightedText(item.locality, query)}
                    </p>
                    {item.matchedAlias ? (
                      <Badge
                        variant="outline"
                        className="border-accent/25 bg-surface px-1.5 py-0 text-[10px] font-medium text-accent"
                      >
                        Alias: {item.matchedAlias}
                      </Badge>
                    ) : null}
                  </div>
                  {subtitle ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {kindLabel ? (
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      item.kind === "PROJECT"
                        ? "bg-accent-subtle text-accent"
                        : "bg-section text-muted-foreground"
                    )}
                  >
                    {kindLabel}
                  </span>
                ) : null}
                {item.pincode ? (
                  <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                    {item.pincode}
                  </span>
                ) : null}
              </div>
            </ComboboxOption>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Pan-India Location Autocomplete Combobox (`LocationCombobox`)
 * - Queries MongoDB Atlas `/api/locations/suggest` across 28 States, 8 UTs, 790 Districts,
 *   5,055 Cities/Towns, Localities, Sub-localities, Aliases, and Published Projects.
 * - Distinct groups: Cities & Regions, Localities & Sectors, Published Projects, Districts & States.
 * - Displays canonical hierarchy context (e.g., "Gurugram — Gurugram District, Haryana")
 *   and alias pills (e.g., "Alias: Gurgaon") with zero homonym confusion.
 * - Privacy-conscious Recent Picks stored locally with one-click Clear Recent.
 * - WCAG 2.2 AA combobox roles + ArrowDown/ArrowUp/Home/End/Enter/Escape keyboard navigation.
 */
export function LocationAutocomplete({
  city,
  value,
  onChange,
  onSelectSuggestion,
  placeholder = "Search city, locality, sector, or project...",
  label = "Search locality, project, or society",
  id: inputId,
  className,
  inputClassName,
  showRecent = true,
}: LocationAutocompleteProps) {
  const generatedId = React.useId();
  const id = inputId ?? `location-${generatedId}`;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listboxId = `${id}-listbox`;

  const [isOpen, setIsOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState<number>(-1);
  const [isLoading, setIsLoading] = React.useState(false);
  const [selectedItem, setSelectedItem] =
    React.useState<LocationSuggestionItem | null>(null);
  const [remoteSuggestions, setRemoteSuggestions] = React.useState<
    LocationSuggestionItem[] | null
  >(null);
  const [recentItems, setRecentItems] = React.useState<LocationSuggestionItem[]>(
    []
  );

  React.useEffect(() => {
    if (showRecent) {
      setRecentItems(readRecentSelections());
    }
  }, [showRecent]);

  const localMatches = React.useMemo(
    () => filterLocalSuggestions(value, city),
    [value, city]
  );

  const suggestions = remoteSuggestions ?? localMatches;

  const groupedSuggestions = React.useMemo(() => {
    const citiesAndRegions: LocationSuggestionItem[] = [];
    const localities: LocationSuggestionItem[] = [];
    const projects: LocationSuggestionItem[] = [];
    const districtsAndStates: LocationSuggestionItem[] = [];

    for (const item of suggestions) {
      if (item.kind === "SEARCH_REGION" || item.kind === "CITY") {
        citiesAndRegions.push(item);
      } else if (item.kind === "PROJECT") {
        projects.push(item);
      } else if (item.kind === "DISTRICT" || item.kind === "STATE") {
        districtsAndStates.push(item);
      } else {
        localities.push(item);
      }
    }

    return { citiesAndRegions, localities, projects, districtsAndStates };
  }, [suggestions]);

  const flatOrderedSuggestions = React.useMemo(
    () => [
      ...groupedSuggestions.citiesAndRegions,
      ...groupedSuggestions.localities,
      ...groupedSuggestions.projects,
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

  // Debounced Pan-India directory query with AbortController to prevent request storms
  React.useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (value.trim()) params.set("q", value.trim());
        if (city && city !== "ALL_INDIA") params.set("city", city);
        params.set("limit", "10");

        const response = await fetch(
          `/api/locations/suggest?${params.toString()}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          }
        );
        if (!cancelled && response.ok) {
          const data = (await response.json()) as {
            items?: LocationSuggestionItem[];
          };
          if (Array.isArray(data.items)) {
            setRemoteSuggestions(data.items);
          }
        }
      } catch {
        // Silently retain matching local fallback if offline or aborted
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 170);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, city, isOpen]);

  // Close dropdown on outside click
  React.useEffect(() => {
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
  }, []);

  const handleSelect = (item: LocationSuggestionItem) => {
    inputRef.current?.focus();
    setSelectedItem(item);
    onChange(item.locality);
    onSelectSuggestion?.(item);
    if (showRecent) {
      persistRecentSelection(item);
      setRecentItems(readRecentSelections());
    }
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    inputRef.current?.focus();
    setSelectedItem(null);
    setRemoteSuggestions(null);
    onChange("");
    setHighlightedIndex(-1);
  };

  const handleClearRecent = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    clearRecentSelections();
    setRecentItems([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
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
      if (!isOpen) {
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
    } else if (event.key === "Home" && isOpen && flatOrderedSuggestions.length > 0) {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (event.key === "End" && isOpen && flatOrderedSuggestions.length > 0) {
      event.preventDefault();
      setHighlightedIndex(flatOrderedSuggestions.length - 1);
    } else if (event.key === "Enter" && isOpen && highlightedIndex >= 0) {
      const target = flatOrderedSuggestions[highlightedIndex];
      if (target) {
        event.preventDefault();
        handleSelect(target);
      }
    } else if (event.key === "Escape") {
      if (isOpen) event.preventDefault();
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const activeDescendantId =
    isOpen &&
    highlightedIndex >= 0 &&
    flatOrderedSuggestions[highlightedIndex]
      ? `${id}-option-${flatOrderedSuggestions[highlightedIndex].id}`
      : undefined;

  React.useEffect(() => {
    if (activeDescendantId) {
      document.getElementById(activeDescendantId)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeDescendantId]);

  const citiesStart = 0;
  const localitiesStart = groupedSuggestions.citiesAndRegions.length;
  const projectsStart = localitiesStart + groupedSuggestions.localities.length;
  const districtsStart = projectsStart + groupedSuggestions.projects.length;

  return (
    <div
      ref={containerRef}
      className={cn("relative min-w-0 flex-1", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
          setHighlightedIndex(-1);
        }
      }}
    >
      {label && <label htmlFor={id} className="sr-only">{label}</label>}

      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />

        <ComboboxInput
          id={id}
          ref={inputRef}
          type="text"
          expanded={isOpen && flatOrderedSuggestions.length > 0}
          listboxId={listboxId}
          activeOptionId={activeDescendantId}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setSelectedItem(null);
            setRemoteSuggestions(null);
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
            selectedItem?.city && "sm:pr-40",
            inputClassName
          )}
        />

        <div className="absolute right-2.5 flex items-center gap-1.5">
          {selectedItem && selectedItem.city ? (
            <Badge
              variant="accent"
              className="hidden max-w-[120px] truncate px-2 py-0.5 text-[10px] sm:inline-flex"
              title={`${selectedItem.locality}, ${selectedItem.city}`}
            >
              {selectedItem.city}
            </Badge>
          ) : null}

          {isLoading ? (
            <Loader2
              className="h-4 w-4 animate-spin text-accent"
              aria-label="Loading location suggestions"
            />
          ) : null}

          {value.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selected location"
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Screen reader live announcement for suggestion changes */}
      <span className="sr-only" role="status" aria-live="polite">
        {isOpen
          ? isLoading
            ? "Searching Indian locations..."
            : `${flatOrderedSuggestions.length} location ${flatOrderedSuggestions.length === 1 ? "suggestion" : "suggestions"} available`
          : ""}
      </span>

      {/* Suggestions Dropdown */}
      {isOpen ? (
        <div
          className="lsf-dropdown-panel absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-w-[calc(100vw-2rem)] overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-border bg-section/75 px-3.5 py-2 text-[11px] text-muted-foreground">
            <span className="truncate font-medium">
              {city && city !== "ALL_INDIA"
                ? `Searching in ${city} & Across India`
                : "Pan-India Cities, Localities & Projects"}
            </span>
            <span className="shrink-0 font-semibold text-muted-foreground">
              {flatOrderedSuggestions[0]?.source === "database"
                ? "Verified Directory"
                : "Quick Markets"}
            </span>
          </div>

          {showRecent && value.trim() === "" && recentItems.length > 0 ? (
            <div className="border-b border-border bg-surface px-3.5 py-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>Recent Picks (This Browser)</span>
                </div>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={handleClearRecent}
                  aria-label="Clear recent location picks"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-section hover:text-primary"
                >
                  <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentItems.map((recent) => (
                  <button
                    key={`recent-${recent.id}`}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleSelect(recent)}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-section/70 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-accent/40 hover:bg-accent-subtle hover:text-accent"
                  >
                    <span>{recent.locality}</span>
                    {recent.city && recent.city !== recent.locality ? (
                      <span className="text-[10px] text-muted-foreground">
                        · {recent.city}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {flatOrderedSuggestions.length > 0 ? (
            <ComboboxList id={listboxId} aria-label="Location suggestions" aria-busy={isLoading}>
              <LocationSuggestionGroup
                title="Cities & Search Regions"
                items={groupedSuggestions.citiesAndRegions}
                startIndex={citiesStart}
                highlightedIndex={highlightedIndex}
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
                query={value}
                inputId={id}
                onHighlight={setHighlightedIndex}
                onSelect={handleSelect}
              />
              <LocationSuggestionGroup
                title="Published Projects"
                items={groupedSuggestions.projects}
                startIndex={projectsStart}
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
                query={value}
                inputId={id}
                onHighlight={setHighlightedIndex}
                onSelect={handleSelect}
              />
            </ComboboxList>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
                  <span>Searching Indian cities, towns &amp; localities…</span>
                </span>
              ) : (
                <span>
                  No exact directory match for &ldquo;{value}&rdquo;. Press Search to query across listings.
                </span>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export { LocationAutocomplete as LocationCombobox };
