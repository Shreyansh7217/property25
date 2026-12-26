"use client";

import * as React from "react";
import Image from "next/image";
import {
  Building2,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveCityImage } from "@/lib/constants/media-assets";
import { INDIAN_METRO_MARKETS } from "@/lib/constants/marketplace";
import { cn } from "@/lib/utils/cn";

export interface CitySelectorOption {
  id: string;
  kind: "CITY" | "SEARCH_REGION";
  name: string;
  slug: string;
  stateName: string | null;
  stateCode?: string | null;
  stateType?: "STATE" | "UNION_TERRITORY" | null;
  districtName?: string | null;
  settlementTypeLabel?: string | null;
  matchedAlias?: string | null;
  isPopular: boolean;
  aliases?: string[];
}

interface StateFilterItem {
  id: string;
  code: string;
  name: string;
  slug: string;
  type: "STATE" | "UNION_TERRITORY";
  districtCount: number;
  cityCount: number;
}

export interface CitySelectorProps {
  selectedCity: string;
  onSelectCity: (nextCity: string) => void;
  initialCities?: readonly CitySelectorOption[];
  triggerAriaLabel?: string;
  className?: string;
  /** Keep the city name visible on narrow screens, e.g. inside the menu drawer. */
  showLabel?: boolean;
}

const RECENT_CITIES_STORAGE_KEY = "lsf_recent_cities";

/**
 * Known geographic centers of major supported Indian markets used exclusively
 * to resolve user-initiated browser geolocation coordinates to a real supported city.
 */
const SUPPORTED_CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  delhi: { lat: 28.6139, lng: 77.209 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  noida: { lat: 28.5355, lng: 77.391 },
  "greater-noida": { lat: 28.4744, lng: 77.504 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
};

const FALLBACK_CITY_OPTIONS: CitySelectorOption[] = INDIAN_METRO_MARKETS.map(
  (name) => ({
    id: `fallback-${name.toLowerCase().replace(/\s+/g, "-")}`,
    kind: name === "Delhi NCR" ? "SEARCH_REGION" : "CITY",
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    stateName: name === "Delhi NCR" ? "Region" : null,
    isPopular: true,
    aliases:
      name === "Gurugram"
        ? ["Gurgaon"]
        : name === "Bengaluru"
          ? ["Bangalore"]
          : name === "Mumbai"
            ? ["Bombay"]
            : [],
  })
);

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return earthKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readRecentCities(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_CITIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, 4);
  } catch {
    return [];
  }
}

function saveRecentCity(cityName: string) {
  if (typeof window === "undefined" || !cityName || cityName === "ALL_INDIA") return;
  try {
    const existing = readRecentCities().filter(
      (name) => name.toLowerCase() !== cityName.toLowerCase()
    );
    window.localStorage.setItem(
      RECENT_CITIES_STORAGE_KEY,
      JSON.stringify([cityName, ...existing].slice(0, 4))
    );
  } catch {
    // Ignore restricted browser storage
  }
}

function matchesQuery(option: CitySelectorOption, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (option.name.toLowerCase().includes(q)) return true;
  if (option.slug.toLowerCase().includes(q)) return true;
  if (option.stateName?.toLowerCase().includes(q)) return true;
  if (option.aliases?.some((alias) => alias.toLowerCase().includes(q))) return true;
  return false;
}

