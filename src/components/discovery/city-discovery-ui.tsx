"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  Compass,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { resolveCityImage } from "@/lib/constants/media-assets";
import {
  BHK_OPTIONS,
  BUY_BUDGET_BRACKETS,
  PROPERTY_TYPE_OPTIONS,
  RENT_BUDGET_BRACKETS,
  SEARCH_INTENT_TABS,
} from "@/lib/constants/marketplace";
import { buildSearchQueryString, type SearchIntentValue } from "@/validations/search";
import { cn } from "@/lib/utils/cn";

export interface DiscoveryCityItem {
  id: string;
  kind: "CITY" | "SEARCH_REGION";
  name: string;
  slug: string;
  stateName: string | null;
  stateCode: string | null;
  administrativeDistrict: string | null;
  description: string | null;
  isPopular: boolean;
  aliases: readonly string[];
  imageUrl?: string | null;
  activePropertyCount: number;
  activeProjectCount: number;
  localityCount: number;
  href: string;
}

export interface DiscoveryLocalityItem {
  id: string;
  name: string;
  slug: string;
  cityName: string;
  citySlug: string;
  stateName: string;
  pincode: string | null;
  district: string | null;
  isPopular: boolean;
  activePropertyCount: number;
  href: string;
}

interface UnifiedLocationSuggestion {
  id: string;
  entityType: "CITY" | "LOCALITY" | "SEARCH_REGION";
  name: string;
  parentContext: string;
  matchedAlias?: string | null;
  activePropertyCount: number;
  localityCount: number;
  href: string;
  cityNameForRecents?: string;
}

const RECENT_CITIES_STORAGE_KEY = "lsf_recent_cities";

function persistRecentCity(cityName?: string) {
  if (typeof window === "undefined" || !cityName || cityName === "ALL_INDIA") return;
  try {
    const raw = window.localStorage.getItem(RECENT_CITIES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const existing = Array.isArray(parsed)
      ? parsed.filter(
          (v): v is string =>
            typeof v === "string" &&
            v.trim().length > 0 &&
            v.toLowerCase() !== cityName.toLowerCase()
        )
      : [];
    window.localStorage.setItem(
      RECENT_CITIES_STORAGE_KEY,
      JSON.stringify([cityName, ...existing].slice(0, 4))
    );
  } catch {
    // Ignore storage restrictions
  }
}

function slugifyBasic(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-primary-subtle px-0.5 font-semibold text-primary">
        {text.slice(idx, idx + trimmed.length)}
      </mark>
      {text.slice(idx + trimmed.length)}
    </>
  );
}

/**
 * Intelligent Unified Location Search (Cities, Towns, Aliases, Districts & Localities).
 * Reuses existing `/api/locations/suggest` (and `/api/locations/cities`) with AbortController,
 * stale-response guard, matched text highlighting, duplicate city disambiguation, and retryable error recovery.
 */
