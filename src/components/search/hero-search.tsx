"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  RotateCcw,
  Search,
} from "lucide-react";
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
  className?: string;
}

/**
 * Interactive Property Search Widget (UI-10 / UI-11 Signature Search Bar)
 * - Floating white architectural card with sleek horizontally-scrollable SearchIntentTabs.
 * - Uncluttered primary row: City + Pan-India Location/Project/Landmark Autocomplete + solid blue CTA.
 * - Calm recessed refinement strip for Budget, Property Types, BHK, Possession, and PG Sharing.
 * - Preserves canonical location slugs (homonym-safe), state/district/region scope, and URL parameters.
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
    undefined
  );
  const [selectedRegionSlug, setSelectedRegionSlug] = React.useState<
    string | undefined
  >(undefined);
  const [selectedState, setSelectedState] = React.useState<string | undefined>(
    defaultState
  );
  const [selectedDistrict, setSelectedDistrict] = React.useState<
    string | undefined
  >(defaultDistrict);
  const [localityQuery, setLocalityQuery] = React.useState<string>(defaultLocality);
  const [selectedPropertyTypes, setSelectedPropertyTypes] = React.useState<
    PropertyTypeValue[]
  >([...defaultPropertyTypes]);
  const [minBudget, setMinBudget] = React.useState<number | undefined>(
    defaultMinBudget
  );
  const [maxBudget, setMaxBudget] = React.useState<number | undefined>(
    defaultMaxBudget
  );
  const [selectedBedrooms, setSelectedBedrooms] = React.useState<number[]>([
    ...defaultBedrooms,
  ]);
  const [possessionStatus, setPossessionStatus] = React.useState<
    PossessionStatusValue | undefined
  >(defaultPossession);
  const [pgSharing, setPgSharing] = React.useState<PgSharingValue | undefined>(
    defaultPgSharing
  );
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );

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
        : [...prev, type]
    );
  };

  const handleToggleBedroom = (bhk: number) => {
    setSelectedBedrooms((prev) =>
      prev.includes(bhk) ? prev.filter((item) => item !== bhk) : [...prev, bhk]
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
      setCity(suggestion.city && suggestion.city !== "India" ? suggestion.city : "ALL_INDIA");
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
        parsed.error.issues[0]?.message ?? "Invalid search parameters."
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
        (t) => HERO_LEGACY_TYPE_TO_SLUG[t]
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
        "/properties"
      );
    }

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
        "w-full min-w-0 max-w-full overflow-visible rounded-2xl border border-white/25 bg-surface text-foreground shadow-floating",
        className
      )}
    >
      {/* Search Mode Tabs (Scrollable on Mobile, Refined Architectural Underline on Desktop) */}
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
                  (item) => item.intent === tab.intent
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
                        `[data-search-intent="${nextTab.intent}"]`
                      )
                      ?.focus();
                  }
                }
              }}
              onClick={() => handleIntentChange(tab.intent)}
              className={cn(
                "relative shrink-0 whitespace-nowrap border-b-2 px-3.5 pb-3 pt-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4 sm:text-sm",
                isActive
                  ? "border-accent text-accent"
                  : "border-transparent text-muted-foreground hover:text-primary"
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
        className="space-y-4 p-4 sm:p-6"
      >
        <input type="hidden" name="intent" value={intent} />

        {/* Uncluttered Primary Row: City + Location Autocomplete + Search Properties CTA */}
        <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center">
          {/* City Dropdown */}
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
                className="h-12 rounded-xl border-input bg-section/70 text-left text-sm font-semibold text-primary transition-colors duration-fast hover:border-slate-300 focus:bg-surface"
              >
                <div className="flex min-w-0 items-center gap-2 truncate">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-accent"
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

          {/* Location / Project / Landmark Autocomplete */}
          <LocationAutocomplete
            city={city}
            value={localityQuery}
            onChange={setLocalityQuery}
            onSelectSuggestion={handleSelectSuggestion}
            placeholder={activeTabConfig.searchPlaceholder}
            className="min-w-0"
            inputClassName="h-12 rounded-xl border-input bg-surface text-sm shadow-subtle focus-visible:border-accent"
          />

          {/* Primary Blue CTA */}
          <Button
            type="submit"
            variant="accent"
            className="h-12 w-full shrink-0 rounded-xl px-6 text-sm font-semibold shadow-card lg:w-auto"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search Properties</span>
          </Button>
        </div>

        {/* Secondary Filter Strip: Calm Architectural Tray for Budget, BHK/Status & Property Types */}
        <div className="flex flex-col gap-3 rounded-xl border border-border/75 bg-section/65 p-3 sm:p-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Budget Selector */}
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Budget
              </span>
              <BudgetSelector
                transactionType={activeTabConfig.transactionType}
                minBudget={minBudget}
                maxBudget={maxBudget}
                onMinBudgetChange={setMinBudget}
                onMaxBudgetChange={setMaxBudget}
                className="sm:w-[18.5rem]"
              />
            </div>

            {/* Contextual BHK / Possession / Sharing Filters */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {activeTabConfig.supportsBhk ? (
                <div
                  role="group"
                  aria-label="BHK Configuration"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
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
                          "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-warm/60"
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
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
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
                          "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-warm/60"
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
                  <span className="mr-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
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
                          "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                            : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-warm/60"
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

          {/* Property Type Quick Chips + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/60 pt-2.5">
            <PropertyTypeSelector
              transactionType={activeTabConfig.transactionType}
              intent={intent}
              selectedTypes={selectedPropertyTypes}
              onToggleType={handleTogglePropertyType}
            />

            <button
              type="button"
              onClick={handleResetFilters}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                hasActiveRefinements
                  ? "text-accent hover:bg-accent-subtle"
                  : "text-muted-foreground hover:text-primary"
              )}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {validationError ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {validationError}
          </p>
        ) : null}
      </form>
    </div>
  );
}