/** Location discovery with the same search and recent selections in a responsive dialog. */
export function CitySelector({
  selectedCity,
  onSelectCity,
  initialCities,
  triggerAriaLabel = "Global City Selector",
  className,
  showLabel = false,
}: CitySelectorProps) {
  const panelId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const hasFetchedRef = React.useRef(false);

  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedStateId, setSelectedStateId] = React.useState<string>("");
  const [statesList, setStatesList] = React.useState<StateFilterItem[]>([]);
  const [remoteMatches, setRemoteMatches] = React.useState<CitySelectorOption[] | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [isLoadingCities, setIsLoadingCities] = React.useState(false);
  const [cities, setCities] = React.useState<CitySelectorOption[]>(() =>
    initialCities && initialCities.length > 0 ? [...initialCities] : FALLBACK_CITY_OPTIONS
  );
  const [recentCities, setRecentCities] = React.useState<string[]>([]);
  const [detectState, setDetectState] = React.useState<{
    status: "idle" | "detecting" | "success" | "error";
    message: string | null;
  }>({ status: "idle", message: null });
  const hasFetchedStatesRef = React.useRef(false);

  React.useEffect(() => {
    if (initialCities && initialCities.length > 0) {
      setCities([...initialCities]);
      hasFetchedRef.current = true;
    }
  }, [initialCities]);

  React.useEffect(() => {
    if (open) {
      setRecentCities(readRecentCities());
      setHighlightedIndex(-1);
    } else {
      setSearchQuery("");
      setSelectedStateId("");
      setRemoteMatches(null);
      setDetectState({ status: "idle", message: null });
    }
  }, [open]);

  // Lazy-load the 28 States & 8 Union Territories once when selector opens
  React.useEffect(() => {
    if (!open || hasFetchedStatesRef.current) return;
    hasFetchedStatesRef.current = true;
    let cancelled = false;
    const controller = new AbortController();

    fetch("/api/locations/states", {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { items?: StateFilterItem[] } | null) => {
        if (!cancelled && Array.isArray(payload?.items) && payload.items.length > 0) {
          setStatesList(payload.items);
        }
      })
      .catch(() => {
        // Non-fatal in offline/unit-test environments
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [open]);

  // Debounced server-side Pan-India city/town search across all 5,055+ locations
  React.useEffect(() => {
    if (!open) return;
    const trimmed = searchQuery.trim();
    if (!trimmed && !selectedStateId) {
      setRemoteMatches(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoadingCities(true);
      try {
        const params = new URLSearchParams({
          limit: "25",
          includeRegions: selectedStateId ? "false" : "true",
        });
        if (trimmed) params.set("q", trimmed);
        if (selectedStateId) params.set("stateId", selectedStateId);

        const res = await fetch(`/api/locations/cities?${params.toString()}`, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!cancelled && res.ok) {
          const payload = (await res.json()) as {
            items?: Array<{
              id: string;
              kind: "CITY" | "SEARCH_REGION";
              name: string;
              slug: string;
              stateName?: string | null;
              stateCode?: string | null;
              stateType?: "STATE" | "UNION_TERRITORY" | null;
              districtName?: string | null;
              settlementTypeLabel?: string | null;
              matchedAlias?: string | null;
              isPopular?: boolean;
              aliases?: string[];
            }>;
          };
          if (Array.isArray(payload.items)) {
            setRemoteMatches(
              payload.items.map((item) => ({
                id: item.id,
                kind: item.kind,
                name: item.name,
                slug: item.slug,
                stateName: item.stateName ?? null,
                stateCode: item.stateCode ?? null,
                stateType: item.stateType ?? null,
                districtName: item.districtName ?? null,
                settlementTypeLabel: item.settlementTypeLabel ?? null,
                matchedAlias: item.matchedAlias ?? null,
                isPopular: Boolean(item.isPopular),
                aliases: item.aliases ?? [],
              }))
            );
          }
        }
      } catch {
        // Keep local filter fallback silently
      } finally {
        if (!cancelled) {
          setIsLoadingCities(false);
        }
      }
    }, trimmed ? 160 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, searchQuery, selectedStateId]);

  // Single lazy fetch if initialCities were not supplied by the server layout
  React.useEffect(() => {
    if (!open || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    let cancelled = false;
    const controller = new AbortController();

    async function loadCitiesOnce() {
      setIsLoadingCities(true);
      try {
        const res = await fetch("/api/locations/cities?limit=30&includeRegions=true", {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!cancelled && res.ok) {
          const payload = (await res.json()) as {
            items?: Array<{
              id: string;
              kind: "CITY" | "SEARCH_REGION";
              name: string;
              slug: string;
              stateName?: string | null;
              isPopular?: boolean;
              aliases?: string[];
            }>;
          };
          if (Array.isArray(payload.items) && payload.items.length > 0) {
            setCities(
              payload.items.map((item) => ({
                id: item.id,
                kind: item.kind,
                name: item.name,
                slug: item.slug,
                stateName: item.stateName ?? null,
                isPopular: Boolean(item.isPopular),
                aliases: item.aliases ?? [],
              }))
            );
          }
        }
      } catch {
        // Keep fallback options silently if offline/test environment
      } finally {
        if (!cancelled) {
          setIsLoadingCities(false);
        }
      }
    }

    void loadCitiesOnce();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [open]);

  const filteredCities = React.useMemo(() => {
    if (remoteMatches !== null) return remoteMatches;
    return cities.filter((city) => matchesQuery(city, searchQuery));
  }, [remoteMatches, cities, searchQuery]);

  const isFilteringRemote = searchQuery.trim().length > 0 || selectedStateId.length > 0;

  const popularCities = React.useMemo(
    () => (isFilteringRemote ? [] : filteredCities.filter((city) => city.isPopular)),
    [filteredCities, isFilteringRemote]
  );

  const otherCities = React.useMemo(
    () =>
      isFilteringRemote
        ? filteredCities
        : filteredCities
            .filter((city) => !city.isPopular)
            .sort((a, b) => a.name.localeCompare(b.name)),
    [filteredCities, isFilteringRemote]
  );

  const groupedStates = React.useMemo(
    () => ({
      states: statesList.filter((s) => s.type === "STATE"),
      uts: statesList.filter((s) => s.type === "UNION_TERRITORY"),
    }),
    [statesList]
  );

  const validRecentCities = React.useMemo(
    () => (searchQuery.trim().length > 0 ? [] : recentCities),
    [recentCities, searchQuery]
  );

  const orderedSelectable = React.useMemo(
    () => [...popularCities, ...otherCities],
    [popularCities, otherCities]
  );

  const optionId = (index: number) => `${panelId}-option-${index}`;
  const activeOptionId =
    highlightedIndex >= 0 && highlightedIndex < orderedSelectable.length
      ? optionId(highlightedIndex)
      : undefined;

  React.useEffect(() => {
    if (activeOptionId) {
      document.getElementById(activeOptionId)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeOptionId]);

  const handleChooseCity = React.useCallback(
    (nextCity: string) => {
      if (nextCity !== "ALL_INDIA") {
        saveRecentCity(nextCity);
        setRecentCities(readRecentCities());
      }
      onSelectCity(nextCity);
      setOpen(false);
    },
    [onSelectCity]
  );

  const handleDetectLocation = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setDetectState({
        status: "error",
        message:
          "Location detection is not supported by this browser. Please choose a city below.",
      });
      return;
    }

    setDetectState({
      status: "detecting",
      message: "Requesting location permission…",
    });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        let closest: { city: CitySelectorOption; km: number } | null = null;

        for (const option of cities) {
          if (option.kind !== "CITY") continue;
          const coords =
            SUPPORTED_CITY_COORDS[option.slug.toLowerCase()] ??
            SUPPORTED_CITY_COORDS[option.name.toLowerCase().replace(/\s+/g, "-")];
          if (!coords) continue;
          const km = haversineKm(latitude, longitude, coords.lat, coords.lng);
          if (!closest || km < closest.km) {
            closest = { city: option, km };
          }
        }

        if (closest && closest.km <= 85) {
          setDetectState({
            status: "success",
            message: `Matched nearest supported city: ${closest.city.name}`,
          });
          handleChooseCity(closest.city.name);
        } else {
          setDetectState({
            status: "error",
            message:
              "Your current area is outside our active metro markets. Select a supported city below or explore All India.",
          });
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setDetectState({
            status: "error",
            message:
              "Location permission was denied. You can select any supported city manually below.",
          });
        } else if (error.code === error.TIMEOUT) {
          setDetectState({
            status: "error",
            message:
              "Location lookup timed out. Please try again or pick a city manually.",
          });
        } else {
          setDetectState({
            status: "error",
            message:
              "Unable to determine your location right now. Please select a city from the list.",
          });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300_000,
      }
    );
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        orderedSelectable.length === 0
          ? -1
          : (prev + 1) % orderedSelectable.length
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        orderedSelectable.length === 0
          ? -1
          : prev <= 0
            ? orderedSelectable.length - 1
            : prev - 1
      );
    } else if (event.key === "Enter" && highlightedIndex >= 0) {
      const target = orderedSelectable[highlightedIndex];
      if (target) {
        event.preventDefault();
        handleChooseCity(target.name);
      }
    }
  };

  const displayLabel =
    !selectedCity || selectedCity === "ALL_INDIA" ? "All India" : selectedCity;

  const panelBody = (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Search Bar */}
      <div className="border-b border-border bg-surface p-3.5 sm:p-4">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setHighlightedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search city, town, district or PIN"
            aria-label="Search supported cities"
            aria-activedescendant={activeOptionId}
            autoComplete="off"
            className="pl-9 pr-16"
          />
          <div className="absolute right-2.5 flex items-center gap-1">
            {isLoadingCities ? (
              <Loader2
                className="h-4 w-4 animate-spin text-muted-foreground"
                aria-label="Loading cities"
              />
            ) : null}
            {searchQuery.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setHighlightedIndex(-1);
                  inputRef.current?.focus();
                }}
                aria-label="Clear city search"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary-subtle hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Browse by State / Union Territory (28 States + 8 UTs) */}
        {statesList.length > 0 ? (
          <div className="mt-2.5 flex items-center gap-2">
            <label
              htmlFor={`${panelId}-state-filter`}
              className="shrink-0 text-xs font-semibold text-muted-foreground"
            >
              State / UT:
            </label>
            <select
              id={`${panelId}-state-filter`}
              aria-label="Filter cities by State or Union Territory"
              value={selectedStateId}
              onChange={(e) => {
                setSelectedStateId(e.target.value);
                setHighlightedIndex(0);
              }}
              className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-surface-muted/70 px-2.5 text-xs font-medium text-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/25"
            >
              <option value="">All 28 States &amp; 8 Union Territories</option>
              <optgroup label={`States (${groupedStates.states.length})`}>
                {groupedStates.states.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.cityCount})
                  </option>
                ))}
              </optgroup>
              <optgroup label={`Union Territories (${groupedStates.uts.length})`}>
                {groupedStates.uts.map((ut) => (
                  <option key={ut.id} value={ut.id}>
                    {ut.name} ({ut.cityCount})
                  </option>
                ))}
              </optgroup>
            </select>
            {selectedStateId ? (
              <button
                type="button"
                onClick={() => setSelectedStateId("")}
                className="shrink-0 text-xs font-semibold text-primary hover:underline"
              >
                Reset
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Location Actions Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={detectState.status === "detecting"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            {detectState.status === "detecting" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Detect My Location</span>
          </button>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">
              Selected:{" "}
              <strong className="font-semibold text-foreground">
                {displayLabel}
              </strong>
            </span>
            {selectedCity && selectedCity !== "ALL_INDIA" ? (
              <button
                type="button"
                onClick={() => handleChooseCity("ALL_INDIA")}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:bg-warm hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>All India</span>
              </button>
            ) : null}
          </div>
        </div>

        {detectState.message ? (
          <p
            role="status"
            className={cn(
              "mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed",
              detectState.status === "error"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : detectState.status === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-border bg-section text-muted-foreground"
            )}
          >
            {detectState.message}
          </p>
        ) : null}
      </div>

      {/* Scrollable Cities Content */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
        {/* Recent Picks */}
        {validRecentCities.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>Recent Selections</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {validRecentCities.map((recent) => {
                const isSelected =
                  selectedCity.toLowerCase() === recent.toLowerCase();
                return (
                  <button
                    key={recent}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleChooseCity(recent)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-primary bg-primary-subtle text-primary"
                        : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm"
                    )}
                  >
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{recent}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* All India quick option when no search filter */}
        {searchQuery.trim().length === 0 ? (
          <button
            type="button"
            onClick={() => handleChooseCity("ALL_INDIA")}
            aria-pressed={selectedCity === "ALL_INDIA" || !selectedCity}
            className={cn(
              "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors",
              !selectedCity || selectedCity === "ALL_INDIA"
                ? "border-primary bg-primary-subtle/75 text-foreground"
                : "border-border bg-warm/50 text-foreground hover:border-border-strong hover:bg-warm"
            )}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 bg-surface text-primary shadow-subtle">
                <Globe className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  All Supported Markets (All India)
                </span>
                <span className="block text-xs text-muted-foreground">
                  Browse listings across all active cities and regions
                </span>
              </span>
            </span>
            {!selectedCity || selectedCity === "ALL_INDIA" ? (
              <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            ) : null}
          </button>
        ) : null}

        {/* Popular Cities Grid */}
        {popularCities.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
              Popular Cities &amp; Regions
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {popularCities.map((city, idx) => {
                const isSelected =
                  selectedCity.toLowerCase() === city.name.toLowerCase();
                const isHighlighted = idx === highlightedIndex;
                const cityImage = resolveCityImage(city.slug || city.name, null);

                return (
                  <button
                    key={city.id}
                    id={optionId(idx)}
                    type="button"
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleChooseCity(city.name)}
                    className={cn(
                      "group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-primary bg-primary-subtle/75 shadow-subtle"
                        : isHighlighted
                          ? "border-border-strong bg-warm/80"
                          : "border-border bg-surface hover:border-border-strong hover:bg-warm/60"
                    )}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-border/80 bg-warm">
                      {cityImage ? (
                        <Image
                          src={cityImage}
                          alt=""
                          fill
                          sizes="48px"
                          loading="eager"
                          className="object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-blue-700">
                          {city.kind === "SEARCH_REGION" ? (
                            <Compass className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                      )}
                    </div>
                    <span
                      className={cn(
                        "line-clamp-1 text-xs font-semibold",
                        isSelected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {city.name}
                    </span>
                    <span className="line-clamp-1 text-xs text-muted-foreground">
                      {city.stateName ?? "Search Region"}
                    </span>
                    {isSelected ? (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Matching / Other Supported Cities & Towns */}
        {otherCities.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
              {isFilteringRemote
                ? `Matching Cities & Towns (${otherCities.length})`
                : "Other Supported Cities"}
            </p>
            <div className="max-h-60 divide-y divide-border/70 overflow-y-auto rounded-xl border border-border bg-surface">
              {otherCities.map((city, idx) => {
                const globalIndex = popularCities.length + idx;
                const isSelected =
                  selectedCity.toLowerCase() === city.name.toLowerCase();
                const isHighlighted = globalIndex === highlightedIndex;
                const contextParts = [
                  city.districtName &&
                  city.districtName.toLowerCase() !== city.name.toLowerCase()
                    ? `${city.districtName} Dist.`
                    : null,
                  city.stateName
                    ? city.stateType === "UNION_TERRITORY"
                      ? `${city.stateName} (UT)`
                      : city.stateName
                    : city.kind === "SEARCH_REGION"
                      ? "Search Region"
                      : null,
                ].filter(Boolean);

                return (
                  <button
                    key={city.id}
                    id={optionId(globalIndex)}
                    type="button"
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    onClick={() => handleChooseCity(city.name)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors",
                      isSelected
                        ? "bg-primary-subtle/75 font-semibold text-primary"
                        : isHighlighted
                          ? "bg-warm text-foreground"
                          : "text-foreground hover:bg-warm/70"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {city.name}
                          {city.matchedAlias ? (
                            <span className="ml-1.5 rounded bg-surface-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                              {city.matchedAlias}
                            </span>
                          ) : null}
                        </span>
                        {contextParts.length > 0 ? (
                          <span className="block truncate text-xs font-normal text-muted-foreground">
                            {contextParts.join(", ")}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {city.settlementTypeLabel && isFilteringRemote ? (
                        <span className="hidden rounded border border-border bg-surface-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground sm:inline">
                          {city.settlementTypeLabel}
                        </span>
                      ) : null}
                      {isSelected ? (
                        <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* No Results State */}
        {filteredCities.length === 0 && isLoadingCities ? (
          <p role="status" className="px-4 py-7 text-center text-sm text-muted-foreground">
            Searching cities and towns…
          </p>
        ) : filteredCities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-warm/50 px-4 py-7 text-center">
            <p className="text-sm font-semibold text-foreground">
              No supported cities match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try searching for a nearby metro city or explore listings across All India.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchQuery("")}
              >
                Clear search
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleChooseCity("ALL_INDIA")}
              >
                Browse All India
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={triggerAriaLabel}
          aria-describedby={`${panelId}-current-city`}
          className={cn(
            "h-10 min-h-0 w-10 shrink-0 gap-1.5 rounded-[10px] border border-border bg-warm/75 px-0 text-[13.5px] font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm min-[420px]:w-auto min-[420px]:max-w-[9rem] min-[420px]:px-3 sm:max-w-[10rem] sm:px-3.5 lg:max-w-[11rem]",
            showLabel && "w-auto max-w-full px-3",
            open && "border-primary bg-primary-subtle text-primary",
            className,
          )}
        >
          <MapPin
            size={15}
            className="shrink-0 text-primary transition-colors"
            aria-hidden="true"
          />
          <span className={cn("min-w-0 truncate", !showLabel && "hidden min-[420px]:inline")}>
            {displayLabel}
          </span>
          <ChevronDown
            size={13}
            className={cn(
              "shrink-0 text-slate-blue-700 transition-transform duration-base",
              !showLabel && "hidden min-[420px]:inline",
              open && "rotate-180 text-primary",
            )}
            aria-hidden="true"
          />
        </Button>
      </DialogTrigger>
      <span id={`${panelId}-current-city`} className="sr-only">Current location {displayLabel}</span>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus({ preventScroll: true });
        }}
        className="flex h-[min(40rem,var(--dialog-max-height,88dvh))] max-w-2xl flex-col gap-0 overflow-hidden p-0 max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-safe"
      >
        <DialogHeader className="shrink-0 border-b border-border bg-warm/60 px-4 py-4 pr-14 text-left sm:px-5 sm:pr-14">
          <DialogTitle className="font-display text-lg font-bold tracking-tight text-foreground">
            Select Your City
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Scope marketplace listings, projects, and searches across India.
          </DialogDescription>
        </DialogHeader>
        {panelBody}
      </DialogContent>
    </Dialog>
  );
}
