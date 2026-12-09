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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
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
  variant?: "desktop" | "mobile";
  triggerAriaLabel?: string;
  className?: string;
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

/**
 * Premium property25 City Selector
 * - Desktop: viewport-safe floating white panel with live search, geolocation detection,
 *   recent picks, popular city photography tile grid, and alphabetical other-cities list.
 * - Mobile: full-height accessible bottom sheet keeping the search bar visible above keyboards.
 * - Backed by MongoDB Atlas location data via server props or single lazy fetch (zero loops).
 */
export function CitySelector({
  selectedCity,
  onSelectCity,
  initialCities,
  variant = "desktop",
  triggerAriaLabel = "Global City Selector",
  className,
}: CitySelectorProps) {
  const panelId = React.useId();
  const containerRef = React.useRef<HTMLDivElement>(null);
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
      // Focus search input after paint on desktop
      if (variant === "desktop") {
        const frame = window.requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
        return () => window.cancelAnimationFrame(frame);
      }
    } else {
      setSearchQuery("");
      setSelectedStateId("");
      setRemoteMatches(null);
      setDetectState({ status: "idle", message: null });
    }
  }, [open, variant]);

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

  // Desktop click-outside & Escape handling
  React.useEffect(() => {
    if (variant !== "desktop" || !open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, variant]);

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

  const validRecentCities = React.useMemo(() => {
    if (searchQuery.trim().length > 0) return [];
    const supportedNames = new Set(cities.map((c) => c.name.toLowerCase()));
    return recentCities.filter((name) => supportedNames.has(name.toLowerCase()));
  }, [recentCities, cities, searchQuery]);

  const orderedSelectable = React.useMemo(
    () => [...popularCities, ...otherCities],
    [popularCities, otherCities]
  );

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
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const displayLabel =
    !selectedCity || selectedCity === "ALL_INDIA" ? "All India" : selectedCity;

  const panelBody = (
    <div className="flex h-full flex-col">
      {/* Search Bar */}
      <div className="border-b border-border bg-surface p-3.5 sm:p-4">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setHighlightedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search any Indian city, town, district, or PIN (5,000+ places)..."
            aria-label="Search supported cities"
            className="h-10 w-full rounded-lg border border-input bg-section/70 pl-9 pr-16 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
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
                className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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
              className="shrink-0 text-[11px] font-semibold text-muted-foreground"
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
              className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-section/70 px-2.5 text-xs font-medium text-foreground focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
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
                className="shrink-0 text-[11px] font-semibold text-accent hover:underline"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent-subtle/80 px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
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
              <strong className="font-semibold text-primary">
                {displayLabel}
              </strong>
            </span>
            {selectedCity && selectedCity !== "ALL_INDIA" ? (
              <button
                type="button"
                onClick={() => handleChooseCity("ALL_INDIA")}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-slate-300 hover:bg-section hover:text-foreground"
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
      <div className="flex-1 space-y-5 overflow-y-auto p-3.5 sm:p-4">
        {/* Recent Picks */}
        {validRecentCities.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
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
                    onClick={() => handleChooseCity(recent)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      isSelected
                        ? "border-accent bg-accent-subtle text-accent"
                        : "border-border bg-surface text-foreground hover:border-slate-300 hover:bg-section"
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
            className={cn(
              "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors",
              !selectedCity || selectedCity === "ALL_INDIA"
                ? "border-accent bg-accent-subtle/60 text-primary"
                : "border-border bg-section/60 text-foreground hover:border-slate-300 hover:bg-section"
            )}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-accent shadow-subtle">
                <Globe className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-primary">
                  All Supported Markets (All India)
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  Browse listings across all active cities and regions
                </span>
              </span>
            </span>
            {!selectedCity || selectedCity === "ALL_INDIA" ? (
              <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            ) : null}
          </button>
        ) : null}

        {/* Popular Cities Grid */}
        {popularCities.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Popular Cities &amp; Regions
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {popularCities.map((city, idx) => {
                const isSelected =
                  selectedCity.toLowerCase() === city.name.toLowerCase();
                const isHighlighted = idx === highlightedIndex;
                const cityImage = resolveCityImage(city.slug || city.name, null);

                return (
                  <button
                    key={city.id}
                    type="button"
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleChooseCity(city.name)}
                    className={cn(
                      "group relative flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isSelected
                        ? "border-accent bg-accent-subtle/60 shadow-subtle"
                        : isHighlighted
                          ? "border-slate-300 bg-section"
                          : "border-border bg-surface hover:border-slate-300 hover:bg-section/70"
                    )}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-border/80 bg-section">
                      {cityImage ? (
                        <Image
                          src={cityImage}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-accent">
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
                        isSelected ? "text-accent" : "text-primary"
                      )}
                    >
                      {city.name}
                    </span>
                    <span className="line-clamp-1 text-[10px] text-muted-foreground">
                      {city.stateName ?? "Search Region"}
                    </span>
                    {isSelected ? (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white">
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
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
                    type="button"
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    onClick={() => handleChooseCity(city.name)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors",
                      isSelected
                        ? "bg-accent-subtle/60 font-semibold text-accent"
                        : isHighlighted
                          ? "bg-section text-primary"
                          : "text-foreground hover:bg-section"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {city.name}
                          {city.matchedAlias ? (
                            <span className="ml-1.5 rounded bg-section px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                              {city.matchedAlias}
                            </span>
                          ) : null}
                        </span>
                        {contextParts.length > 0 ? (
                          <span className="block truncate text-[11px] font-normal text-muted-foreground">
                            {contextParts.join(", ")}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {city.settlementTypeLabel && isFilteringRemote ? (
                        <span className="hidden rounded border border-border bg-section px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
                          {city.settlementTypeLabel}
                        </span>
                      ) : null}
                      {isSelected ? (
                        <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* No Results State */}
        {filteredCities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-section/60 px-4 py-7 text-center">
            <p className="text-sm font-semibold text-primary">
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
                variant="accent"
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

  if (variant === "mobile") {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label={triggerAriaLabel}
            className={cn(
              "inline-flex h-8 max-w-[104px] items-center gap-1 rounded-lg border border-border bg-section px-2 text-[11px] font-semibold text-primary transition-colors duration-fast hover:border-slate-300 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[375px]:h-9 min-[375px]:max-w-[132px] min-[375px]:gap-1.5 min-[375px]:px-2.5 min-[375px]:text-xs",
              className
            )}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0 truncate">{displayLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground min-[375px]:h-3.5 min-[375px]:w-3.5" aria-hidden="true" />
          </button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="flex h-[85dvh] flex-col rounded-t-2xl p-0"
        >
          <SheetHeader className="border-b border-border px-4 py-3.5 text-left">
            <SheetTitle className="font-display text-base font-bold text-primary">
              Select Your City
            </SheetTitle>
            <SheetDescription className="text-xs">
              Filter properties across supported Indian markets.
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-hidden">{panelBody}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        role="combobox"
        aria-label={triggerAriaLabel}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:h-9 2xl:px-3",
          open
            ? "border-accent bg-accent-subtle/60 text-accent"
            : "border-border bg-section/80 text-primary hover:border-slate-300 hover:bg-section"
        )}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="max-w-[110px] truncate">{displayLabel}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180 text-accent"
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="City selection panel"
          className="lsf-dropdown-panel absolute left-0 top-[calc(100%+10px)] z-50 w-[540px] max-w-[calc(100vw-2rem)] overflow-hidden"
        >
          <div className="max-h-[min(78vh,560px)] overflow-y-auto">{panelBody}</div>
        </div>
      ) : null}
    </div>
  );
}
