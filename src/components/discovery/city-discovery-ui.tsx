"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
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

/**
 * Interactive City Search Autocomplete with keyboard navigation and clear button.
 */
export function CitySearch({
  cities,
  placeholder = "Search any of 5,000+ Indian cities, towns, districts, or aliases (e.g., Ayodhya, Gurugram, Shimla)...",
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
  const [remoteMatches, setRemoteMatches] = React.useState<DiscoveryCityItem[] | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const normalizedQuery = query.trim().toLowerCase();

  React.useEffect(() => {
    if (!open || !normalizedQuery) {
      setRemoteMatches(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/locations/cities?q=${encodeURIComponent(query.trim())}&limit=12&includeRegions=true`,
          { headers: { Accept: "application/json" }, signal: controller.signal }
        );
        if (!cancelled && res.ok) {
          const payload = (await res.json()) as {
            items?: Array<{
              id: string;
              kind: "CITY" | "SEARCH_REGION";
              name: string;
              slug: string;
              stateName?: string | null;
              stateCode?: string | null;
              districtName?: string | null;
              administrativeDistrict?: string | null;
              description?: string | null;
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
                administrativeDistrict: item.districtName ?? item.administrativeDistrict ?? null,
                description: item.description ?? null,
                isPopular: Boolean(item.isPopular),
                aliases: item.aliases ?? [],
                activePropertyCount: 0,
                activeProjectCount: 0,
                localityCount: 0,
                href:
                  item.kind === "SEARCH_REGION"
                    ? `/properties?region=${encodeURIComponent(item.slug)}`
                    : `/cities/${encodeURIComponent(item.slug)}`,
              }))
            );
          }
        }
      } catch {
        // Keep local prop matches cleanly
      }
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, normalizedQuery, query]);

  const matches = React.useMemo(() => {
    if (remoteMatches !== null) return remoteMatches;
    if (!normalizedQuery) return cities.slice(0, 8);
    return cities
      .filter((item) => {
        if (item.name.toLowerCase().includes(normalizedQuery)) return true;
        if (item.slug.toLowerCase().includes(normalizedQuery)) return true;
        if (item.stateName?.toLowerCase().includes(normalizedQuery)) return true;
        return item.aliases.some((alias) =>
          alias.toLowerCase().includes(normalizedQuery)
        );
      })
      .slice(0, 8);
  }, [remoteMatches, cities, normalizedQuery]);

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

  const navigateToCity = (city: DiscoveryCityItem) => {
    setOpen(false);
    router.push(city.href);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full max-w-2xl", className)}>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-4 h-4 w-4 text-muted-foreground"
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
                navigateToCity(target);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-border bg-surface pl-11 pr-10 text-sm font-medium text-primary shadow-subtle placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear city search"
            onClick={() => {
              setQuery("");
              setActiveIndex(-1);
            }}
            className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-section hover:text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          id="explore-city-search-listbox"
          role="listbox"
          aria-label="Matching cities"
          className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-modal"
        >
          {matches.length > 0 ? (
            matches.map((city, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={`${city.kind}-${city.id}`}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onClick={() => navigateToCity(city)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    isHighlighted ? "bg-accent-subtle text-primary" : "hover:bg-section"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-section text-accent">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-primary">
                        {city.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {city.kind === "SEARCH_REGION"
                          ? "Metropolitan Search Region"
                          : city.stateName ?? "India"}
                        {city.localityCount > 0 ? ` · ${city.localityCount} localities` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {city.activePropertyCount > 0 ? (
                      <Badge variant="secondary" className="text-[11px] font-semibold">
                        {city.activePropertyCount}{" "}
                        {city.activePropertyCount === 1 ? "listing" : "listings"}
                      </Badge>
                    ) : null}
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          ) : (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              <p className="font-semibold text-primary">No supported city matches &ldquo;{query}&rdquo;</p>
              <p className="mt-1">Try searching Bengaluru, Mumbai, Gurugram, Noida, Delhi, or Pune.</p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Premium Reusable CityCard Component
 * Displays authentic active counts only when backed by real live inventory.
 */
export function CityCard({
  city,
  featured = false,
}: {
  city: DiscoveryCityItem;
  featured?: boolean;
}) {
  const imageSrc = resolveCityImage(city.slug || city.name, city.imageUrl ?? null);
  const countLabel =
    city.activePropertyCount > 0
      ? `${city.activePropertyCount} ${city.activePropertyCount === 1 ? "Active Listing" : "Active Listings"}`
      : null;

  return (
    <Link
      href={city.href}
      className={cn(
        "group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        featured ? "lg:h-full" : ""
      )}
    >
      <div className="relative overflow-hidden border-b border-border/70 bg-section">
        <MarketplaceImage
          src={imageSrc}
          alt={`${city.name} real estate market`}
          fallbackVariant="city"
          fallbackLabel={city.name}
          aspectClassName={featured ? "aspect-[16/10] lg:aspect-[16/9]" : "aspect-[16/10]"}
          sizes={
            featured
              ? "(max-width: 1024px) 100vw, 50vw"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          }
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-overlay/85 via-overlay/35 to-transparent px-4 pb-3.5 pt-14">
          <span className="inline-block text-[10px] font-bold uppercase tracking-[0.14em] text-inverse-foreground">
            {city.kind === "SEARCH_REGION"
              ? "Metro Region"
              : city.stateName ?? "India"}
          </span>
          <h3
            className={cn(
              "font-display font-bold text-white",
              featured ? "text-xl sm:text-2xl" : "text-lg"
            )}
          >
            {city.name}
          </h3>
        </div>
        {countLabel ? (
          <span className="absolute right-3 top-3 rounded-full bg-surface/95 px-2.5 py-0.5 text-[11px] font-semibold text-primary shadow-subtle backdrop-blur-sm">
            {countLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-1.5">
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {city.description ||
              (city.localityCount > 0
                ? `Explore ${city.localityCount} verified localities across ${city.name}.`
                : `Browse residential, commercial, and plotted listings in ${city.name}.`)}
          </p>
          {city.activeProjectCount > 0 ? (
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
              <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>
                {city.activeProjectCount}{" "}
                {city.activeProjectCount === 1 ? "published project" : "published projects"}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs font-semibold text-accent">
          <span>Explore {city.name}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}

/**
 * Curated Editorial Featured Cities Grid:
 * Top 2 markets highlighted prominently on desktop, remaining popular cities in a balanced 4-column grid.
 */
export function FeaturedCityGrid({
  cities,
}: {
  cities: readonly DiscoveryCityItem[];
}) {
  if (cities.length === 0) return null;

  const spotlight = cities.slice(0, 2);
  const rest = cities.slice(2);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {spotlight.map((city) => (
          <CityCard key={`${city.kind}-${city.id}`} city={city} featured />
        ))}
      </div>

      {rest.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map((city) => (
            <CityCard key={`${city.kind}-${city.id}`} city={city} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Compact City-Scoped Quick Search Bar (Preserves Selected City Across Intent Changes)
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
    if (intent === "projects") {
      const params = new URLSearchParams();
      params.set("city", cityName);
      if (locality) params.set("locality", locality);
      if (maxBudget) params.set("maxPrice", maxBudget);
      router.push(`/projects?${params.toString()}`);
      return;
    }

    const qs = buildSearchQueryString({
      intent,
      city: cityName,
      locality: locality || undefined,
      propertyType: propertyType ? [propertyType as (typeof PROPERTY_TYPE_OPTIONS)[number]["value"]] : [],
      bhk: activeTabConfig.supportsBhk && bhk ? [bhk] : [],
      maxPrice: maxBudget ? Number(maxBudget) : undefined,
      page: 1,
    });
    router.push(`/search?${qs}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Search properties in ${cityName}`}
      className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      {/* Intent Tabs (preserves selected city!) */}
      <div
        role="tablist"
        aria-label={`Property intent in ${cityName}`}
        className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto border-b border-border/80 pb-3"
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
                "shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                isActive
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:bg-section hover:text-primary"
              )}
            >
              {tab.label}
            </button>
          );
        })}
        <span className="ml-auto hidden items-center gap-1.5 rounded-full border border-border bg-section px-3 py-1 text-xs font-semibold text-primary md:inline-flex">
          <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>{cityName}</span>
        </span>
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* Locality Selector */}
        <div className="lg:col-span-4">
          <label
            htmlFor={`city-quick-locality-${citySlug}`}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Locality in {cityName}
          </label>
          <select
            id={`city-quick-locality-${citySlug}`}
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All localities in {cityName}</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.name}>
                {loc.name}
                {loc.pincode ? ` (${loc.pincode})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Property Type */}
        <div className="lg:col-span-3">
          <label
            htmlFor={`city-quick-type-${citySlug}`}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Property Type
          </label>
          <select
            id={`city-quick-type-${citySlug}`}
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">All {activeTabConfig.shortLabel} Types</option>
            {applicableTypes.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Budget */}
        <div className="lg:col-span-3">
          <label
            htmlFor={`city-quick-budget-${citySlug}`}
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Max Budget
          </label>
          <select
            id={`city-quick-budget-${citySlug}`}
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            <option value="">Any Budget</option>
            {budgetOptions.map((opt) => (
              <option key={opt.value} value={String(opt.value)}>
                Up to {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        <div className="flex items-end lg:col-span-2">
          <Button
            type="submit"
            variant="accent"
            className="h-11 w-full gap-1.5 rounded-xl font-semibold shadow-subtle"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </div>
      </div>

      {/* Optional BHK Chips ONLY for Residential / Projects intents */}
      {activeTabConfig.supportsBhk ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  selected
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-section text-primary hover:border-slate-300"
                )}
              >
                {opt.label}
              </button>
            );
          })}
          <Link
            href={`/properties?city=${encodeURIComponent(citySlug)}`}
            className="ml-auto text-xs font-semibold text-accent hover:underline"
          >
            Open all advanced filters →
          </Link>
        </div>
      ) : null}
    </form>
  );
}

