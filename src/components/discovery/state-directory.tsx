"use client";

import * as React from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import type {
  PanIndiaCityDto,
  PublicStateDto,
} from "@/modules/locations/pan-india-queries";
import { cn } from "@/lib/utils/cn";

const ALPHABET_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CITIES_PER_PAGE = 48;

export interface StateDirectoryProps {
  states: readonly PublicStateDto[];
  initialStateId: string | null;
  initialCities: readonly PanIndiaCityDto[];
  initialTotalCities: number;
  totalCitiesCount: number;
  activePropertyCountBySlug?: Record<string, number>;
}

/**
 * Compact, scannable text-led directory item for all 5,055+ supported cities & towns.
 * Explicitly displays district context to disambiguate duplicate city names across India
 * (e.g., Akbarpur in Ambedkar Nagar vs Kanpur Dehat; Aurangabad in Bihar vs Maharashtra vs UP).
 */
export function CityDirectoryItem({
  city,
  activePropertyCount = 0,
}: {
  city: PanIndiaCityDto;
  activePropertyCount?: number;
}) {
  const href = `/cities/${encodeURIComponent(city.slug)}`;
  const districtLabel = city.districtName || city.administrativeDistrict;
  const subParts = [
    districtLabel && districtLabel.toLowerCase() !== city.name.toLowerCase()
      ? `${districtLabel} District`
      : null,
    city.settlementTypeLabel && city.settlementTypeLabel !== "City"
      ? city.settlementTypeLabel
      : null,
  ].filter(Boolean);

  return (
    <Link
      href={href}
      onClick={() => startNavigationProgress(href)}
      className="group flex items-start justify-between gap-2 rounded-xl border border-border/80 bg-surface px-3.5 py-3 transition-colors duration-150 hover:border-primary/40 hover:bg-warm/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
            {city.name}
          </span>
          {city.isPopular ? (
            <span className="shrink-0 rounded bg-warm px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
              Major
            </span>
          ) : null}
        </div>
        {subParts.length > 0 ? (
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {subParts.join(" · ")}
          </p>
        ) : city.stateName ? (
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {city.stateName}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
        {activePropertyCount > 0 ? (
          <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
            {activePropertyCount}
          </span>
        ) : null}
        <ArrowUpRight
          className="h-3.5 w-3.5 text-muted-foreground/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

/**
 * Clean 3–4 column City Directory Grid with skeleton, empty, and retryable error states.
 */
export function CityDirectoryGrid({
  cities,
  loading,
  error,
  onRetry,
  emptyMessage,
  onResetFilters,
  activePropertyCountBySlug,
}: {
  cities: readonly PanIndiaCityDto[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  emptyMessage: string;
  onResetFilters?: () => void;
  activePropertyCountBySlug?: Record<string, number>;
}) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start justify-between gap-4 rounded-xl border border-destructive/25 bg-destructive/5 p-5 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-foreground">
              Could not load cities for this state
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{error}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="shrink-0 gap-1.5 bg-surface"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading cities in selected state"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 12 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border/70 bg-surface px-3.5 py-3"
          >
            <Skeleton className="h-4 w-3/5 motion-reduce:animate-none" />
            <Skeleton className="mt-2 h-3 w-2/5 motion-reduce:animate-none" />
          </div>
        ))}
        <span className="sr-only">Loading cities...</span>
      </div>
    );
  }

  if (cities.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-warm/40 px-5 py-8 text-center">
        <p className="text-sm font-semibold text-foreground">{emptyMessage}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try clearing the letter or search filter, or choose another state or union territory.
        </p>
        {onResetFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="mt-4 bg-surface"
          >
            Reset Directory Filter
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {cities.map((city) => (
        <CityDirectoryItem
          key={city.id}
          city={city}
          activePropertyCount={activePropertyCountBySlug?.[city.slug.toLowerCase()] ?? 0}
        />
      ))}
    </div>
  );
}

/**
 * Accessible A–Z Quick Navigation Strip for large State directories.
 */
