"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { saveRecentSearch } from "@/lib/search/recent-searches";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LocationAutocomplete } from "./location-autocomplete";
import { BudgetSelector } from "./budget-selector";
import { PropertyTypeSelector } from "./property-type-selector";
import {
  BHK_OPTIONS,
  INDIAN_METRO_MARKETS,
  PG_SHARING_OPTIONS,
  POSSESSION_OPTIONS,
  SEARCH_INTENT_TABS,
} from "@/lib/constants/marketplace";
import {
  buildSearchQueryString,
  propertySearchFilterSchema,
  type PgSharingValue,
  type PossessionStatusValue,
  type PropertyTypeValue,
  type SearchIntentValue,
} from "@/validations/search";
import { serializeAdvancedSearchUrl } from "@/validations/search-config";
import type {
  DatabaseConnectionStatus,
  LocationSuggestionItem,
} from "@/types";
import { cn } from "@/lib/utils/cn";

const HERO_LEGACY_TYPE_TO_SLUG: Record<PropertyTypeValue, string> = {
  APARTMENT: "apartment",
  INDEPENDENT_HOUSE: "independent-house",
  VILLA: "villa",
  FARMHOUSE: "farmhouse",
  BUILDER_FLOOR: "builder-floor",
  PENTHOUSE: "penthouse",
  STUDIO: "studio-apartment",
  RESIDENTIAL_PLOT: "residential-plot",
  COMMERCIAL_OFFICE: "office-space",
  RETAIL_SHOP: "commercial-shop",
  WAREHOUSE: "warehouse",
  CO_WORKING: "dedicated-desk",
  PG_ACCOMMODATION: "unisex-pg",
};

export interface HeroSearchProps {
  initialDbStatus: DatabaseConnectionStatus;
  defaultIntent?: SearchIntentValue;
  defaultCity?: string;
  defaultLocality?: string;
  defaultState?: string;
  defaultDistrict?: string;
  defaultMinBudget?: number;
  defaultMaxBudget?: number;
  defaultBedrooms?: readonly number[];
  defaultPropertyTypes?: readonly PropertyTypeValue[];
  defaultPossession?: PossessionStatusValue;
  defaultPgSharing?: PgSharingValue;
  availableCities?: readonly string[];
  onSearchNavigate?: (targetUrl: string) => void;
  onSubmitted?: () => void;
  className?: string;
}

/**
 * Property25 Signature Search Omnibox (Phase 07)
 * - Clean elevated white container anchored cleanly onto the Ivory Creme hero horizon.
 * - Accessible horizontal Transaction Intent Tabs with Burgundy Prime active bar.
 * - Dominant primary row: City Select + Pan-India Location Autocomplete + Burgundy Prime Search CTA.
 * - Structured Ivory Creme refinement tray for Budget, BHK / Possession / Sharing, Property Types,
 *   progressive Advanced Filters link, and one-click Reset.
 * - Preserves 100% of existing canonical location slugs, URL serializers, and Zod validation.
 */