/**
 * Compact Reusable LocalityCard Component
 */
export function LocalityCard({ locality }: { locality: DiscoveryLocalityItem }) {
  return (
    <Link
      href={locality.href}
      className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{locality.cityName}</span>
          </span>
          {locality.pincode ? (
            <span className="font-mono text-[11px] text-muted-foreground">
              {locality.pincode}
            </span>
          ) : null}
        </div>
        <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-accent">
          {locality.name}
        </h3>
        <p className="truncate text-xs text-muted-foreground">
          {[locality.district, locality.stateName].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
          <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>
            {locality.activePropertyCount > 0
              ? `${locality.activePropertyCount} ${locality.activePropertyCount === 1 ? "active listing" : "active listings"}`
              : "Explore locality"}
          </span>
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

/**
 * Filterable Locality Directory Grid inside a City page (UI-14 Phase 33)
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
            className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inventoryFilter === "ALL"}
              onClick={() => setInventoryFilter("ALL")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                inventoryFilter === "ALL"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-primary"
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
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                inventoryFilter === "WITH_LISTINGS"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-primary"
              )}
            >
              With Active Listings ({withListingsCount})
            </button>
          </div>

          {localities.length >= 2 ? (
            <Button asChild variant="outline" size="sm" className="h-9 bg-surface text-xs font-semibold">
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
              className="h-10 w-full rounded-xl border border-border bg-surface pl-10 pr-9 text-sm text-primary placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear locality filter"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-primary"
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
              "h-7 rounded-md border px-2 text-[11px] font-semibold transition",
              selectedLetter === "ALL"
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-muted-foreground hover:text-primary"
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
                "h-7 min-w-[28px] rounded-md border px-1.5 text-[11px] font-semibold transition",
                selectedLetter === letter
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-muted-foreground hover:text-primary"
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
