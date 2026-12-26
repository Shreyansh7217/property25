"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import {
  HeroAllFilters,
  HeroAppliedChips,
  HeroBudgetRange,
  HeroLeadFilter,
  HeroMoreFilters,
} from "@/components/search/hero-search-filters";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { PropertyTypeSelector } from "@/components/search/property-type-selector";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { INDIAN_METRO_MARKETS, SEARCH_INTENT_TABS } from "@/lib/constants/marketplace";
import { SELECTED_CITY_EVENT, readSelectedCity } from "@/lib/navigation/selected-city";
import {
  ALL_INDIA,
  applyHeroCity,
  applyHeroSuggestion,
  buildHeroSearchUrl,
  clearHeroFilters,
  createHeroState,
  describeHeroSearch,
  heroAdvancedFiltersHref,
  heroAppliedFilters,
  heroTypeOptions,
  isMonthlyBudget,
  resolveTypedPlace,
  sanitizeHeroState,
  switchHeroCategory,
  typeIdsFromLegacy,
  type HeroSearchState,
} from "@/lib/search/hero-search-model";
import { readCachedLocationSuggestions } from "@/lib/search/location-cache";
import { saveRecentSearch } from "@/lib/search/recent-searches";
import type { DatabaseConnectionStatus, LocationSuggestionItem } from "@/types";
import type {
  PgSharingValue,
  PossessionStatusValue,
  PropertyTypeValue,
  SearchIntentValue,
} from "@/validations/search";
import { cn } from "@/lib/utils/cn";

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
  /**
   * Homepage only: follow the city chosen in the header, and restore the last search made in this
   * tab when someone comes back from the results.
   */
  remember?: boolean;
  className?: string;
}

const MEMORY_KEY = "property25_homepage_search";

function readMemory(): HeroSearchState | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(MEMORY_KEY) ?? "null") as HeroSearchState | null;
    return saved && SEARCH_INTENT_TABS.some((tab) => tab.intent === saved.intent)
      ? sanitizeHeroState(createHeroState(saved))
      : null;
  } catch {
    return null;
  }
}

function writeMemory(state: HeroSearchState) {
  try {
    window.sessionStorage.setItem(MEMORY_KEY, JSON.stringify(state));
  } catch {
    // Storage can be blocked. The search still works; it just is not restored on return.
  }
}

/**
 * Property discovery search: category tabs, then location, type, budget and search in one row.
 * One filter that matters most in the category stays visible; the rest sit behind "More filters"
 * (a panel from `md` up, a drawer on phones). URLs come from `hero-search-model`.
 */