export function CitySearch({
  cities,
  placeholder = "Search Indian city, town, locality, district, or alias (e.g., Noida, Gurgaon, Sector 150)...",
  className,
}: {
  cities: readonly DiscoveryCityItem[];
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [remoteMatches, setRemoteMatches] = React.useState<
    UnifiedLocationSuggestion[] | null
  >(null);
  const [loading, setLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [retryCounter, setRetryCounter] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const requestSeqRef = React.useRef(0);

  const normalizedQuery = query.trim().toLowerCase();

  React.useEffect(() => {
    if (!open || !normalizedQuery) {
      setRemoteMatches(null);
      setLoading(false);
      setFetchError(null);
      return;
    }

    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(
          `/api/locations/suggest?q=${encodeURIComponent(query.trim())}&limit=10`,
          { headers: { Accept: "application/json" }, signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`Location lookup returned status ${res.status}`);
        }
        const payload = (await res.json()) as {
          items?: Array<{
            id: string;
            kind?: string;
            city: string;
            state?: string | null;
            locality?: string | null;
            subLocality?: string | null;
            district?: string | null;
            pincode?: string | null;
            slug?: string | null;
            matchedAlias?: string | null;
          }>;
        };

        if (seq !== requestSeqRef.current) return;

        if (Array.isArray(payload.items)) {
          const mapped: UnifiedLocationSuggestion[] = [];
          for (const item of payload.items) {
            if (item.kind === "LOCALITY" && item.locality) {
              const citySlug = slugifyBasic(item.city);
              const locSlug = item.slug || slugifyBasic(`${item.locality}-${item.city}`);
              mapped.push({
                id: `loc-${item.id}`,
                entityType: "LOCALITY",
                name: item.locality,
                parentContext: [item.city, item.state, item.pincode ? `PIN ${item.pincode}` : null]
                  .filter(Boolean)
                  .join(" · "),
                matchedAlias: item.matchedAlias ?? null,
                activePropertyCount: 0,
                localityCount: 0,
                href: `/cities/${encodeURIComponent(citySlug)}/${encodeURIComponent(locSlug)}`,
                cityNameForRecents: item.city,
              });
            } else if (item.kind === "SEARCH_REGION") {
              const slug = item.slug || slugifyBasic(item.city);
              mapped.push({
                id: `reg-${item.id}`,
                entityType: "SEARCH_REGION",
                name: item.city,
                parentContext: "Metropolitan Search Region",
                matchedAlias: item.matchedAlias ?? null,
                activePropertyCount: 0,
                localityCount: 0,
                href: `/properties?region=${encodeURIComponent(slug)}`,
              });
            } else if (item.kind === "CITY" || !item.kind) {
              const slug = item.slug || slugifyBasic(item.city);
              const districtContext =
                item.district && item.district.toLowerCase() !== item.city.toLowerCase()
                  ? `${item.district} District`
                  : null;
              mapped.push({
                id: `city-${item.id}`,
                entityType: "CITY",
                name: item.city,
                parentContext: [districtContext, item.state ?? "India"]
                  .filter(Boolean)
                  .join(" · "),
                matchedAlias: item.matchedAlias ?? null,
                activePropertyCount: 0,
                localityCount: 0,
                href: `/cities/${encodeURIComponent(slug)}`,
                cityNameForRecents: item.city,
              });
            }
          }
          setRemoteMatches(mapped);
        }
      } catch {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        // Only surface an error banner when we have no local matches to fall back on
        setFetchError("Live pan-India lookup could not be reached. Showing matched featured locations.");
        setRemoteMatches(null);
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    }, 170);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, normalizedQuery, query, retryCounter]);

  const localFallbackMatches = React.useMemo<UnifiedLocationSuggestion[]>(() => {
    const mapCity = (item: DiscoveryCityItem): UnifiedLocationSuggestion => {
      const matchedAlias =
        normalizedQuery && !item.name.toLowerCase().includes(normalizedQuery)
          ? item.aliases.find((alias) => alias.toLowerCase().includes(normalizedQuery)) ?? null
          : null;
      const districtPart =
        item.administrativeDistrict &&
        item.administrativeDistrict.toLowerCase() !== item.name.toLowerCase()
          ? `${item.administrativeDistrict} District`
          : null;
      return {
        id: `${item.kind}-${item.id}`,
        entityType: item.kind === "SEARCH_REGION" ? "SEARCH_REGION" : "CITY",
        name: item.name,
        parentContext:
          item.kind === "SEARCH_REGION"
            ? "Metropolitan Search Region"
            : [districtPart, item.stateName ?? "India"].filter(Boolean).join(" · "),
        matchedAlias,
        activePropertyCount: item.activePropertyCount,
        localityCount: item.localityCount,
        href: item.href,
        cityNameForRecents: item.kind === "CITY" ? item.name : undefined,
      };
    };

    if (!normalizedQuery) return cities.slice(0, 8).map(mapCity);
    return cities
      .filter((item) => {
        if (item.name.toLowerCase().includes(normalizedQuery)) return true;
        if (item.slug.toLowerCase().includes(normalizedQuery)) return true;
        if (item.stateName?.toLowerCase().includes(normalizedQuery)) return true;
        if (item.administrativeDistrict?.toLowerCase().includes(normalizedQuery)) return true;
        return item.aliases.some((alias) => alias.toLowerCase().includes(normalizedQuery));
      })
      .slice(0, 8)
      .map(mapCity);
  }, [cities, normalizedQuery]);

  const matches = remoteMatches !== null ? remoteMatches : localFallbackMatches;

  React.useEffect(() => {
    setActiveIndex(-1);
  }, [normalizedQuery]);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const navigateToSuggestion = (item: UnifiedLocationSuggestion) => {
    setOpen(false);
    if (item.cityNameForRecents) {
      persistRecentCity(item.cityNameForRecents);
    }
    startNavigationProgress(item.href);
    router.push(item.href);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full max-w-2xl", className)}>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-4 h-4 w-4 text-slate-blue-700"
          aria-hidden="true"
        />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="explore-city-search-listbox"
          aria-autocomplete="list"
          aria-label="Search cities"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((prev) =>
                matches.length === 0 ? -1 : prev < matches.length - 1 ? prev + 1 : 0
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((prev) =>
                matches.length === 0 ? -1 : prev > 0 ? prev - 1 : matches.length - 1
              );
            } else if (e.key === "Enter") {
              e.preventDefault();
              const target = activeIndex >= 0 ? matches[activeIndex] : matches[0];
              if (target) {
                navigateToSuggestion(target);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-border-strong/80 bg-surface pl-11 pr-14 text-sm font-medium text-foreground shadow-subtle placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
        />
        <div className="absolute right-3 flex items-center gap-1">
          {loading ? (
            <Loader2
              className="h-4 w-4 animate-spin text-muted-foreground"
              aria-label="Searching locations"
            />
          ) : null}
          {query ? (
            <button
              type="button"
              aria-label="Clear city search"
              onClick={() => {
                setQuery("");
                setActiveIndex(-1);
                setFetchError(null);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-warm hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {open ? (
        <div
          id="explore-city-search-listbox"
          role="listbox"
          aria-label="Matching cities and localities"
          className="absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-80 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 shadow-modal"
        >
          {fetchError ? (
            <div
              role="alert"
              className="mb-1.5 flex items-center justify-between gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-foreground"
            >
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                <span>{fetchError}</span>
              </span>
              <button
                type="button"
                onClick={() => setRetryCounter((n) => n + 1)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs font-semibold text-primary hover:bg-warm"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : null}

          {!normalizedQuery ? (
            <p className="px-3 pb-1 pt-1.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              Featured Cities &amp; Markets
            </p>
          ) : null}

          {matches.length > 0 ? (
            matches.map((item, idx) => {
              const isHighlighted = idx === activeIndex;
              const entityLabel =
                item.entityType === "LOCALITY"
                  ? "Locality"
                  : item.entityType === "SEARCH_REGION"
                    ? "Region"
                    : "City";

              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => navigateToSuggestion(item)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    isHighlighted ? "bg-primary-subtle text-foreground" : "hover:bg-warm/70"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                        item.entityType === "LOCALITY"
                          ? "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                          : "border-border bg-warm/70 text-primary"
                      )}
                    >
                      {item.entityType === "SEARCH_REGION" ? (
                        <Compass className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {renderHighlightedText(item.name, query)}
                        </p>
                        {item.matchedAlias ? (
                          <span className="rounded bg-warm px-1.5 py-0.5 text-xs font-medium text-slate-blue-700">
                            alias: {item.matchedAlias}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.parentContext}
                        {item.localityCount > 0
                          ? ` · ${item.localityCount} ${item.localityCount === 1 ? "locality" : "localities"}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.activePropertyCount > 0 ? (
                      <Badge variant="secondary" className="text-xs font-semibold tabular-nums">
                        {item.activePropertyCount}{" "}
                        {item.activePropertyCount === 1 ? "listing" : "listings"}
                      </Badge>
                    ) : null}
                    <span className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-blue-700">
                      {entityLabel}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          ) : loading ? (
            <div className="flex items-center gap-2.5 px-3 py-4 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>Searching supported Indian cities &amp; localities…</span>
            </div>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">
                No supported city matches &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1">
                Try searching Bengaluru, Mumbai, Gurugram, Noida, Delhi, Pune, or browse by state below.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Refined Reusable City Discovery Card (`4:3` architectural framing).
 * Renders verified city photography only when an exact authorized local/CMS image exists;
 * otherwise renders a clean typographic neutral card without fake placeholder imagery.
 */
export function CityCard({
  city,
  featured = false,
  priority = false,
}: {
  city: DiscoveryCityItem;
  featured?: boolean;
  /** The first card on the page: its photo is the largest thing on screen, so it loads at once. */
  priority?: boolean;
}) {
  const imageSrc = resolveCityImage(city.slug || city.name, city.imageUrl ?? null);
  const countLabel =
    city.activePropertyCount > 0
      ? `${city.activePropertyCount} ${city.activePropertyCount === 1 ? "Active Listing" : "Active Listings"}`
      : null;

  return (
    <Link
      href={city.href}
      onClick={() => {
        if (city.kind === "CITY") persistRecentCity(city.name);
        startNavigationProgress(city.href);
      }}
      className={cn(
        "group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        featured ? "h-full" : ""
      )}
    >
      {imageSrc ? (
        <div className="relative overflow-hidden border-b border-border/70 bg-warm">
          <MarketplaceImage
            src={imageSrc}
            alt={`${city.name} real estate market`}
            fallbackVariant="city"
            fallbackLabel={city.name}
            aspectClassName="aspect-[4/3]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            className="transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-inverse/90 via-inverse/45 to-transparent px-3.5 pb-3 pt-12">
            <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white/85">
              {city.kind === "SEARCH_REGION"
                ? "Metro Region"
                : city.stateName ?? "India"}
            </span>
            <h3 className="font-display text-lg font-bold leading-tight text-white sm:text-[19px]">
              {city.name}
            </h3>
          </div>
          {countLabel ? (
            <span className="absolute right-2.5 top-2.5 rounded-md bg-surface/95 px-2 py-0.5 text-xs font-semibold text-primary shadow-subtle tabular-nums">
              {countLabel}
            </span>
          ) : null}
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2 border-b border-border/70 bg-warm/70 px-4 py-4">
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              {city.kind === "SEARCH_REGION"
                ? "Metro Region"
                : city.stateName ?? "India"}
            </span>
            <h3 className="mt-1 truncate font-display text-lg font-bold text-foreground group-hover:text-primary">
              {city.name}
            </h3>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div className="space-y-1.5">
          {!imageSrc && countLabel ? (
            <span className="inline-block rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
              {countLabel}
            </span>
          ) : null}
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {city.description ||
              (city.localityCount > 0
                ? `Explore ${city.localityCount} ${city.localityCount === 1 ? "verified locality" : "verified localities"} across ${city.name}.`
                : `Browse residential, commercial, and plotted properties in ${city.name}.`)}
          </p>
          {city.activeProjectCount > 0 ? (
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-blue-700">
              <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>
                {city.activeProjectCount}{" "}
                {city.activeProjectCount === 1 ? "published project" : "published projects"}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs font-semibold text-primary">
          <span className="truncate">Explore {city.name}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}

/**
 * Balanced Featured Cities Discovery Grid:
 * 2 columns on mobile, 3 columns on tablet, 4 columns on desktop — crisp commercial density
 * without oversized tourism banners pushing markets below the fold.
 */
export function FeaturedCityGrid({
  cities,
}: {
  cities: readonly DiscoveryCityItem[];
}) {
  if (cities.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {cities.map((city, index) => (
        <CityCard key={`${city.kind}-${city.id}`} city={city} featured priority={index === 0} />
      ))}
    </div>
  );
}

/**
 * Compact City-Scoped Quick Search Bar (Preserves Selected City Across Intent Changes)
 * Styled cleanly with Property25 Burgundy Prime, Warm Ivory, Soft Gray & Deep Slate tokens.
 */
export function CityQuickSearch({
  cityName,
  citySlug,
  localities,
  defaultLocality = "",
}: {
  cityName: string;
  citySlug: string;
  localities: readonly DiscoveryLocalityItem[];
  defaultLocality?: string;
}) {
  const router = useRouter();
  const [intent, setIntent] = React.useState<SearchIntentValue>("buy");
  const [locality, setLocality] = React.useState(defaultLocality);
  const [propertyType, setPropertyType] = React.useState<string>("");
  const [maxBudget, setMaxBudget] = React.useState<string>("");
  const [bhk, setBhk] = React.useState<number | null>(null);

  const activeTabConfig =
    SEARCH_INTENT_TABS.find((t) => t.intent === intent) ?? SEARCH_INTENT_TABS[0]!;

  const applicableTypes = React.useMemo(
    () => PROPERTY_TYPE_OPTIONS.filter((opt) => opt.applicableIntents.includes(intent)),
    [intent]
  );

  const budgetOptions =
    intent === "rent" || intent === "pg" ? RENT_BUDGET_BRACKETS : BUY_BUDGET_BRACKETS;

  const handleIntentChange = (nextIntent: SearchIntentValue) => {
    setIntent(nextIntent);
    setPropertyType("");
    setMaxBudget("");
    if (nextIntent !== "buy" && nextIntent !== "rent" && nextIntent !== "projects") {
      setBhk(null);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    persistRecentCity(cityName);

    if (intent === "projects") {
      const params = new URLSearchParams();
      params.set("city", cityName);
      if (locality) params.set("locality", locality);
      if (maxBudget) params.set("maxPrice", maxBudget);
      const target = `/projects?${params.toString()}`;
      startNavigationProgress(target);
      router.push(target);
      return;
    }

    const qs = buildSearchQueryString({
      intent,
      city: cityName,
      locality: locality || undefined,
      propertyType: propertyType
        ? [propertyType as (typeof PROPERTY_TYPE_OPTIONS)[number]["value"]]
        : [],
      bhk: activeTabConfig.supportsBhk && bhk ? [bhk] : [],
      maxPrice: maxBudget ? Number(maxBudget) : undefined,
      page: 1,
    });
    const target = `/search?${qs}`;
    startNavigationProgress(target);
    router.push(target);
  };

  const selectClassName =
    "h-11 w-full appearance-none rounded-lg border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20";

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Search properties in ${cityName}`}
      className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      {/* Intent Tabs (preserves selected city across switches) */}
      <div
        role="tablist"
        aria-label={`Property intent in ${cityName}`}
        className="no-scrollbar mb-4 flex items-center gap-1 overflow-x-auto border-b border-border/80 pb-3"
      >
        {SEARCH_INTENT_TABS.map((tab) => {
          const isActive = tab.intent === intent;
          return (
            <button
              key={tab.intent}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleIntentChange(tab.intent)}
              className={cn(
                "shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px]",
                isActive
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:bg-warm hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
        <span className="ml-auto hidden items-center gap-1.5 rounded-md border border-border bg-warm/80 px-2.5 py-1 text-xs font-semibold text-foreground md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{cityName}</span>
        </span>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* Locality Selector */}
        <div className="lg:col-span-4">
          <label
            htmlFor={`city-quick-locality-${citySlug}`}
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-blue-700"
          >
            Locality in {cityName}
          </label>
          <div className="relative">
            <select
              id={`city-quick-locality-${citySlug}`}
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className={selectClassName}
            >
              <option value="">All localities in {cityName}</option>
              {localities.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {loc.name}
                  {loc.pincode ? ` (${loc.pincode})` : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Property Type */}
        <div className="lg:col-span-3">
          <label
            htmlFor={`city-quick-type-${citySlug}`}
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-blue-700"
          >
            Property Type
          </label>
          <div className="relative">
            <select
              id={`city-quick-type-${citySlug}`}
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className={selectClassName}
            >
              <option value="">All {activeTabConfig.shortLabel} Types</option>
              {applicableTypes.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Budget */}
        <div className="lg:col-span-3">
          <label
            htmlFor={`city-quick-budget-${citySlug}`}
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-blue-700"
          >
            Max Budget
          </label>
          <div className="relative">
            <select
              id={`city-quick-budget-${citySlug}`}
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className={selectClassName}
            >
              <option value="">Any Budget</option>
              {budgetOptions.map((opt) => (
                <option key={opt.value} value={String(opt.value)}>
                  Up to {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-end lg:col-span-2">
          <Button
            type="submit"
            variant="primary"
            className="h-11 w-full gap-1.5 rounded-lg font-semibold shadow-subtle"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </div>
      </div>

      {/* Optional BHK Chips ONLY for Residential / Projects intents */}
      {activeTabConfig.supportsBhk ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-blue-700">
            BHK:
          </span>
          {BHK_OPTIONS.map((opt) => {
            const selected = bhk === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setBhk(selected ? null : opt.value)}
                className={cn(
                  "rounded-md border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm"
                )}
              >
                {opt.label}
              </button>
            );
          })}
          <Link
            href={`/search?intent=${encodeURIComponent(intent)}&city=${encodeURIComponent(cityName)}`}
            onClick={() =>
              startNavigationProgress(
                `/search?intent=${encodeURIComponent(intent)}&city=${encodeURIComponent(cityName)}`
              )
            }
            className="ml-auto text-xs font-semibold text-primary hover:underline"
          >
            Open all advanced filters →
          </Link>
        </div>
      ) : null}
    </form>
  );
}

/**
 * Compact Reusable LocalityCard Component (text-led architectural card)
 */
export function LocalityCard({ locality }: { locality: DiscoveryLocalityItem }) {
  return (
    <Link
      href={locality.href}
      onClick={() => startNavigationProgress(locality.href)}
      className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
            <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{locality.cityName}</span>
          </span>
          {locality.pincode ? (
            <span className="font-mono text-xs text-muted-foreground">
              {locality.pincode}
            </span>
          ) : null}
        </div>
        <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-primary">
          {locality.name}
        </h3>
        <p className="truncate text-xs text-muted-foreground">
          {[locality.district, locality.stateName].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
          <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          <span>
            {locality.activePropertyCount > 0
              ? `${locality.activePropertyCount} ${locality.activePropertyCount === 1 ? "active listing" : "active listings"}`
              : "Explore locality"}
          </span>
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

/**
 * Filterable Locality Directory Grid inside a City page
 * - Distinguishes localities with active published listings vs other verified localities.
 * - Supports text/PIN search, active-only filter, alphabetical quick-filter, and direct Locality Comparison CTA.
 */
export function LocalitySearch({
  cityName,
  localities,
}: {
  cityName: string;
  localities: readonly DiscoveryLocalityItem[];
}) {
  const [query, setQuery] = React.useState("");
  const [inventoryFilter, setInventoryFilter] = React.useState<"ALL" | "WITH_LISTINGS">("ALL");
  const [selectedLetter, setSelectedLetter] = React.useState<string>("ALL");

  const withListingsCount = React.useMemo(
    () => localities.filter((l) => l.activePropertyCount > 0).length,
    [localities]
  );

  const availableLetters = React.useMemo(() => {
    const letters = new Set<string>();
    for (const loc of localities) {
      const ch = loc.name.trim().charAt(0).toUpperCase();
      if (/^[A-Z]$/.test(ch)) letters.add(ch);
    }
    return Array.from(letters).sort();
  }, [localities]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return localities.filter((loc) => {
      if (inventoryFilter === "WITH_LISTINGS" && loc.activePropertyCount <= 0) {
        return false;
      }
      if (
        selectedLetter !== "ALL" &&
        loc.name.trim().charAt(0).toUpperCase() !== selectedLetter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        (loc.pincode && loc.pincode.includes(q)) ||
        (loc.district && loc.district.toLowerCase().includes(q))
      );
    });
  }, [localities, query, inventoryFilter, selectedLetter]);

  if (localities.length === 0) return null;

  const compareHref =
    localities.length >= 2
      ? `/localities/compare?a=${encodeURIComponent(
          `${localities[0]!.citySlug}/${localities[0]!.slug}`
        )}&b=${encodeURIComponent(`${localities[1]!.citySlug}/${localities[1]!.slug}`)}`
      : "/localities/compare";

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={`Filter ${cityName} localities by inventory`}
            className="inline-flex rounded-lg border border-border bg-surface p-1 shadow-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inventoryFilter === "ALL"}
              onClick={() => setInventoryFilter("ALL")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition",
                inventoryFilter === "ALL"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All Localities ({localities.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inventoryFilter === "WITH_LISTINGS"}
              onClick={() => setInventoryFilter("WITH_LISTINGS")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition",
                inventoryFilter === "WITH_LISTINGS"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              With Active Listings ({withListingsCount})
            </button>
          </div>

          {localities.length >= 2 ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 bg-surface text-xs font-semibold"
            >
              <Link href={compareHref}>Compare {cityName} Localities →</Link>
            </Button>
          ) : null}
        </div>

        {localities.length > 3 ? (
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={`Filter localities in ${cityName}`}
              placeholder={`Filter localities in ${cityName} by name or PIN...`}
              className="h-10 w-full rounded-lg border border-border bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear locality filter"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {availableLetters.length > 4 ? (
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Alphabetical locality filter"
        >
          <button
            type="button"
            onClick={() => setSelectedLetter("ALL")}
            className={cn(
              "h-7 rounded-md border px-2 text-xs font-semibold transition",
              selectedLetter === "ALL"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-muted-foreground hover:text-foreground"
            )}
          >
            All
          </button>
          {availableLetters.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={cn(
                "h-7 min-w-[28px] rounded-md border px-1.5 text-xs font-semibold transition",
                selectedLetter === letter
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              {letter}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((loc) => (
            <LocalityCard key={loc.id} locality={loc} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-muted-foreground">
          {query
            ? `No localities in ${cityName} match "${query}".`
            : `No localities in ${cityName} match the selected filter.`}
        </div>
      )}
    </div>
  );
}
