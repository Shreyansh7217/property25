"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DiscoveryEmptyState } from "@/components/discovery/discovery-primitives";
import {
  ProjectGridCard,
  ProjectListCard,
  type DiscoveryDeveloperItem,
} from "@/components/discovery/project-and-developer-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BUY_BUDGET_BRACKETS, POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ProjectSummary } from "@/types";
import type { PossessionStatusValue, SortOptionValue } from "@/validations/search";

export interface ProjectsDirectoryFiltersState {
  city: string;
  q: string;
  developer: string;
  status: string;
  minPrice: string;
  maxPrice: string;
  bhk: number[];
  reraOnly: boolean;
  sortBy: SortOptionValue;
}

const BHK_OPTIONS = [1, 2, 3, 4, 5] as const;

const SORT_OPTIONS: Array<{ value: SortOptionValue; label: string }> = [
  { value: "RELEVANCE", label: "Recommended" },
  { value: "NEWEST", label: "Newest Published" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
];

function buildProjectsUrl(
  filters: ProjectsDirectoryFiltersState,
  page = 1
): string {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.developer) params.set("developer", filters.developer);
  if (filters.status) params.set("status", filters.status);
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.bhk.length > 0) params.set("bhk", filters.bhk.join(","));
  if (filters.reraOnly) params.set("rera", "1");
  if (filters.sortBy && filters.sortBy !== "RELEVANCE") {
    params.set("sort", filters.sortBy);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

/**
 * Full-Featured Projects Directory Filter Bar + Mobile Filter Drawer + Results Workspace (UI-12)
 */
export function ProjectsDirectoryWorkspace({
  projects,
  totalCount,
  page,
  totalPages,
  linkedListingCounts,
  availableCities,
  developers,
  initialFilters,
}: {
  projects: readonly ProjectSummary[];
  totalCount: number;
  page: number;
  totalPages: number;
  linkedListingCounts: Record<string, number>;
  availableCities: readonly string[];
  developers: readonly DiscoveryDeveloperItem[];
  initialFilters: ProjectsDirectoryFiltersState;
}) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const [city, setCity] = React.useState(initialFilters.city);
  const [q, setQ] = React.useState(initialFilters.q);
  const [developer, setDeveloper] = React.useState(initialFilters.developer);
  const [status, setStatus] = React.useState(initialFilters.status);
  const [minPrice, setMinPrice] = React.useState(initialFilters.minPrice);
  const [maxPrice, setMaxPrice] = React.useState(initialFilters.maxPrice);
  const [bhk, setBhk] = React.useState<number[]>(initialFilters.bhk);
  const [reraOnly, setReraOnly] = React.useState(initialFilters.reraOnly);
  const [sortBy, setSortBy] = React.useState<SortOptionValue>(
    initialFilters.sortBy
  );

  React.useEffect(() => {
    setCity(initialFilters.city);
    setQ(initialFilters.q);
    setDeveloper(initialFilters.developer);
    setStatus(initialFilters.status);
    setMinPrice(initialFilters.minPrice);
    setMaxPrice(initialFilters.maxPrice);
    setBhk(initialFilters.bhk);
    setReraOnly(initialFilters.reraOnly);
    setSortBy(initialFilters.sortBy);
  }, [initialFilters]);

  React.useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const currentFilters: ProjectsDirectoryFiltersState = {
    city,
    q,
    developer,
    status,
    minPrice,
    maxPrice,
    bhk,
    reraOnly,
    sortBy,
  };

  const applyFilters = (
    override?: Partial<ProjectsDirectoryFiltersState>,
    nextPage = 1
  ) => {
    const merged: ProjectsDirectoryFiltersState = {
      ...currentFilters,
      ...override,
    };
    setDrawerOpen(false);
    router.push(buildProjectsUrl(merged, nextPage));
  };

  const resetAll = () => {
    setCity("");
    setQ("");
    setDeveloper("");
    setStatus("");
    setMinPrice("");
    setMaxPrice("");
    setBhk([]);
    setReraOnly(false);
    setSortBy("RELEVANCE");
    setDrawerOpen(false);
    router.push("/projects");
  };

  const toggleBhk = (value: number) => {
    setBhk((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  // Active chips from URL-synced initialFilters
  const activeChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (initialFilters.city) {
    activeChips.push({
      id: "city",
      label: `City: ${initialFilters.city}`,
      onRemove: () => applyFilters({ city: "" }),
    });
  }
  if (initialFilters.q) {
    activeChips.push({
      id: "q",
      label: `Search: "${initialFilters.q}"`,
      onRemove: () => applyFilters({ q: "" }),
    });
  }
  if (initialFilters.developer) {
    const devLabel =
      developers.find((d) => d.slug === initialFilters.developer)?.name ??
      initialFilters.developer;
    activeChips.push({
      id: "developer",
      label: `Developer: ${devLabel}`,
      onRemove: () => applyFilters({ developer: "" }),
    });
  }
  if (initialFilters.status) {
    const statusLabel =
      POSSESSION_OPTIONS.find(
        (o) => o.value === (initialFilters.status as PossessionStatusValue)
      )?.label ?? initialFilters.status;
    activeChips.push({
      id: "status",
      label: `Status: ${statusLabel}`,
      onRemove: () => applyFilters({ status: "" }),
    });
  }
  if (initialFilters.minPrice) {
    activeChips.push({
      id: "minPrice",
      label: `Min ${formatIndianPrice(Number(initialFilters.minPrice)).compactFormatted}`,
      onRemove: () => applyFilters({ minPrice: "" }),
    });
  }
  if (initialFilters.maxPrice) {
    activeChips.push({
      id: "maxPrice",
      label: `Up to ${formatIndianPrice(Number(initialFilters.maxPrice)).compactFormatted}`,
      onRemove: () => applyFilters({ maxPrice: "" }),
    });
  }
  for (const b of initialFilters.bhk) {
    activeChips.push({
      id: `bhk-${b}`,
      label: `${b}${b === 5 ? "+" : ""} BHK`,
      onRemove: () =>
        applyFilters({ bhk: initialFilters.bhk.filter((item) => item !== b) }),
    });
  }
  if (initialFilters.reraOnly) {
    activeChips.push({
      id: "rera",
      label: "RERA Recorded Only",
      onRemove: () => applyFilters({ reraOnly: false }),
    });
  }

  return (
    <div className="space-y-6">
      {/* Primary Search & Filter Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters();
        }}
        aria-label="Filter new projects"
        className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-2">
            <label
              htmlFor="projects-city"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              City
            </label>
            <select
              id="projects-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              <option value="">All Cities</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="projects-query"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Project, Locality or Developer
            </label>
            <input
              id="projects-query"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g., Whitefield, Horizon Greens, Singhania..."
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary placeholder:text-muted-foreground focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="hidden lg:col-span-2 lg:block">
            <label
              htmlFor="projects-status"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Possession
            </label>
            <select
              id="projects-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              <option value="">Any Stage</option>
              {POSSESSION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:col-span-2 lg:block">
            <label
              htmlFor="projects-max-budget"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            >
              Max Budget
            </label>
            <select
              id="projects-max-budget"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
            >
              <option value="">Any Budget</option>
              {BUY_BUDGET_BRACKETS.map((opt) => (
                <option key={opt.value} value={String(opt.value)}>
                  Up to {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDrawerOpen(true)}
              className="h-11 gap-1.5 rounded-xl lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Filters</span>
              {activeChips.length > 0 ? (
                <Badge variant="accent" className="ml-0.5 px-1.5 py-0 text-[10px]">
                  {activeChips.length}
                </Badge>
              ) : null}
            </Button>

            <Button
              type="submit"
              variant="accent"
              className="h-11 flex-1 gap-1.5 rounded-xl font-semibold"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </Button>

            {activeChips.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                aria-label="Reset project filters"
                onClick={resetAll}
                className="h-11 w-11 shrink-0 rounded-xl p-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>

        {/* Desktop Secondary Refine Strip */}
        <div className="mt-3.5 hidden flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3.5 lg:flex">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Configuration:
            </span>
            {BHK_OPTIONS.map((num) => {
              const active = bhk.includes(num);
              return (
                <button
                  key={num}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleBhk(num)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section/60 text-primary hover:border-slate-300"
                  }`}
                >
                  {num}
                  {num === 5 ? "+" : ""} BHK
                </button>
              );
            })}

            {developers.length > 0 ? (
              <select
                aria-label="Filter by developer"
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                className="ml-2 h-8 rounded-lg border border-border bg-section/60 px-2.5 text-xs font-medium text-primary focus:border-accent focus:outline-none"
              >
                <option value="">All Verified Developers</option>
                {developers.map((dev) => (
                  <option key={dev.id} value={dev.slug}>
                    {dev.name}
                  </option>
                ))}
              </select>
            ) : null}

            <label className="ml-2 flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-section/60 px-2.5 py-1 text-xs font-medium text-primary">
              <input
                type="checkbox"
                checked={reraOnly}
                onChange={(e) => setReraOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border accent-accent"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>RERA Recorded Only</span>
            </label>
          </div>
        </div>
      </form>

      {/* Active Filter Chips */}
      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-subtle transition hover:border-accent/40 hover:text-accent"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-semibold text-accent hover:underline"
          >
            Clear All
          </button>
        </div>
      ) : null}

      {/* Results Header + Sort + View Mode Switcher */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2
            id="projects-list-heading"
            className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            {activeChips.length > 0
              ? `Matching Developments (${totalCount})`
              : `All Published Projects (${totalCount})`}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Only approved developments from verified developers are displayed publicly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="projects-sort"
              className="text-xs font-semibold text-muted-foreground"
            >
              Sort:
            </label>
            <select
              id="projects-sort"
              value={sortBy}
              onChange={(e) => {
                const next = e.target.value as SortOptionValue;
                setSortBy(next);
                applyFilters({ sortBy: next }, 1);
              }}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary focus:border-accent focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="hidden items-center rounded-lg border border-border bg-surface p-0.5 sm:inline-flex"
            role="group"
            aria-label="Project list layout"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              aria-label="List view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
                viewMode === "list"
                  ? "bg-primary text-white"
                  : "text-slate-600 hover:text-primary"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              aria-label="Grid view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
                viewMode === "grid"
                  ? "bg-primary text-white"
                  : "text-slate-600 hover:text-primary"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Results List / Grid / Empty State */}
      {projects.length > 0 ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectGridCard
                key={project.id}
                project={project}
                linkedListingCount={linkedListingCounts[project.id] ?? 0}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {projects.map((project) => (
              <ProjectListCard
                key={project.id}
                project={project}
                linkedListingCount={linkedListingCounts[project.id] ?? 0}
              />
            ))}
          </div>
        )
      ) : (
        <DiscoveryEmptyState
          badge="New Projects"
          title="No published projects match your filters"
          description="Try widening your budget, clearing selected configurations, or exploring active resale and rental listings across Indian cities."
          primaryHref="/projects"
          primaryLabel="Reset Project Filters"
          secondaryHref="/properties"
          secondaryLabel="Explore All Properties"
        />
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <nav
          aria-label="Projects directory pagination"
          className="flex items-center justify-between border-t border-border pt-4"
        >
          <p className="text-xs font-medium text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => applyFilters(undefined, page - 1)}
              className="gap-1 bg-surface text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => applyFilters(undefined, page + 1)}
              className="gap-1 bg-surface text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      ) : null}

      {/* Mobile Full Filter Drawer */}
      {drawerOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter projects"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 backdrop-blur-sm lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-border bg-surface shadow-modal">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4">
              <p className="font-display text-base font-bold text-primary">
                Refine New Projects
              </p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close project filters"
                className="rounded-lg border border-border p-1.5 text-primary hover:bg-section"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary">
                  Possession Stage
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-section/60 px-3 text-sm font-medium text-primary"
                >
                  <option value="">Any Stage</option>
                  {POSSESSION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-primary">
                    Min Budget
                  </label>
                  <select
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-section/60 px-3 text-xs font-medium text-primary"
                  >
                    <option value="">No Min</option>
                    {BUY_BUDGET_BRACKETS.map((opt) => (
                      <option key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-primary">
                    Max Budget
                  </label>
                  <select
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-section/60 px-3 text-xs font-medium text-primary"
                  >
                    <option value="">No Max</option>
                    {BUY_BUDGET_BRACKETS.map((opt) => (
                      <option key={opt.value} value={String(opt.value)}>
                        Up to {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-primary">
                  BHK Configuration
                </span>
                <div className="flex flex-wrap gap-2">
                  {BHK_OPTIONS.map((num) => {
                    const active = bhk.includes(num);
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleBhk(num)}
                        className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition ${
                          active
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-section text-primary"
                        }`}
                      >
                        {num}
                        {num === 5 ? "+" : ""} BHK
                      </button>
                    );
                  })}
                </div>
              </div>

              {developers.length > 0 ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-primary">
                    Verified Developer
                  </label>
                  <select
                    value={developer}
                    onChange={(e) => setDeveloper(e.target.value)}
                    className="h-11 w-full rounded-xl border border-border bg-section/60 px-3 text-sm font-medium text-primary"
                  >
                    <option value="">All Developers</option>
                    {developers.map((dev) => (
                      <option key={dev.id} value={dev.slug}>
                        {dev.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-section/60 p-3.5 text-xs font-semibold text-primary">
                <input
                  type="checkbox"
                  checked={reraOnly}
                  onChange={(e) => setReraOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Show only projects with RERA registration recorded</span>
              </label>

              <div className="flex items-center gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAll}
                  className="h-11 flex-1 rounded-xl"
                >
                  Reset
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  onClick={() => applyFilters()}
                  className="h-11 flex-1 rounded-xl font-semibold"
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