export function HeroSearch({
  defaultIntent = "buy",
  defaultCity = ALL_INDIA,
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
  remember = false,
  className,
}: HeroSearchProps) {
  const router = useRouter();
  const cityOptions = availableCities && availableCities.length > 0 ? availableCities : INDIAN_METRO_MARKETS;
  const [state, setState] = React.useState<HeroSearchState>(() =>
    sanitizeHeroState(
      createHeroState({
        intent: defaultIntent,
        city: defaultCity,
        locality: defaultLocality,
        state: defaultState,
        district: defaultDistrict,
        minBudget: defaultMinBudget,
        maxBudget: defaultMaxBudget,
        // A shared "5+ BHK" link lists 5 to 10; the form has one chip for them.
        bhk: [...new Set(defaultBedrooms.map((n) => Math.min(n, 5)))],
        types: typeIdsFromLegacy(defaultIntent, defaultPropertyTypes),
        possession: defaultPossession,
        pgSharing: defaultPgSharing,
      }),
    ),
  );
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = React.useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const submitTimer = React.useRef<number | null>(null);
  const panelId = React.useId();

  React.useEffect(
    () => () => {
      if (submitTimer.current !== null) window.clearTimeout(submitTimer.current);
    },
    [],
  );

  // The homepage city comes from the URL first, then from the header's remembered choice.
  React.useEffect(() => {
    if (!remember) return;
    const city = defaultCity !== ALL_INDIA ? defaultCity : readSelectedCity() ?? ALL_INDIA;
    const saved = readMemory();
    setState((current) => (saved && saved.city === city ? saved : applyHeroCity(current, city)));
  }, [remember, defaultCity]);

  React.useEffect(() => {
    if (!remember) return;
    const follow = (event: Event) => {
      const city = (event as CustomEvent<string | null>).detail || ALL_INDIA;
      setState((current) => (current.city === city ? current : { ...applyHeroCity(current, city), locality: "" }));
    };
    window.addEventListener(SELECTED_CITY_EVENT, follow);
    return () => window.removeEventListener(SELECTED_CITY_EVENT, follow);
  }, [remember]);

  const update = React.useCallback((change: (current: HeroSearchState) => HeroSearchState) => {
    setState((current) => sanitizeHeroState(change(current)));
  }, []);

  const applied = heroAppliedFilters(state);
  const panelCount = applied.filter((item) => item.place === "panel").length;
  const tab = SEARCH_INTENT_TABS.find((item) => item.intent === state.intent) ?? SEARCH_INTENT_TABS[0]!;
  const area = state.district && state.state ? `${state.district} District, ${state.state}` : state.state;
  const regionLabel = area ?? (state.regionSlug ? `${state.city} region` : null);
  const cityLabel = state.city === ALL_INDIA ? "All India" : state.city;
  const targetUrl = buildHeroSearchUrl(state);

  const go = (url: string) => {
    onSubmitted?.();
    if (onSearchNavigate) onSearchNavigate(url);
    else router.push(url);
  };

  const selectIntent = (intent: SearchIntentValue) => {
    setState((current) => switchHeroCategory(current, { intent }));
    const button = tabListRef.current?.querySelector<HTMLElement>(`[data-search-intent="${intent}"]`);
    button?.scrollIntoView?.({ block: "nearest", inline: "center" });
    return button;
  };

  const handleTabKey = (event: React.KeyboardEvent, index: number) => {
    const last = SEARCH_INTENT_TABS.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectIntent(SEARCH_INTENT_TABS[next]!.intent)?.focus();
  };

  const handleSuggestion = (item: LocationSuggestionItem) => {
    if (item.href) {
      setLocationSheetOpen(false);
      startNavigationProgress(item.href);
      go(item.href);
      return;
    }
    update((current) => applyHeroSuggestion(current, item));
    setLocationSheetOpen(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const cached = readCachedLocationSuggestions({
      query: state.locality,
      city: state.city,
      limit: 10,
      directory: true,
    });
    const final = resolveTypedPlace(state, cached?.items, cityOptions);
    const url = buildHeroSearchUrl(final);
    setState(final);
    if (remember) writeMemory(final);
    saveRecentSearch(url, describeHeroSearch(final));

    setIsSubmitting(true);
    startNavigationProgress(url);
    if (submitTimer.current !== null) window.clearTimeout(submitTimer.current);
    submitTimer.current = window.setTimeout(() => setIsSubmitting(false), 6000);
    go(url);
  };

  const citySelect = (triggerClass: string, labelled: boolean) => (
    <Select value={state.city} onValueChange={(city) => update((current) => applyHeroCity(current, city))}>
      <SelectTrigger aria-label="Select City" className={triggerClass}>
        <span className="block min-w-0 text-left">
          {labelled ? <span className="block text-xs font-medium text-muted-foreground">City</span> : null}
          <span className="block truncate text-sm font-semibold leading-6">
            <SelectValue placeholder="All India" />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_INDIA}>All India</SelectItem>
        {state.city !== ALL_INDIA && !cityOptions.includes(state.city) ? (
          <SelectItem value={state.city}>{state.city}</SelectItem>
        ) : null}
        {cityOptions.map((city) => (
          <SelectItem key={city} value={city}>
            {city}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const locationProps = {
    directory: true,
    showCityBadge: false,
    city: state.city,
    value: state.locality,
    onChange: (locality: string) => update((current) => ({ ...current, locality })),
    onSelectSuggestion: handleSuggestion,
    onRestoreRecentSearch: (url: string) => {
      setLocationSheetOpen(false);
      startNavigationProgress(url);
      go(url);
    },
    onBroadenToAllIndia: () => update((current) => applyHeroCity(current, ALL_INDIA)),
  } as const;

  return (
    <div
      id="discovery-search"
      className={cn(
        "w-full min-w-0 max-w-full rounded-xl border border-border bg-surface text-foreground shadow-elevated",
        className,
      )}
    >
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Property search categories"
        className="no-scrollbar flex max-w-full items-end gap-0.5 overflow-x-auto rounded-t-[11px] bg-slate-blue-900 px-2 pt-2 md:px-3"
      >
        {SEARCH_INTENT_TABS.map((item, index) => {
          const isActive = item.intent === state.intent;
          return (
            <button
              key={item.intent}
              type="button"
              role="tab"
              id={`search-tab-${item.intent}`}
              aria-controls="search-panel"
              aria-selected={isActive}
              aria-label={item.label}
              tabIndex={isActive ? 0 : -1}
              data-search-intent={item.intent}
              onKeyDown={(event) => handleTabKey(event, index)}
              onClick={() => selectIntent(item.intent)}
              className={cn(
                "relative min-h-11 shrink-0 whitespace-nowrap rounded-t-md px-3.5 text-sm font-semibold transition-colors duration-fast ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset sm:px-4",
                isActive
                  ? "bg-surface text-primary before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:rounded-t-md before:bg-primary focus-visible:ring-ring"
                  : "text-slate-blue-100 hover:bg-white/10 hover:text-white focus-visible:ring-white",
              )}
            >
              <span className="sm:hidden">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </div>

      <form
        id="search-panel"
        role="tabpanel"
        aria-labelledby={`search-tab-${state.intent}`}
        action={targetUrl.split("?")[0]}
        method="GET"
        onSubmit={handleSubmit}
      >
        {/* Lets the form work before the page's scripts have loaded. */}
        {[...new URLSearchParams(targetUrl.split("?")[1])].map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-2.5 p-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-3 md:p-4">
          {/* Phones: one location button that opens a full-height picker, clear of the keyboard. */}
          <Sheet open={locationSheetOpen} onOpenChange={setLocationSheetOpen}>
            <SheetTrigger
              type="button"
              data-testid="mobile-search-sheet-trigger"
              aria-label={`Choose location. Current: ${[state.locality || regionLabel, cityLabel].filter(Boolean).join(", ")}`}
              className="col-span-2 flex min-h-14 w-full min-w-0 items-center gap-3 rounded-lg border border-input bg-surface px-3.5 text-left transition-colors duration-fast hover:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
              <MapPin className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-muted-foreground">{cityLabel}</span>
                <span className="block truncate text-base font-semibold leading-6">
                  {state.locality || regionLabel || "City, locality or project"}
                </span>
              </span>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              closeLabel="Close location picker"
              className="flex h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0"
            >
              <SheetHeader className="shrink-0 space-y-1 border-b border-border px-4 py-4 pr-14">
                <SheetTitle className="font-display text-lg font-bold">Search Properties Across India</SheetTitle>
                <SheetDescription>Pick a city, then a locality, project or builder.</SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,var(--safe-bottom))]">
                {citySelect("h-12 bg-surface", false)}
                <LocationAutocomplete
                  {...locationProps}
                  inlineResults
                  autoFocus
                  placeholder="Locality, project or builder"
                  inputClassName="h-12 text-base"
                />
              </div>
              <div className="shrink-0 border-t border-border bg-surface p-3 pb-[max(0.75rem,var(--safe-bottom))]">
                <Button type="button" size="lg" fullWidth onClick={() => setLocationSheetOpen(false)}>
                  Done
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* Tablet and desktop: every primary choice in one bar. */}
          <div className="hidden min-w-0 rounded-lg border border-input bg-surface md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:divide-border lg:flex lg:divide-x">
            <div className="min-w-0 max-lg:border-b max-lg:border-r max-lg:border-border lg:w-36 lg:shrink-0">
              {citySelect(
                "h-16 rounded-l-lg rounded-r-none border-0 bg-transparent px-4 hover:text-primary focus-visible:ring-inset focus-visible:ring-offset-0",
                true,
              )}
            </div>
            <LocationAutocomplete
              {...locationProps}
              placeholder={tab.intent === "projects" ? "Project or builder" : "Locality or project"}
              className="max-lg:border-b max-lg:border-border lg:min-w-[13rem]"
              panelClassName="right-auto w-[max(100%,27rem)]"
              inputClassName="h-16 rounded-none border-0 bg-transparent text-base font-medium shadow-none focus-visible:ring-inset focus-visible:ring-offset-0"
            />
            <PropertyTypeSelector
              key={state.intent}
              options={heroTypeOptions(state)}
              selected={state.types}
              onChange={(types) => update((current) => ({ ...current, types }))}
              className="h-16 px-4 max-lg:border-r max-lg:border-border lg:w-40 lg:shrink-0 xl:w-48"
            />
            <div className="flex h-16 min-w-0 flex-col justify-center px-4 lg:w-56 lg:shrink-0 xl:w-60">
              <span className="block text-xs font-medium text-muted-foreground">
                {isMonthlyBudget(state) ? "Monthly budget" : "Budget"}
              </span>
              <HeroBudgetRange state={state} update={update} plain />
            </div>
          </div>

          <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="outline" className="h-12 min-w-0 px-3 md:hidden">
                <SlidersHorizontal aria-hidden="true" />
                Filters
                {applied.length > 0 ? (
                  <span className="rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
                    {applied.length}
                    <span className="sr-only"> applied</span>
                  </span>
                ) : null}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              closeLabel="Close filters"
              className="flex h-[90dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0"
            >
              <SheetHeader className="shrink-0 space-y-1 border-b border-border px-4 py-4 pr-14">
                <SheetTitle className="font-display text-lg font-bold">Filters for {tab.label}</SheetTitle>
                <SheetDescription>
                  {applied.length === 0 ? "None applied yet." : `${applied.length} applied.`}
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
                <HeroAppliedChips state={state} update={update} className="mb-6" />
                <HeroAllFilters state={state} update={update} />
              </div>
              <div className="flex shrink-0 gap-2.5 border-t border-border bg-surface p-3 pb-[max(0.75rem,var(--safe-bottom))]">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={applied.length === 0}
                  onClick={() => update(clearHeroFilters)}
                >
                  Reset
                </Button>
                <Button type="button" size="lg" className="flex-1" onClick={() => setFilterSheetOpen(false)}>
                  Apply filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className="h-12 min-w-0 px-4 text-base active:translate-y-px motion-reduce:active:translate-y-0 md:h-full md:min-h-16 md:rounded-lg md:px-7"
          >
            {isSubmitting ? (
              <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Search className="size-5" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Searching…" : "Search"}</span>
          </Button>
        </div>

        <div className="hidden border-t border-border px-4 py-3 md:block">
          <div className="flex items-center justify-between gap-4">
            <div
              key={state.intent}
              className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 duration-fast animate-in fade-in-0 motion-reduce:animate-none"
            >
              <HeroLeadFilter state={state} update={update} />
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {applied.length > 0 || state.locality || regionLabel ? (
                <Button type="button" variant="text" size="sm" onClick={() => update(clearHeroFilters)}>
                  <RotateCcw aria-hidden="true" />
                  Reset
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-sm"
                aria-expanded={panelOpen}
                aria-controls={panelId}
                onClick={() => setPanelOpen((open) => !open)}
              >
                <SlidersHorizontal aria-hidden="true" />
                {panelOpen ? "Fewer filters" : "More filters"}
                {panelCount > 0 ? ` (${panelCount})` : ""}
              </Button>
            </div>
          </div>

          {regionLabel || (!panelOpen && panelCount > 0) ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {regionLabel ? (
                <button
                  type="button"
                  aria-label={`Remove area ${regionLabel}`}
                  onClick={() => update((current) => applyHeroCity(current, ALL_INDIA))}
                  className="p25-hit-area inline-flex min-h-8 items-center gap-1.5 rounded-md bg-secondary-subtle pl-2.5 pr-2 text-xs font-medium text-slate-blue-700 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {regionLabel}
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
              {!panelOpen ? <HeroAppliedChips state={state} update={update} place="panel" /> : null}
            </div>
          ) : null}

          <div id={panelId} hidden={!panelOpen}>
            {panelOpen ? (
              <div className="mt-3 border-t border-border pt-4 duration-base ease-architectural animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
                <div className="flex flex-wrap gap-x-10 gap-y-5">
                  <HeroMoreFilters state={state} update={update} />
                </div>
                <div className="mt-5 flex items-center justify-between gap-4">
                  <Link
                    href={heroAdvancedFiltersHref(state)}
                    prefetch={false}
                    onClick={() => onSubmitted?.()}
                    className="text-sm font-medium text-slate-blue-700 underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    All Advanced Filters
                  </Link>
                  <Button type="button" size="sm" className="text-sm" onClick={() => setPanelOpen(false)}>
                    Apply filters
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