export function AlphabeticalLocationNavigation({
  selectedLetter,
  onSelectLetter,
  stateName,
}: {
  selectedLetter: string;
  onSelectLetter: (letter: string) => void;
  stateName: string;
}) {
  return (
    <div
      role="group"
      aria-label={`Alphabetical city filter for ${stateName}`}
      className="flex flex-wrap items-center gap-1"
    >
      <button
        type="button"
        aria-pressed={selectedLetter === "ALL"}
        onClick={() => onSelectLetter("ALL")}
        className={cn(
          "h-8 rounded-md border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selectedLetter === "ALL"
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/60"
        )}
      >
        All
      </button>
      {ALPHABET_LETTERS.map((letter) => {
        const isActive = selectedLetter === letter;
        return (
          <button
            key={letter}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectLetter(letter)}
            className={cn(
              "h-8 min-w-[30px] rounded-md border px-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:bg-warm/60 hover:text-foreground"
            )}
          >
            {letter}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Desktop Compact Sticky State & Union Territory Sidebar (260px)
 */
export function StateNavigation({
  states,
  selectedStateId,
  onSelectState,
}: {
  states: readonly PublicStateDto[];
  selectedStateId: string;
  onSelectState: (stateId: string) => void;
}) {
  const [stateFilter, setStateFilter] = React.useState("");
  const q = stateFilter.trim().toLowerCase();

  const filtered = React.useMemo(() => {
    if (!q) return states;
    return states.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [states, q]);

  const statesOnly = React.useMemo(
    () => filtered.filter((s) => s.type === "STATE"),
    [filtered]
  );
  const utsOnly = React.useMemo(
    () => filtered.filter((s) => s.type === "UNION_TERRITORY"),
    [filtered]
  );

  const renderGroup = (title: string, items: readonly PublicStateDto[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
          {title} ({items.length})
        </p>
        {items.map((st) => {
          const isSelected = st.id === selectedStateId;
          return (
            <button
              key={st.id}
              type="button"
              aria-current={isSelected ? "true" : undefined}
              onClick={() => onSelectState(st.id)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg border-l-2 px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-l-primary bg-primary-subtle font-semibold text-primary"
                  : "border-l-transparent text-foreground hover:bg-warm/70"
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {isSelected ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : null}
                <span className="truncate">{st.name}</span>
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] tabular-nums",
                  isSelected
                    ? "bg-surface/90 font-semibold text-primary"
                    : "bg-section text-muted-foreground"
                )}
              >
                {st.cityCount.toLocaleString("en-IN")}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <aside
      aria-label="Browse by State or Union Territory"
      className="hidden lg:block lg:w-[272px] lg:shrink-0"
    >
      <div className="sticky top-[calc(var(--public-header-offset,68px)+16px)] flex max-h-[calc(100vh-120px)] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
        <div className="shrink-0 border-b border-border bg-warm p-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter states and union territories"
              placeholder="Filter states or UTs..."
              className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {stateFilter ? (
              <button
                type="button"
                aria-label="Clear state filter"
                onClick={() => setStateFilter("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {filtered.length > 0 ? (
            <>
              {renderGroup("States", statesOnly)}
              {renderGroup("Union Territories", utsOnly)}
            </>
          ) : (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No state matches &ldquo;{stateFilter}&rdquo;.
            </p>
          )}
        </nav>
      </div>
    </aside>
  );
}

/**
 * Mobile Searchable State Selector Bottom Sheet (replaces desktop sidebar cleanly on < lg).
 */
export function MobileStateSelector({
  states,
  selectedState,
  onSelectState,
}: {
  states: readonly PublicStateDto[];
  selectedState: PublicStateDto | null;
  onSelectState: (stateId: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();
  const filtered = React.useMemo(() => {
    if (!q) return states;
    return states.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [states, q]);

  const statesOnly = filtered.filter((s) => s.type === "STATE");
  const utsOnly = filtered.filter((s) => s.type === "UNION_TERRITORY");

  return (
    <div className="lg:hidden">
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Trigger asChild>
          <button
            type="button"
            data-testid="mobile-state-selector-trigger"
            aria-label="Select State or Union Territory"
            className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-left shadow-subtle transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  State / Union Territory
                </span>
                <span className="block truncate text-sm font-semibold text-foreground">
                  {selectedState
                    ? `${selectedState.name} (${selectedState.cityCount.toLocaleString("en-IN")})`
                    : "Choose a State or UT"}
                </span>
              </span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </DialogPrimitive.Trigger>

        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-lightbox,60)] bg-inverse/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            aria-label="Select State or Union Territory"
            className="fixed inset-x-0 bottom-0 z-[var(--z-lightbox,60)] flex max-h-[86dvh] flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface shadow-modal pb-[env(safe-area-inset-bottom,0px)] focus:outline-none"
          >
            <div className="flex justify-center pt-2.5 pb-1">
              <span className="h-1 w-10 rounded-full bg-border-strong/80" aria-hidden="true" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-border bg-warm/70 px-4 py-3">
              <div>
                <DialogPrimitive.Title className="font-display text-base font-bold text-foreground">
                  Select State or Union Territory
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-muted-foreground">
                  Browse cities and towns across {states.length} Indian regions.
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close state selector"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-warm"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </DialogPrimitive.Close>
            </div>

            <div className="border-b border-border bg-surface px-4 py-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search state or union territory..."
                  aria-label="Search states in mobile selector"
                  className="h-11 w-full rounded-xl border border-border bg-warm/40 pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear mobile state search"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 space-y-3">
              {[
                { label: "States", list: statesOnly },
                { label: "Union Territories", list: utsOnly },
              ].map(
                ({ label, list }) =>
                  list.length > 0 && (
                    <div key={label} className="space-y-1">
                      <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                        {label} ({list.length})
                      </p>
                      {list.map((st) => {
                        const isSelected = st.id === selectedState?.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              onSelectState(st.id);
                              setOpen(false);
                            }}
                            className={cn(
                              "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                              isSelected
                                ? "bg-primary-subtle font-semibold text-primary"
                                : "text-foreground hover:bg-warm/60"
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {isSelected ? (
                                <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                              ) : null}
                              <span className="truncate">{st.name}</span>
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                              {st.cityCount.toLocaleString("en-IN")} cities
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )
              )}
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No state or union territory matches &ldquo;{query}&rdquo;.
                </p>
              ) : null}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}

/**
 * Complete Scalable State-Wise Location Directory (`28 States + 8 UTs · 5,055 Cities & Towns`)
 * Reuses existing `/api/locations/cities` endpoint with zero extra APIs or DOM bloat.
 */
export function StateDirectory({
  states,
  initialStateId,
  initialCities,
  initialTotalCities,
  totalCitiesCount,
  activePropertyCountBySlug,
}: StateDirectoryProps) {
  const defaultStateId = initialStateId ?? states[0]?.id ?? "";
  const [selectedStateId, setSelectedStateId] = React.useState(defaultStateId);
  const [cities, setCities] = React.useState<readonly PanIndiaCityDto[]>(initialCities);
  const [totalInState, setTotalInState] = React.useState(initialTotalCities);
  const [page, setPage] = React.useState(1);
  const [selectedLetter, setSelectedLetter] = React.useState<string>("ALL");
  const [filterText, setFilterText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [retryToken, setRetryToken] = React.useState(0);

  const isFirstHydrationRef = React.useRef(true);
  const requestSeqRef = React.useRef(0);

  const selectedState = React.useMemo(
    () => states.find((s) => s.id === selectedStateId) ?? states[0] ?? null,
    [states, selectedStateId]
  );

  React.useEffect(() => {
    if (!selectedStateId) return;

    // Preserve instant SSR hydration without a redundant first fetch
    if (
      isFirstHydrationRef.current &&
      selectedStateId === defaultStateId &&
      page === 1 &&
      selectedLetter === "ALL" &&
      !filterText.trim() &&
      retryToken === 0 &&
      initialCities.length > 0
    ) {
      isFirstHydrationRef.current = false;
      return;
    }
    isFirstHydrationRef.current = false;

    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    const trimmed = filterText.trim();
    const queryParam = trimmed || (selectedLetter !== "ALL" ? selectedLetter : "");

    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        try {
          const params = new URLSearchParams({
            stateId: selectedStateId,
            includeRegions: "false",
            page: String(queryParam ? 1 : page),
            limit: String(queryParam ? 50 : CITIES_PER_PAGE),
          });
          if (queryParam) {
            params.set("q", queryParam);
          }

          const res = await fetch(`/api/locations/cities?${params.toString()}`, {
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });
          if (!res.ok) {
            throw new Error(`Directory request returned status ${res.status}`);
          }
          const payload = (await res.json()) as {
            items?: PanIndiaCityDto[];
            totalCount?: number;
          };
          if (seq !== requestSeqRef.current) return;

          const rawItems = Array.isArray(payload.items) ? payload.items : [];
          // When browsing strictly by starting letter, ensure clean prefix grouping
          const finalItems =
            !trimmed && selectedLetter !== "ALL"
              ? rawItems.filter((item) =>
                  item.name.trim().toUpperCase().startsWith(selectedLetter)
                )
              : rawItems;

          setCities(finalItems);
          setTotalInState(
            !trimmed && selectedLetter !== "ALL"
              ? finalItems.length
              : typeof payload.totalCount === "number"
                ? payload.totalCount
                : finalItems.length
          );
        } catch (err) {
          if (controller.signal.aborted || seq !== requestSeqRef.current) return;
          setError(
            err instanceof Error
              ? "Please check your connection and retry loading this state's directory."
              : "Temporary network error."
          );
        } finally {
          if (seq === requestSeqRef.current) {
            setLoading(false);
          }
        }
      },
      trimmed ? 180 : 0
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    selectedStateId,
    defaultStateId,
    page,
    selectedLetter,
    filterText,
    retryToken,
    initialCities.length,
  ]);

  if (states.length === 0) return null;

  const handleStateChange = (nextId: string) => {
    setSelectedStateId(nextId);
    setPage(1);
    setSelectedLetter("ALL");
    setFilterText("");
    setError(null);
  };

  const isFilteredView = Boolean(filterText.trim()) || selectedLetter !== "ALL";
  const totalPages = Math.max(1, Math.ceil(totalInState / CITIES_PER_PAGE));

  return (
    <section
      id="state-directory"
      aria-labelledby="state-directory-heading"
      className="space-y-5"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            State-Wise Location Directory
          </p>
          <h2
            id="state-directory-heading"
            className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[26px]"
          >
            Browse Cities by State &amp; Union Territory
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore {totalCitiesCount.toLocaleString("en-IN")} supported Indian cities and towns
            across {states.length} States and Union Territories.
          </p>
        </div>
      </div>

      {/* Mobile Searchable State Selector */}
      <MobileStateSelector
        states={states}
        selectedState={selectedState}
        onSelectState={handleStateChange}
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Desktop Sticky State Sidebar */}
        <StateNavigation
          states={states}
          selectedStateId={selectedState?.id ?? ""}
          onSelectState={handleStateChange}
        />

        {/* Selected State City Directory Panel */}
        <div className="min-w-0 flex-1 space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-6">
          {selectedState ? (
            <div className="flex flex-col justify-between gap-3 border-b border-border/80 pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-foreground sm:text-xl">
                    {selectedState.name}
                  </h3>
                  <span className="rounded-md bg-warm px-2 py-0.5 text-[11px] font-semibold text-slate-blue-700">
                    {selectedState.type === "UNION_TERRITORY" ? "Union Territory" : "State"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {selectedState.cityCount.toLocaleString("en-IN")}{" "}
                  {selectedState.cityCount === 1 ? "city & town" : "cities & towns"}
                  {selectedState.districtCount > 0
                    ? ` · ${selectedState.districtCount} ${selectedState.districtCount === 1 ? "district" : "districts"}`
                    : ""}
                </p>
              </div>

              {/* Search within Selected State */}
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => {
                    setFilterText(e.target.value);
                    setSelectedLetter("ALL");
                    setPage(1);
                  }}
                  aria-label={`Search cities in ${selectedState.name}`}
                  placeholder={`Search in ${selectedState.name}...`}
                  className="h-10 w-full rounded-xl border border-border bg-warm/40 pl-9 pr-8 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
                />
                {filterText ? (
                  <button
                    type="button"
                    aria-label={`Clear ${selectedState.name} filter`}
                    onClick={() => setFilterText("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Alphabetical Quick Navigation for States with larger directories */}
          {selectedState && selectedState.cityCount > 15 ? (
            <AlphabeticalLocationNavigation
              selectedLetter={selectedLetter}
              onSelectLetter={(letter) => {
                setSelectedLetter(letter);
                setFilterText("");
                setPage(1);
              }}
              stateName={selectedState.name}
            />
          ) : null}

          <CityDirectoryGrid
            cities={cities}
            loading={loading}
            error={error}
            onRetry={() => setRetryToken((prev) => prev + 1)}
            activePropertyCountBySlug={activePropertyCountBySlug}
            emptyMessage={
              filterText.trim()
                ? `No cities in ${selectedState?.name ?? "this state"} match "${filterText.trim()}".`
                : selectedLetter !== "ALL"
                  ? `No cities in ${selectedState?.name ?? "this state"} start with "${selectedLetter}".`
                  : `No cities found in ${selectedState?.name ?? "this state"}.`
            }
            onResetFilters={
              isFilteredView
                ? () => {
                    setFilterText("");
                    setSelectedLetter("ALL");
                    setPage(1);
                  }
                : undefined
            }
          />

          {/* Clean Pagination for large states when unfiltered */}
          {!isFilteredView && !loading && !error && totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4 text-xs text-muted-foreground">
              <p className="tabular-nums">
                Showing{" "}
                <strong className="font-semibold text-foreground">
                  {(page - 1) * CITIES_PER_PAGE + 1}–
                  {Math.min(page * CITIES_PER_PAGE, totalInState)}
                </strong>{" "}
                of{" "}
                <strong className="font-semibold text-foreground">
                  {totalInState.toLocaleString("en-IN")}
                </strong>{" "}
                locations in {selectedState?.name}
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 gap-1 px-2.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <span className="px-2 font-semibold text-foreground tabular-nums">
                  {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 gap-1 px-2.5 text-xs"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
