import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { HeroSearch } from "@/components/search/hero-search";
import { SearchResultsInteractiveList } from "@/components/search/search-results-grid-client";
import { DemoListingPreviewPanel } from "@/components/property/demo-listing-preview";
import { ProjectCard } from "@/components/property/project-card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { searchActiveProperties } from "@/modules/properties/service";
import { searchActiveProjects } from "@/modules/projects/service";
import {
  buildSearchQueryString,
  parseSearchUrlParams,
  type SearchIntentValue,
  type SortOptionValue,
} from "@/validations/search";
import { formatIndianPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import {
  computeSearchRobotsAndCanonical,
  getPublishedSeoGlobalConfig,
} from "@/modules/seo/service";
import { normalizeAbsoluteUrl } from "@/modules/seo/structured-data";

export const dynamic = "force-dynamic";

const INTENT_HEADINGS: Record<SearchIntentValue, string> = {
  buy: "Residential Properties for Sale",
  rent: "Residential Properties for Rent",
  projects: "New Residential Projects",
  commercial: "Commercial Offices, Retail & Warehouses",
  pg: "PG & Managed Co-living Accommodations",
  plots: "Residential Plots & Land Parcels",
};

const INTENT_SUBHEADINGS: Record<SearchIntentValue, string> = {
  buy: "Explore available apartments, villas, independent homes, and builder floors.",
  rent: "Browse rental apartments, independent houses, and serviced residences.",
  projects: "Discover active multi-tower developments and township communities.",
  commercial: "Find office suites, retail storefronts, coworking floors, and warehouses.",
  pg: "Compare managed paying guest rooms and professional co-living spaces.",
  plots: "Explore freehold residential plots, gated layouts, and land parcels.",
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const [resolvedParams, globalSeo] = await Promise.all([
    searchParams,
    getPublishedSeoGlobalConfig(),
  ]);
  const parsed = parseSearchUrlParams(resolvedParams);
  const { filters, intent } = parsed;
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  const hasFacetedFilters = Boolean(
    filters.localityQuery ||
      filters.propertyTypes.length > 0 ||
      filters.bedrooms.length > 0 ||
      filters.minBudget !== undefined ||
      filters.maxBudget !== undefined ||
      filters.possessionStatus ||
      filters.pgSharing ||
      filters.reraVerifiedOnly ||
      filters.listedBy
  );

  const indexability = computeSearchRobotsAndCanonical({
    basePath: "/search",
    intent,
    city: filters.city,
    hasFacetedFilters: hasFacetedFilters || intent === "projects",
    page: filters.page,
    sortBy: filters.sortBy,
    totalCount: intent === "projects" ? 0 : 1,
    minInventoryThreshold: globalSeo.minInventoryForLocationIndex,
    allowSearchIndexing: globalSeo.allowSearchIndexing,
  });

  const locationLabel = filters.city ? `in ${filters.city}` : "Across India";
  const title = `${INTENT_HEADINGS[intent]} ${locationLabel} | ${globalSeo.siteName}`;
  const description = `Browse ${INTENT_HEADINGS[intent].toLowerCase()} ${locationLabel.toLowerCase()} with clear pricing, area specifications, and direct advertiser enquiry on ${globalSeo.siteName}.`;
  const canonicalUrl = normalizeAbsoluteUrl(
    indexability.canonicalPath,
    baseUrl
  );

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl },
    robots: {
      index: indexability.shouldIndex,
      follow: indexability.follow,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

const INTENT_BREADCRUMB_LABELS: Record<SearchIntentValue, string> = {
  buy: "Buy",
  rent: "Rent",
  projects: "New Projects",
  commercial: "Commercial",
  pg: "PG / Co-living",
  plots: "Plots / Land",
};

const PROPERTY_SORT_OPTIONS: readonly { value: SortOptionValue; label: string }[] = [
  { value: "RELEVANCE", label: "Relevance" },
  { value: "NEWEST", label: "Newest Listings" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
  { value: "AREA_DESC", label: "Area: Largest First" },
  { value: "AREA_ASC", label: "Area: Smallest First" },
];

const PROJECT_SORT_OPTIONS: readonly { value: SortOptionValue; label: string }[] = [
  { value: "RELEVANCE", label: "Relevance" },
  { value: "NEWEST", label: "Newest Listings" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
];

export default async function SearchResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const parsed = parseSearchUrlParams(resolvedParams);
  const { filters, intent, validationErrors } = parsed;

  const isProjectsIntent = intent === "projects";

  const [propertyResults, projectResults] = await Promise.all([
    isProjectsIntent
      ? Promise.resolve(null)
      : searchActiveProperties(filters),
    isProjectsIntent
      ? searchActiveProjects({
          city: filters.city,
          state: filters.state,
          localityQuery: filters.localityQuery,
          possessionStatus: filters.possessionStatus,
          propertyTypes: filters.propertyTypes,
          bedrooms: filters.bedrooms,
          minBudget: filters.minBudget,
          maxBudget: filters.maxBudget,
          sortBy: filters.sortBy,
          page: filters.page,
          pageSize: filters.pageSize,
        })
      : Promise.resolve(null),
  ]);

  const dbStatus =
    propertyResults?.dbStatus ?? projectResults?.dbStatus ?? "unconfigured";
  const totalCount =
    propertyResults?.totalCount ?? projectResults?.totalCount ?? 0;

  const headingTitle = filters.city
    ? `${INTENT_HEADINGS[intent]} in ${filters.city}`
    : filters.state
      ? `${INTENT_HEADINGS[intent]} in ${filters.state}`
      : `${INTENT_HEADINGS[intent]} Across India`;

  const buildFilteredHref = (
    overrides: Partial<{
      state?: string;
      district?: string;
      city?: string;
      locality?: string;
      propertyType?: typeof filters.propertyTypes;
      minPrice?: number;
      maxPrice?: number;
      bhk?: number[];
      status?: typeof filters.possessionStatus;
      sharing?: typeof filters.pgSharing;
      listedBy?: typeof filters.listedBy;
      sort?: SortOptionValue;
      page?: number;
    }>
  ) => {
    const qs = buildSearchQueryString({
      intent,
      state: "state" in overrides ? overrides.state : filters.state,
      district: "district" in overrides ? overrides.district : filters.district,
      city: "city" in overrides ? overrides.city : filters.city,
      locality: "locality" in overrides ? overrides.locality : filters.localityQuery,
      propertyType:
        "propertyType" in overrides
          ? overrides.propertyType
          : filters.propertyTypes,
      minPrice: "minPrice" in overrides ? overrides.minPrice : filters.minBudget,
      maxPrice: "maxPrice" in overrides ? overrides.maxPrice : filters.maxBudget,
      bhk: "bhk" in overrides ? overrides.bhk : filters.bedrooms,
      status:
        "status" in overrides ? overrides.status : filters.possessionStatus,
      sharing: "sharing" in overrides ? overrides.sharing : filters.pgSharing,
      listedBy: "listedBy" in overrides ? overrides.listedBy : filters.listedBy,
      reraVerifiedOnly: filters.reraVerifiedOnly,
      sort: overrides.sort ?? filters.sortBy,
      page: overrides.page ?? 1,
    });
    return `/search?${qs}`;
  };

  const appliedFilterChips: { label: string; key: string; removeHref: string }[] = [];
  if (filters.state) {
    appliedFilterChips.push({
      label: filters.state,
      key: "state",
      removeHref: buildFilteredHref({ state: undefined, district: undefined, city: undefined }),
    });
  }
  if (filters.district) {
    appliedFilterChips.push({
      label: `${filters.district} District`,
      key: "district",
      removeHref: buildFilteredHref({ district: undefined }),
    });
  }
  if (filters.city) {
    appliedFilterChips.push({
      label: filters.city,
      key: "city",
      removeHref: buildFilteredHref({ city: undefined, locality: undefined }),
    });
  }
  if (filters.localityQuery) {
    appliedFilterChips.push({
      label: filters.localityQuery,
      key: "locality",
      removeHref: buildFilteredHref({ locality: undefined }),
    });
  }
  if (filters.propertyTypes.length > 0) {
    appliedFilterChips.push({
      label: filters.propertyTypes
        .map((t) => t.replace(/_/g, " "))
        .join(", "),
      key: "propertyType",
      removeHref: buildFilteredHref({ propertyType: [] }),
    });
  }
  if (filters.bedrooms.length > 0) {
    appliedFilterChips.push({
      label: `${[5, 6, 7, 8, 9, 10].every((n) => filters.bedrooms.includes(n))
        ? [...filters.bedrooms.filter((n) => n < 5), "5+"].join(", ")
        : filters.bedrooms.join(", ")} BHK`,
      key: "bhk",
      removeHref: buildFilteredHref({ bhk: [] }),
    });
  }
  if (filters.minBudget !== undefined) {
    appliedFilterChips.push({
      label: `Min ${formatIndianPrice(filters.minBudget).compactFormatted}`,
      key: "minPrice",
      removeHref: buildFilteredHref({ minPrice: undefined }),
    });
  }
  if (filters.maxBudget !== undefined) {
    appliedFilterChips.push({
      label: `Max ${formatIndianPrice(filters.maxBudget).compactFormatted}`,
      key: "maxPrice",
      removeHref: buildFilteredHref({ maxPrice: undefined }),
    });
  }
  if (filters.possessionStatus) {
    appliedFilterChips.push({
      label: filters.possessionStatus.replace(/_/g, " "),
      key: "status",
      removeHref: buildFilteredHref({ status: undefined }),
    });
  }
  if (filters.listedBy) {
    appliedFilterChips.push({
      label: `Listed by ${filters.listedBy}`,
      key: "listedBy",
      removeHref: buildFilteredHref({ listedBy: undefined }),
    });
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / filters.pageSize));
  const currentItemCount = isProjectsIntent
    ? (projectResults?.items.length ?? 0)
    : (propertyResults?.items.length ?? 0);
  const rangeStart =
    totalCount === 0 || currentItemCount === 0
      ? 0
      : (filters.page - 1) * filters.pageSize + 1;
  const rangeEnd =
    totalCount === 0 || currentItemCount === 0
      ? 0
      : Math.min(totalCount, rangeStart + currentItemCount - 1);

  const sortControlsNode = (
    <div
      role="group"
      aria-label="Sort listings"
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="mr-1 text-xs font-semibold text-slate-blue-700">
        Sort by:
      </span>
      {(isProjectsIntent ? PROJECT_SORT_OPTIONS : PROPERTY_SORT_OPTIONS).map((option) => {
        const isActive = filters.sortBy === option.value;
        return (
          <Link
            key={option.value}
            href={buildFilteredHref({ sort: option.value, page: 1 })}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted/60"
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-[82vh] bg-warm/25 pb-16">
      {/* Compact Search Refinement Band (Aligned to 1280px Rail) */}
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 py-2.5 sm:px-6 lg:px-8">
          <HeroSearch
            // The form reads its defaults once, so rebuild it when the applied filters change.
            key={buildFilteredHref({ sort: "RELEVANCE" })}
            initialDbStatus={dbStatus}
            defaultIntent={intent}
            defaultCity={filters.city ?? "ALL_INDIA"}
            defaultLocality={filters.localityQuery ?? ""}
            defaultState={filters.state}
            defaultDistrict={filters.district}
            defaultMinBudget={filters.minBudget}
            defaultMaxBudget={filters.maxBudget}
            defaultBedrooms={filters.bedrooms}
            defaultPropertyTypes={filters.propertyTypes}
            defaultPossession={filters.possessionStatus}
            defaultPgSharing={filters.pgSharing}
            className="border-border/80 shadow-subtle"
          />
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] space-y-4 px-4 pt-5 sm:px-6 lg:px-8">
        {/* Semantic Breadcrumb & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb>
            <BreadcrumbList className="text-xs">
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {filters.city ? (
                  <BreadcrumbLink asChild>
                    <Link href={`/search?intent=${intent}`}>
                      {INTENT_BREADCRUMB_LABELS[intent]}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{INTENT_BREADCRUMB_LABELS[intent]}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {filters.city ? (
                <>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>{filters.city}</BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              ) : null}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex items-center gap-2">
            {!isProjectsIntent ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 rounded-lg border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong"
              >
                <Link
                  href={
                    filters.city
                      ? `/properties?city=${encodeURIComponent(filters.city)}`
                      : "/properties"
                  }
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Advanced Filters</span>
                </Link>
              </Button>
            ) : null}
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-8 text-xs font-semibold text-slate-blue-700 hover:text-foreground"
            >
              <Link href="/">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Home</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Validation Notice if Invalid Query Parameters Were Sanitized */}
        {validationErrors.length > 0 ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">
                Some search parameters were adjusted to valid values:
              </p>
              <ul className="list-inside list-disc text-amber-900/80">
                {validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {/* Contextual Results Header & Honest Count */}
        <header className="space-y-1">
          <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-foreground sm:text-[26px] lg:text-[28px]">
            {headingTitle}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-[13px]">
            {INTENT_SUBHEADINGS[intent]} ·{" "}
            <strong className="font-bold text-foreground tabular-nums">
              {totalCount}{" "}
              {isProjectsIntent
                ? totalCount === 1
                  ? "project"
                  : "projects"
                : totalCount === 1
                  ? "property"
                  : "properties"}{" "}
              found
            </strong>
            {totalPages > 1 && rangeStart > 0 ? (
              <span className="tabular-nums"> · Showing {rangeStart}–{rangeEnd}</span>
            ) : null}
          </p>
        </header>

        {/* Removable Applied Filter Chips */}
        {appliedFilterChips.length > 0 ? (
          <div
            role="region"
            aria-label="Applied filters"
            className="flex flex-wrap items-center gap-2 py-0.5"
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
              <Filter className="h-3 w-3" aria-hidden="true" />
              <span>Active ({appliedFilterChips.length})</span>
            </span>
            {appliedFilterChips.map((chip) => (
              <Link
                key={chip.key}
                href={chip.removeHref}
                aria-label={`Remove ${chip.label} filter`}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-primary/25 bg-primary-subtle px-2.5 text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              </Link>
            ))}
            <Link
              href={`/search?intent=${intent}`}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-blue-700 hover:text-primary hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Clear all</span>
            </Link>
          </div>
        ) : null}

        {/* Compact Sort Control Toolbar (Unified with View Switcher for active Property results) */}
        {isProjectsIntent || !(propertyResults && propertyResults.items.length > 0) ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-surface px-4 py-2.5 shadow-subtle">
            {sortControlsNode}
          </div>
        ) : null}

        {/* Results Feed OR Honest Empty / Error State */}
        {isProjectsIntent ? (
          projectResults && projectResults.items.length > 0 ? (
            <div className="space-y-8">
              <div
                className={cn(
                  "grid grid-cols-1 gap-6",
                  projectResults.items.length === 1
                    ? "lg:grid-cols-1"
                    : "md:grid-cols-2"
                )}
              >
                {projectResults.items.map((project, index) => (
                  <ProjectCard
                    key={project.id}
                    priority={index === 0}
                    project={project}
                    featuredSingle={projectResults.items.length === 1}
                  />
                ))}
              </div>
              {totalPages > 1 ? (
                <Pagination>
                  <PaginationContent>
                    {filters.page > 1 ? (
                      <PaginationItem>
                        <PaginationPrevious
                          href={buildFilteredHref({ page: filters.page - 1 })}
                        />
                      </PaginationItem>
                    ) : null}
                    {filters.page < totalPages ? (
                      <PaginationItem>
                        <PaginationNext
                          href={buildFilteredHref({ page: filters.page + 1 })}
                        />
                      </PaginationItem>
                    ) : null}
                  </PaginationContent>
                </Pagination>
              ) : null}
            </div>
          ) : projectResults?.dbStatus !== "connected" ? (
            <ErrorState
              title="Project search is temporarily unavailable"
              description={
                projectResults?.statusMessage ??
                "Project listings could not be loaded right now. Please try again shortly."
              }
            />
          ) : (
            <EmptyState
              icon={Building2}
              badge="New Projects"
              title="No matching residential projects found"
              description="No published residential developments match your current city or filter criteria. Try clearing filters or exploring all supported cities."
              actions={
                <>
                  <Button asChild variant="primary" size="sm">
                    <Link href="/search?intent=projects">
                      Reset Project Filters
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/">Return to Homepage</Link>
                  </Button>
                </>
              }
            />
          )
        ) : propertyResults && propertyResults.items.length > 0 ? (
          <div className="space-y-6">
            <SearchResultsInteractiveList
              items={propertyResults.items}
              defaultView="list"
              toolbarLeft={sortControlsNode}
            />

            {totalPages > 1 ? (
              <Pagination>
                <PaginationContent>
                  {filters.page > 1 ? (
                    <PaginationItem>
                      <PaginationPrevious
                        href={buildFilteredHref({ page: filters.page - 1 })}
                      />
                    </PaginationItem>
                  ) : null}
                  {filters.page < totalPages ? (
                    <PaginationItem>
                      <PaginationNext
                        href={buildFilteredHref({ page: filters.page + 1 })}
                      />
                    </PaginationItem>
                  ) : null}
                </PaginationContent>
              </Pagination>
            ) : null}
          </div>
        ) : propertyResults?.dbStatus !== "connected" ? (
          <ErrorState
            title="Property search is temporarily unavailable"
            description={
              propertyResults?.statusMessage ??
              "Property listings could not be loaded right now. Please try again shortly."
            }
          />
        ) : (
          <div className="space-y-5">
            <EmptyState
              icon={Building2}
              badge="No Matching Results"
              title="No properties match your current search."
              description="Try a different budget, location, or property type to explore available listings across India."
              actions={
                <>
                  <Button asChild variant="primary" size="sm">
                    <Link href={`/search?intent=${intent}`}>
                      Clear Filters
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/properties">Explore All Properties</Link>
                  </Button>
                </>
              }
            />
            <DemoListingPreviewPanel />
          </div>
        )}
      </div>
    </div>
  );
}
