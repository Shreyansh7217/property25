"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ProjectGridCard,
  ProjectListCard,
  type DiscoveryDeveloperItem,
} from "@/components/discovery/project-and-developer-ui";
import { DiscoveryEmptyState } from "@/components/discovery/discovery-primitives";
import { BUY_BUDGET_BRACKETS, POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import type { ProjectSummary } from "@/types";

export interface ProjectsWorkspaceFilters {
  city: string;
  q: string;
  developer: string;
  status: string;
  minPrice: string;
  maxPrice: string;
  bhk: number[];
  reraOnly: boolean;
  sortBy: string;
}

interface ProjectsDirectoryWorkspaceProps {
  projects: readonly ProjectSummary[];
  totalCount: number;
  page: number;
  totalPages: number;
  linkedListingCounts: Record<string, number>;
  availableCities: readonly string[];
  developers: readonly DiscoveryDeveloperItem[];
  initialFilters: ProjectsWorkspaceFilters;
}

const BHK_CHOICES = [1, 2, 3, 4, 5] as const;

const SORT_OPTIONS = [
  { value: "RELEVANCE", label: "Recommended" },
  { value: "NEWEST", label: "Newest Launches" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
] as const;

function buildProjectsHref(filters: ProjectsWorkspaceFilters, nextPage?: number): string {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.developer) params.set("developer", filters.developer);
  if (filters.status) params.set("status", filters.status);
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.bhk.length > 0) params.set("bhk", filters.bhk.join(","));
  if (filters.reraOnly) params.set("reraOnly", "true");
  if (filters.sortBy && filters.sortBy !== "RELEVANCE") {
    params.set("sortBy", filters.sortBy);
  }
  if (nextPage && nextPage > 1) params.set("page", String(nextPage));
  const qs = params.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

function getPossessionLabel(status: string): string {
  return POSSESSION_OPTIONS.find((opt) => opt.value === status)?.label ?? status;
}

function getBudgetLabel(raw: string): string {
  const num = Number(raw);
  const found = BUY_BUDGET_BRACKETS.find((b) => b.value === num);
  return found ? found.label : `₹${num.toLocaleString("en-IN")}`;
}

const EMPTY_FILTERS: ProjectsWorkspaceFilters = {
  city: "",
  q: "",
  developer: "",
  status: "",
  minPrice: "",
  maxPrice: "",
  bhk: [],
  reraOnly: false,
  sortBy: "RELEVANCE",
};

const SELECT_CLASS =
  "h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

const INPUT_CLASS =
  "h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15";

/**
 * Full Interactive New Projects Workspace (Property25 Phase 21)
 * - URL-synced filters: city, keyword, developer, possession stage, min/max budget, BHK, RERA-only, sort.
 * - Desktop architectural filter bar + accessible Radix mobile bottom-sheet drawer + List/Grid toggle.
 * - Truthful empty states distinguishing active-filter misses from unpopulated catalog onboarding.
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
}: ProjectsDirectoryWorkspaceProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const [draft, setDraft] = React.useState<ProjectsWorkspaceFilters>(initialFilters);

  React.useEffect(() => {
    setDraft(initialFilters);
  }, [initialFilters]);

  const navigateWith = React.useCallback(
    (next: ProjectsWorkspaceFilters, nextPage?: number) => {
      startNavigationProgress();
      router.push(buildProjectsHref(next, nextPage));
    },
    [router]
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setDrawerOpen(false);
    navigateWith(draft, 1);
  };

  const toggleBhk = (value: number, applyImmediately = false) => {
    const nextBhk = draft.bhk.includes(value)
      ? draft.bhk.filter((b) => b !== value)
      : [...draft.bhk, value].sort((a, b) => a - b);
    const updated = { ...draft, bhk: nextBhk };
    setDraft(updated);
    if (applyImmediately) {
      navigateWith(updated, 1);
    }
  };

  const handleSortChange = (nextSort: string) => {
    const updated = { ...draft, sortBy: nextSort };
    setDraft(updated);
    navigateWith(updated, 1);
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTERS);
    setDrawerOpen(false);
    startNavigationProgress();
    router.push("/projects");
  };

  const activeChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (initialFilters.city) {
    activeChips.push({
      id: "city",
      label: `City: ${initialFilters.city}`,
      onRemove: () => navigateWith({ ...initialFilters, city: "" }, 1),
    });
  }
  if (initialFilters.q) {
    activeChips.push({
      id: "q",
      label: `Search: "${initialFilters.q}"`,
      onRemove: () => navigateWith({ ...initialFilters, q: "" }, 1),
    });
  }
  if (initialFilters.developer) {
    const devName =
      developers.find((d) => d.slug === initialFilters.developer)?.name ??
      initialFilters.developer;
    activeChips.push({
      id: "developer",
      label: `Developer: ${devName}`,
      onRemove: () => navigateWith({ ...initialFilters, developer: "" }, 1),
    });
  }
  if (initialFilters.status) {
    activeChips.push({
      id: "status",
      label: `Stage: ${getPossessionLabel(initialFilters.status)}`,
      onRemove: () => navigateWith({ ...initialFilters, status: "" }, 1),
    });
  }
  if (initialFilters.minPrice) {
    activeChips.push({
      id: "minPrice",
      label: `Min: ${getBudgetLabel(initialFilters.minPrice)}`,
      onRemove: () => navigateWith({ ...initialFilters, minPrice: "" }, 1),
    });
  }
  if (initialFilters.maxPrice) {
    activeChips.push({
      id: "maxPrice",
      label: `Max: ${getBudgetLabel(initialFilters.maxPrice)}`,
      onRemove: () => navigateWith({ ...initialFilters, maxPrice: "" }, 1),
    });
  }
  for (const b of initialFilters.bhk) {
    activeChips.push({
      id: `bhk-${b}`,
      label: b === 5 ? "5+ BHK" : `${b} BHK`,
      onRemove: () =>
        navigateWith(
          { ...initialFilters, bhk: initialFilters.bhk.filter((x) => x !== b) },
          1
        ),
    });
  }
  if (initialFilters.reraOnly) {
    activeChips.push({
      id: "rera",
      label: "RERA Recorded Only",
      onRemove: () => navigateWith({ ...initialFilters, reraOnly: false }, 1),
    });
  }

  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="space-y-6">
      {/* Architectural Desktop & Mobile Filter Console */}
      <form
        onSubmit={handleSubmit}
        aria-label="Filter new projects"
        className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          {/* City */}
          <div className="lg:col-span-2">
            <label
              htmlFor="projects-city"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
            >
              City
            </label>
            <div className="relative">
              <select
                id="projects-city"
                value={draft.city}
                onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))}
                className={SELECT_CLASS}
              >
                <option value="">All Cities</option>
                {availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Keyword */}
          <div className="lg:col-span-4">
            <label
              htmlFor="projects-query"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
            >
              Project, Locality or Developer
            </label>
            <input
              id="projects-query"
              type="text"
              value={draft.q}
              onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
              placeholder="e.g., Whitefield, Sector 65, Horizon Greens..."
              className={INPUT_CLASS}
            />
          </div>

          {/* Possession Stage */}
          <div className="hidden lg:col-span-2 lg:block">
            <label
              htmlFor="projects-status"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
            >
              Possession
            </label>
            <div className="relative">
              <select
                id="projects-status"
                value={draft.status}
                onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
                className={SELECT_CLASS}
              >
                <option value="">Any Stage</option>
                {POSSESSION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Max Budget */}
          <div className="hidden lg:col-span-2 lg:block">
            <label
              htmlFor="projects-max-budget"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
            >
              Max Budget
            </label>
            <div className="relative">
              <select
                id="projects-max-budget"
                value={draft.maxPrice}
                onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
                className={SELECT_CLASS}
              >
                <option value="">Any Budget</option>
                {BUY_BUDGET_BRACKETS.map((opt) => (
                  <option key={opt.value} value={String(opt.value)}>
                    Up to {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Search & Mobile Filter Trigger */}
          <div className="flex items-end gap-2 lg:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDrawerOpen(true)}
              className="h-11 gap-1.5 rounded-[10px] border-border bg-surface px-3.5 text-xs font-semibold text-foreground lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}</span>
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="h-11 flex-1 gap-1.5 rounded-[10px] font-semibold"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </Button>
          </div>
        </div>

        {/* Desktop Secondary Refine Row: BHK Chips, Developer Select & RERA Filter */}
        <div className="mt-4 hidden flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5 lg:flex">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Configuration:
            </span>
            {BHK_CHOICES.map((b) => {
              const selected = draft.bhk.includes(b);
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => toggleBhk(b, true)}
                  aria-pressed={selected}
                  className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selected
                      ? "border-primary bg-primary text-white shadow-sm"
                      : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
                  }`}
                >
                  {b === 5 ? "5+ BHK" : `${b} BHK`}
                </button>
              );
            })}

            {developers.length > 0 ? (
              <div className="relative ml-2">
                <select
                  aria-label="Filter by verified developer"
                  value={draft.developer}
                  onChange={(e) => {
                    const updated = { ...draft, developer: e.target.value };
                    setDraft(updated);
                    navigateWith(updated, 1);
                  }}
                  className="h-8 appearance-none rounded-[8px] border border-border bg-surface pl-3 pr-8 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                >
                  <option value="">All Verified Developers</option>
                  {developers.map((dev) => (
                    <option key={dev.id} value={dev.slug}>
                      {dev.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            ) : null}

            <label className="ml-1 inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-border bg-warm/45 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-border-strong">
              <input
                type="checkbox"
                checked={draft.reraOnly}
                onChange={(e) => {
                  const updated = { ...draft, reraOnly: e.target.checked };
                  setDraft(updated);
                  navigateWith(updated, 1);
                }}
                className="h-3.5 w-3.5 rounded border-border accent-primary"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>RERA Recorded Only</span>
            </label>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset All</span>
            </button>
          ) : null}
        </div>
      </form>

      {/* Active Filter Chips */}
      {hasActiveFilters ? (
        <div
          className="flex flex-wrap items-center gap-2"
          aria-label="Active project filters"
        >
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-warm/75 px-3 py-1 text-xs font-semibold text-foreground shadow-subtle"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label}`}
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {/* Result Summary, Sort & View Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3.5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl tabular-nums">
            {initialFilters.city
              ? `Published Projects in ${initialFilters.city} (${totalCount})`
              : `All Published Projects (${totalCount})`}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Only approved developments from verified developers are displayed publicly.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="projects-sort"
              className="text-xs font-semibold text-muted-foreground"
            >
              Sort:
            </label>
            <div className="relative">
              <select
                id="projects-sort"
                value={draft.sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="h-9 appearance-none rounded-[8px] border border-border bg-surface pl-3 pr-8 text-xs font-semibold text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            className="hidden items-center rounded-[8px] border border-border bg-surface p-0.5 sm:flex"
            role="group"
            aria-label="Project view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`rounded-[6px] p-1.5 transition-colors ${
                viewMode === "list"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`rounded-[6px] p-1.5 transition-colors ${
                viewMode === "grid"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Results List / Grid or Truthful Context-Aware Empty State */}
      {projects.length === 0 ? (
        hasActiveFilters ? (
          <DiscoveryEmptyState
            badge="New Projects"
            title="No published projects match your filters"
            description="Try widening your budget, clearing selected configurations, or exploring active resale and rental listings across Indian cities."
            primaryLabel="Reset Project Filters"
            primaryHref="/projects"
            secondaryLabel="Explore All Properties"
            secondaryHref="/properties"
          />
        ) : (
          <div className="rounded-xl border border-border bg-surface p-7 shadow-subtle sm:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                Verified New Developments
              </p>
              <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                No new residential projects published yet
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                Property25 publishes new residential developments only after builder verification and project record review. Explore active verified properties across Indian cities or register your development organization.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button asChild variant="primary" size="default" className="gap-1.5 rounded-[10px]">
                  <Link href="/properties" onClick={() => startNavigationProgress()}>
                    <span>Explore Active Properties</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
                >
                  <Link href="/cities" onClick={() => startNavigationProgress()}>
                    <Compass className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                    <span>Explore Cities</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
                >
                  <Link href="/for-builders" onClick={() => startNavigationProgress()}>
                    <span>For Builders &amp; Developers</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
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
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <nav
          aria-label="Projects pagination"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-subtle"
        >
          <p className="text-xs text-muted-foreground tabular-nums">
            Showing page <strong className="text-foreground">{page}</strong> of{" "}
            <strong className="text-foreground">{totalPages}</strong> ({totalCount}{" "}
            {totalCount === 1 ? "project" : "projects"})
          </p>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1 rounded-[8px] text-xs"
              >
                <Link
                  href={buildProjectsHref(initialFilters, page - 1)}
                  onClick={() => startNavigationProgress()}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled
                className="gap-1 rounded-[8px] text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
            )}

            {page < totalPages ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1 rounded-[8px] text-xs"
              >
                <Link
                  href={buildProjectsHref(initialFilters, page + 1)}
                  onClick={() => startNavigationProgress()}
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled
                className="gap-1 rounded-[8px] text-xs"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </nav>
      ) : null}

      {/* Accessible Radix Mobile Filter Bottom Sheet */}
      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/65 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Content
            aria-label="Filter projects"
            aria-labelledby={undefined}
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] w-full flex-col rounded-t-2xl border-t border-border bg-surface shadow-modal focus:outline-none lg:hidden"
          >
            {/* Mobile grabber bar */}
            <div className="flex justify-center pt-2.5 pb-1">
              <span
                className="h-1 w-10 rounded-full bg-border-strong/70"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <div>
                <Dialog.Title className="font-display text-base font-bold text-foreground">
                  Filter Projects
                </Dialog.Title>
                <p className="text-[11px] text-muted-foreground">
                  Filter published developments by stage, budget, BHK, or RERA
                </p>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close filters drawer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground transition-colors hover:bg-section"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div>
                <label
                  htmlFor="mobile-projects-status"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Possession Stage
                </label>
                <div className="relative">
                  <select
                    id="mobile-projects-status"
                    value={draft.status}
                    onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
                    className={SELECT_CLASS}
                  >
                    <option value="">Any Stage</option>
                    {POSSESSION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="mobile-projects-min"
                    className="mb-1.5 block text-xs font-semibold text-foreground"
                  >
                    Min Budget
                  </label>
                  <div className="relative">
                    <select
                      id="mobile-projects-min"
                      value={draft.minPrice}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, minPrice: e.target.value }))
                      }
                      className={SELECT_CLASS}
                    >
                      <option value="">No Min</option>
                      {BUY_BUDGET_BRACKETS.map((opt) => (
                        <option key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mobile-projects-max"
                    className="mb-1.5 block text-xs font-semibold text-foreground"
                  >
                    Max Budget
                  </label>
                  <div className="relative">
                    <select
                      id="mobile-projects-max"
                      value={draft.maxPrice}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, maxPrice: e.target.value }))
                      }
                      className={SELECT_CLASS}
                    >
                      <option value="">No Max</option>
                      {BUY_BUDGET_BRACKETS.map((opt) => (
                        <option key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              {developers.length > 0 ? (
                <div>
                  <label
                    htmlFor="mobile-projects-dev"
                    className="mb-1.5 block text-xs font-semibold text-foreground"
                  >
                    Verified Developer
                  </label>
                  <div className="relative">
                    <select
                      id="mobile-projects-dev"
                      value={draft.developer}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, developer: e.target.value }))
                      }
                      className={SELECT_CLASS}
                    >
                      <option value="">All Developers</option>
                      {developers.map((dev) => (
                        <option key={dev.id} value={dev.slug}>
                          {dev.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <span className="mb-2 block text-xs font-semibold text-foreground">
                  BHK Configuration
                </span>
                <div className="flex flex-wrap gap-2">
                  {BHK_CHOICES.map((b) => {
                    const selected = draft.bhk.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBhk(b, false)}
                        aria-pressed={selected}
                        className={`rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                          selected
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-surface text-foreground hover:bg-warm/50"
                        }`}
                      >
                        {b === 5 ? "5+ BHK" : `${b} BHK`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-warm/45 px-3.5 py-3 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  checked={draft.reraOnly}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, reraOnly: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <ShieldCheck className="h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span>Show only projects with RERA registration recorded</span>
              </label>
            </div>

            {/* Sticky Safe-Area Footer */}
            <div className="flex items-center gap-2.5 border-t border-border bg-surface px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-11 flex-1 rounded-[10px] border-border font-semibold text-foreground"
              >
                Reset
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigateWith(draft, 1);
                }}
                className="h-11 flex-1 rounded-[10px] font-semibold"
              >
                Apply Filters
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