export function HeroSearch({
  initialDbStatus: _initialDbStatus,
  defaultIntent = "buy",
  defaultCity = "ALL_INDIA",
  defaultLocality = "",
  defaultState,
  defaultDistrict,
  defaultMinBudget,
  defaultMaxBudget,
  defaultBedrooms = [],
  defaultPropertyTypes = [],
  defaultPossession,
  defaultPgSharing,
  availableCities,
  onSearchNavigate,
  onSubmitted,
  className,
}: HeroSearchProps) {
  const router = useRouter();
  const cityOptions =
    availableCities && availableCities.length > 0
      ? availableCities
      : INDIAN_METRO_MARKETS;

  const [intent, setIntent] = React.useState<SearchIntentValue>(defaultIntent);
  const [city, setCity] = React.useState<string>(defaultCity);
  const [selectedCitySlug, setSelectedCitySlug] = React.useState<string | undefined>(
    undefined,
  );
  const [selectedRegionSlug, setSelectedRegionSlug] = React.useState<
    string | undefined
  >(undefined);
  const [selectedState, setSelectedState] = React.useState<string | undefined>(
    defaultState,
  );
  const [selectedDistrict, setSelectedDistrict] = React.useState<
    string | undefined
  >(defaultDistrict);
  const [localityQuery, setLocalityQuery] = React.useState<string>(defaultLocality);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = React.useState<
    PropertyTypeValue[]
  >([...defaultPropertyTypes]);
  const [minBudget, setMinBudget] = React.useState<number | undefined>(
    defaultMinBudget,
  );
  const [maxBudget, setMaxBudget] = React.useState<number | undefined>(
    defaultMaxBudget,
  );
  const [selectedBedrooms, setSelectedBedrooms] = React.useState<number[]>([
    ...defaultBedrooms,
  ]);
  const [possessionStatus, setPossessionStatus] = React.useState<
    PossessionStatusValue | undefined
  >(defaultPossession);
  const [pgSharing, setPgSharing] = React.useState<PgSharingValue | undefined>(
    defaultPgSharing,
  );
  const [validationError, setValidationError] = React.useState<string | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const submitResetTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (submitResetTimerRef.current !== null) {
        window.clearTimeout(submitResetTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    setCity(defaultCity);
    setSelectedCitySlug(undefined);
    setSelectedRegionSlug(undefined);
  }, [defaultCity]);
  React.useEffect(() => setIntent(defaultIntent), [defaultIntent]);
  React.useEffect(() => setLocalityQuery(defaultLocality), [defaultLocality]);
  React.useEffect(() => setSelectedState(defaultState), [defaultState]);
  React.useEffect(() => setSelectedDistrict(defaultDistrict), [defaultDistrict]);

  const activeTabConfig =
    SEARCH_INTENT_TABS.find((t) => t.intent === intent) ??
    SEARCH_INTENT_TABS[0]!;

  const hasActiveRefinements =
    localityQuery.trim().length > 0 ||
    Boolean(selectedState) ||
    Boolean(selectedDistrict) ||
    selectedPropertyTypes.length > 0 ||
    minBudget !== undefined ||
    maxBudget !== undefined ||
    selectedBedrooms.length > 0 ||
    possessionStatus !== undefined ||
    pgSharing !== undefined;

  const advancedFiltersHref = React.useMemo(() => {
    if (intent === "projects") {
      return city && city !== "ALL_INDIA"
        ? `/projects?city=${encodeURIComponent(city)}`
        : "/projects";
    }
    const purposeMap = {
      buy: "buy",
      rent: "rent",
      commercial: "lease",
      pg: "rent",
      plots: "buy",
    } as const;
    const categoryMap = {
      buy: "residential",
      rent: "residential",
      commercial: "commercial",
      pg: "pg-coliving",
      plots: "land-plots",
    } as const;

    return serializeAdvancedSearchUrl(
      {
        purpose: purposeMap[intent],
        category: categoryMap[intent],
        city: city === "ALL_INDIA" ? undefined : selectedCitySlug ?? city,
        region: selectedRegionSlug,
        state: selectedState,
        district: selectedDistrict,
      },
      "/properties",
    );
  }, [intent, city, selectedCitySlug, selectedRegionSlug, selectedState, selectedDistrict]);

  const handleIntentChange = (nextIntent: SearchIntentValue) => {
    const nextConfig =
      SEARCH_INTENT_TABS.find((t) => t.intent === nextIntent) ??
      SEARCH_INTENT_TABS[0]!;

    setIntent(nextIntent);
    setSelectedPropertyTypes([]);
    setMinBudget(undefined);
    setMaxBudget(undefined);

    if (!nextConfig.supportsBhk) {
      setSelectedBedrooms([]);
    }
    if (!nextConfig.supportsPossession) {
      setPossessionStatus(undefined);
    }
    if (!nextConfig.supportsPgSharing) {
      setPgSharing(undefined);
    }
    setValidationError(null);
  };

  const handleTogglePropertyType = (type: PropertyTypeValue) => {
    setSelectedPropertyTypes((prev) =>
      prev.includes(type)
        ? prev.filter((item) => item !== type)
        : [...prev, type],
    );
  };

  const handleToggleBedroom = (bhk: number) => {
    setSelectedBedrooms((prev) =>
      prev.includes(bhk) ? prev.filter((item) => item !== bhk) : [...prev, bhk],
    );
  };

  const handleSelectSuggestion = (suggestion: LocationSuggestionItem) => {
    if (suggestion.kind === "SEARCH_REGION") {
      setCity(suggestion.city);
      setSelectedRegionSlug(suggestion.slug);
      setSelectedCitySlug(undefined);
      setSelectedState(undefined);
      setSelectedDistrict(undefined);
      setLocalityQuery("");
      return;
    }
    if (suggestion.kind === "CITY") {
      setCity(suggestion.city);
      setSelectedCitySlug(suggestion.slug);
      setSelectedRegionSlug(undefined);
      setSelectedState(undefined);
      setSelectedDistrict(undefined);
      setLocalityQuery("");
      return;
    }
    if (suggestion.kind === "STATE") {
      setCity("ALL_INDIA");
      setSelectedCitySlug(undefined);
      setSelectedRegionSlug(undefined);
      setSelectedState(suggestion.state);
      setSelectedDistrict(undefined);
      setLocalityQuery("");
      return;
    }
    if (suggestion.kind === "DISTRICT") {
      setCity("ALL_INDIA");
      setSelectedCitySlug(undefined);
      setSelectedRegionSlug(undefined);
      setSelectedState(suggestion.state);
      setSelectedDistrict(suggestion.district ?? suggestion.city);
      setLocalityQuery("");
      return;
    }
    if (suggestion.kind === "PROJECT") {
      setCity(
        suggestion.city && suggestion.city !== "India"
          ? suggestion.city
          : "ALL_INDIA",
      );
      setSelectedCitySlug(undefined);
      setSelectedRegionSlug(undefined);
      setSelectedState(undefined);
      setSelectedDistrict(undefined);
      setLocalityQuery(suggestion.locality);
      return;
    }
    setCity(suggestion.city || "ALL_INDIA");
    setSelectedCitySlug(undefined);
    setSelectedRegionSlug(undefined);
    setSelectedState(undefined);
    setSelectedDistrict(undefined);
    setLocalityQuery(suggestion.locality);
  };

  const handleResetFilters = () => {
    setLocalityQuery("");
    setSelectedCitySlug(undefined);
    setSelectedRegionSlug(undefined);
    setSelectedState(undefined);
    setSelectedDistrict(undefined);
    setSelectedPropertyTypes([]);
    setMinBudget(undefined);
    setMaxBudget(undefined);
    setSelectedBedrooms([]);
    setPossessionStatus(undefined);
    setPgSharing(undefined);
    setValidationError(null);
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = propertySearchFilterSchema.safeParse({
      transactionType: activeTabConfig.transactionType,
      intent,
      state: selectedState,
      district: selectedDistrict,
      city: city === "ALL_INDIA" ? undefined : city,
      localityQuery: localityQuery.trim() || undefined,
      propertyTypes: selectedPropertyTypes,
      minBudget,
      maxBudget,
      bedrooms: activeTabConfig.supportsBhk ? selectedBedrooms : [],
      possessionStatus: activeTabConfig.supportsPossession
        ? possessionStatus
        : undefined,
      pgSharing: activeTabConfig.supportsPgSharing ? pgSharing : undefined,
    });

    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Invalid search parameters.",
      );
      return;
    }

    let targetUrl: string;
    if (intent === "projects") {
      const queryString = buildSearchQueryString({
        intent,
        state: selectedState,
        district: selectedDistrict,
        city: city === "ALL_INDIA" ? undefined : city,
        locality: parsed.data.localityQuery,
        propertyType: parsed.data.propertyTypes,
        minPrice: parsed.data.minBudget,
        maxPrice: parsed.data.maxBudget,
        bhk: activeTabConfig.supportsBhk ? parsed.data.bedrooms : undefined,
        status: activeTabConfig.supportsPossession
          ? parsed.data.possessionStatus
          : undefined,
      });
      targetUrl = `/search?${queryString}`;
    } else {
      const purposeMap = {
        buy: "buy",
        rent: "rent",
        commercial: "lease",
        pg: "rent",
        plots: "buy",
      } as const;
      const categoryMap = {
        buy: "residential",
        rent: "residential",
        commercial: "commercial",
        pg: "pg-coliving",
        plots: "land-plots",
      } as const;

      const mappedTypeSlugs = parsed.data.propertyTypes.map(
        (t) => HERO_LEGACY_TYPE_TO_SLUG[t],
      );

      targetUrl = serializeAdvancedSearchUrl(
        {
          purpose: purposeMap[intent],
          category: categoryMap[intent],
          type: mappedTypeSlugs.length === 1 ? mappedTypeSlugs[0] : undefined,
          types: mappedTypeSlugs.length > 1 ? mappedTypeSlugs : undefined,
          state: selectedState,
          district: selectedDistrict,
          region: selectedRegionSlug,
          city: selectedRegionSlug
            ? undefined
            : city === "ALL_INDIA"
              ? undefined
              : selectedCitySlug ?? city,
          localities: parsed.data.localityQuery
            ? [parsed.data.localityQuery]
            : undefined,
          minPrice: parsed.data.minBudget,
          maxPrice: parsed.data.maxBudget,
          bhk: activeTabConfig.supportsBhk ? parsed.data.bedrooms : undefined,
          possession:
            activeTabConfig.supportsPossession && parsed.data.possessionStatus
              ? [parsed.data.possessionStatus]
              : undefined,
          pgSharing:
            activeTabConfig.supportsPgSharing && parsed.data.pgSharing
              ? [parsed.data.pgSharing]
              : undefined,
        },
        "/properties",
      );
    }

    const summaryParts = [
      activeTabConfig.label,
      selectedState
        ? selectedDistrict
          ? `${selectedDistrict}, ${selectedState}`
          : selectedState
        : city && city !== "ALL_INDIA"
          ? city
          : "All India",
      parsed.data.localityQuery || null,
      activeTabConfig.supportsBhk && parsed.data.bedrooms.length > 0
        ? parsed.data.bedrooms.map((b) => (b === 0 ? "Studio" : `${b} BHK`)).join("/")
        : null,
    ].filter(Boolean);
    saveRecentSearch(targetUrl, summaryParts.join(" · "));

    if (isSubmitting) return;
    setIsSubmitting(true);
    startNavigationProgress(targetUrl);
    if (submitResetTimerRef.current !== null) {
      window.clearTimeout(submitResetTimerRef.current);
    }
    submitResetTimerRef.current = window.setTimeout(() => {
      setIsSubmitting(false);
    }, 6000);

    onSubmitted?.();
    if (onSearchNavigate) {
      onSearchNavigate(targetUrl);
    } else {
      router.push(targetUrl);
    }
  };

  return (
    <div
      id="discovery-search"
      className={cn(
        "w-full min-w-0 max-w-full overflow-visible rounded-2xl border border-border bg-surface text-foreground shadow-elevated",
        className,
      )}
    >
      {/* Search Mode Tabs */}
      <div
        role="tablist"
        aria-label="Property search categories"
        className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto border-b border-border px-3 pt-2.5 sm:px-6 sm:pt-3"
      >
        {SEARCH_INTENT_TABS.map((tab) => {
          const isActive = tab.intent === intent;
          return (
            <button
              key={tab.intent}
              type="button"
              role="tab"
              id={`search-tab-${tab.intent}`}
              aria-controls="search-panel"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              data-search-intent={tab.intent}
              onKeyDown={(event) => {
                const currentIndex = SEARCH_INTENT_TABS.findIndex(
                  (item) => item.intent === tab.intent,
                );
                let nextIndex: number | null = null;
                if (event.key === "ArrowRight") {
                  nextIndex = (currentIndex + 1) % SEARCH_INTENT_TABS.length;
                } else if (event.key === "ArrowLeft") {
                  nextIndex =
                    (currentIndex - 1 + SEARCH_INTENT_TABS.length) %
                    SEARCH_INTENT_TABS.length;
                } else if (event.key === "Home") {
                  nextIndex = 0;
                } else if (event.key === "End") {
                  nextIndex = SEARCH_INTENT_TABS.length - 1;
                }

                if (nextIndex !== null) {
                  event.preventDefault();
                  const nextTab = SEARCH_INTENT_TABS[nextIndex];
                  if (nextTab) {
                    handleIntentChange(nextTab.intent);
                    event.currentTarget.parentElement
                      ?.querySelector<HTMLButtonElement>(
                        `[data-search-intent="${nextTab.intent}"]`,
                      )
                      ?.focus();
                  }
                }
              }}
              onClick={() => handleIntentChange(tab.intent)}
              className={cn(
                "relative shrink-0 whitespace-nowrap border-b-[2.5px] px-3.5 pb-3 pt-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4 sm:text-sm",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Search Form */}
      <form
        id="search-panel"
        role="tabpanel"
        aria-labelledby={`search-tab-${intent}`}
        tabIndex={0}
        action={intent === "projects" ? "/search" : "/properties"}
        method="GET"
        onSubmit={handleSearchSubmit}
        className="space-y-3.5 p-4 sm:p-5 lg:px-6 lg:py-5"
      >
        <input type="hidden" name="intent" value={intent} />

        {/* Primary Search Row: City + Pan-India Autocomplete + Burgundy Search CTA */}
        <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center">
          {/* City Scope Select */}
          <div className="w-full min-w-0 shrink-0 lg:w-44">
            <Select
              value={city}
              onValueChange={(nextCity) => {
                setCity(nextCity);
                setSelectedCitySlug(undefined);
                setSelectedRegionSlug(undefined);
                setSelectedState(undefined);
                setSelectedDistrict(undefined);
              }}
            >
              <SelectTrigger
                aria-label="Select City"
                className="h-12 rounded-xl border-border bg-warm/75 text-left text-sm font-semibold text-foreground transition-colors duration-fast hover:border-border-strong focus:bg-surface lg:h-[52px]"
              >
                <div className="flex min-w-0 items-center gap-2 truncate">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <SelectValue placeholder="All India" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_INDIA">All India</SelectItem>
                {city !== "ALL_INDIA" && !cityOptions.includes(city) ? (
                  <SelectItem value={city}>{city}</SelectItem>
                ) : null}
                {cityOptions.map((market) => (
                  <SelectItem key={market} value={market}>
                    {market}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Pan-India Location / Locality / Project Autocomplete */}
          <LocationAutocomplete
            city={city}
            value={localityQuery}
            onChange={setLocalityQuery}
            onSelectSuggestion={handleSelectSuggestion}
            onRestoreRecentSearch={(url) => {
              onSubmitted?.();
              if (onSearchNavigate) {
                onSearchNavigate(url);
              } else {
                router.push(url);
              }
            }}
            onBroadenToAllIndia={() => {
              setCity("ALL_INDIA");
              setSelectedCitySlug(undefined);
              setSelectedRegionSlug(undefined);
              setSelectedState(undefined);
              setSelectedDistrict(undefined);
            }}
            placeholder={activeTabConfig.searchPlaceholder}
            className="min-w-0"
            inputClassName="h-12 rounded-xl border-input bg-surface text-sm shadow-subtle focus-visible:border-primary lg:h-[52px]"
          />

          {/* Primary Burgundy Prime CTA */}
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className="h-12 w-full shrink-0 gap-2 rounded-xl px-6 text-sm font-semibold shadow-card lg:h-[52px] lg:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Searching…</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search Properties</span>
              </>
            )}
          </Button>
        </div>

        {/* Active Geographic Scope Indicator (State / District / Search Region) */}
        {(selectedState || selectedDistrict || selectedRegionSlug) ? (
          <div
            aria-label="Selected geographic area"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-subtle pl-2.5 pr-1 text-xs font-semibold text-primary">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {selectedDistrict && selectedState
                  ? `${selectedDistrict} District, ${selectedState}`
                  : selectedState
                    ? selectedState
                    : `${city} (Region)`}
              </span>
              <button
                type="button"
                aria-label="Clear selected geographic area"
                onClick={() => {
                  setCity("ALL_INDIA");
                  setSelectedCitySlug(undefined);
                  setSelectedRegionSlug(undefined);
                  setSelectedState(undefined);
                  setSelectedDistrict(undefined);
                }}
                className="inline-flex h-5 w-5 items-center justify-center rounded text-primary hover:bg-primary/15"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          </div>
        ) : null}

        {/* Structured Ivory Refinement Tray */}
        <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-warm/65 p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5">
            {/* Budget Selector */}
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2.5">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.11em] text-slate-blue-700">
                Budget
              </span>
              <BudgetSelector
                transactionType={activeTabConfig.transactionType}
                minBudget={minBudget}
                maxBudget={maxBudget}
                onMinBudgetChange={(nextMin) => {
                  setMinBudget(nextMin);
                  setValidationError(null);
                }}
                onMaxBudgetChange={(nextMax) => {
                  setMaxBudget(nextMax);
                  setValidationError(null);
                }}
              />
            </div>

            {/* Contextual BHK / Possession / Sharing Filters */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {activeTabConfig.supportsBhk ? (
                <div
                  role="group"
                  aria-label="BHK Configuration"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                    BHK
                  </span>
                  {BHK_OPTIONS.map((bhk) => {
                    const active = selectedBedrooms.includes(bhk.value);
                    return (
                      <button
                        key={bhk.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleBedroom(bhk.value)}
                        className={cn(
                          "min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm",
                        )}
                      >
                        {bhk.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {activeTabConfig.supportsPossession ? (
                <div
                  role="group"
                  aria-label="Possession Status"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                    Status
                  </span>
                  {POSSESSION_OPTIONS.map((opt) => {
                    const active = possessionStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setPossessionStatus(active ? undefined : opt.value)
                        }
                        className={cn(
                          "min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {activeTabConfig.supportsPgSharing ? (
                <div
                  role="group"
                  aria-label="Sharing Preference"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                    Sharing
                  </span>
                  {PG_SHARING_OPTIONS.map((opt) => {
                    const active = pgSharing === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setPgSharing(active ? undefined : opt.value)
                        }
                        className={cn(
                          "min-h-8 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm",
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Property Type Quick Chips + Progressive Advanced Filters Entry + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-2.5 lg:flex-nowrap">
            <div className="relative min-w-0 flex-1">
              <div className="overflow-x-auto pr-12 no-scrollbar">
                <PropertyTypeSelector
                  transactionType={activeTabConfig.transactionType}
                  intent={intent}
                  selectedTypes={selectedPropertyTypes}
                  onToggleType={handleTogglePropertyType}
                  className="lg:flex-nowrap"
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-warm via-warm/90 to-transparent"
              />
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:border-l lg:border-border/70 lg:pl-3">
              <Link
                href={advancedFiltersHref}
                prefetch={false}
                onClick={() => onSubmitted?.()}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-slate-blue-700 transition-colors duration-fast hover:border-primary hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <SlidersHorizontal className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Advanced Filters</span>
              </Link>

              <button
                type="button"
                onClick={handleResetFilters}
                className={cn(
                  "inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  hasActiveRefinements
                    ? "bg-primary-subtle text-primary hover:bg-primary/15"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {validationError ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
          >
            {validationError}
          </p>
        ) : null}
      </form>
    </div>
  );
}
