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
  { value: "NEWEST", label: "Newest First" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
  { value: "AREA_DESC", label: "Area: Largest" },
  { value: "AREA_ASC", label: "Area: Smallest" },
];

const PROJECT_SORT_OPTIONS: readonly { value: SortOptionValue; label: string }[] = [
  { value: "RELEVANCE", label: "Relevance" },
  { value: "NEWEST", label: "Newest First" },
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
      label: `${filters.bedrooms.join(", ")} BHK`,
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

  return (
    <div className="min-h-[82vh] bg-section pb-16 pt-6 sm:pt-8">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={`/search?intent=${intent}`}>
                    {INTENT_BREADCRUMB_LABELS[intent]}
                  </Link>
                </BreadcrumbLink>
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
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link
                  href={
                    filters.city
                      ? `/properties?city=${encodeURIComponent(filters.city)}`
                      : "/properties"
                  }
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Advanced Filters</span>
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
              <Link href="/">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Home</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Interactive Search Refinement Bar */}
        <HeroSearch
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
        />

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

        {/* Results Header, Sort & Removable Filter Chips */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {headingTitle}
              </h1>
              <p className="text-sm text-muted-foreground">
                {INTENT_SUBHEADINGS[intent]} ·{" "}
                <strong className="font-semibold text-primary">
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
              </p>
            </div>

            {/* Sort Controls */}
            <div
              role="group"
              aria-label="Sort listings"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="mr-1 text-xs font-semibold text-muted-foreground">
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
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                        : "border-border bg-section/60 text-primary hover:border-slate-300 hover:bg-section"
                    )}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Removable Applied Filter Chips */}
          {appliedFilterChips.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/80 pt-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                <Filter className="h-3 w-3" aria-hidden="true" />
                <span>Applied Filters:</span>
              </span>
              {appliedFilterChips.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.removeHref}
                  aria-label={`Remove ${chip.label} filter`}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-accent/25 bg-accent-subtle px-3 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent hover:text-white"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              ))}
              <Link
                href={`/search?intent=${intent}`}
                className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Clear all</span>
              </Link>
            </div>
          ) : null}
        </div>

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
                {projectResults.items.map((project) => (
                  <ProjectCard
                    key={project.id}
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
                  <Button asChild variant="accent" size="sm">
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
          <div className="space-y-8">
            <SearchResultsInteractiveList
              items={propertyResults.items}
              defaultView="list"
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
              title="No properties match these filters."
              description="Try a different budget, location, or property type to explore available listings across India."
              actions={
                <>
                  <Button asChild variant="accent" size="sm">
                    <Link href={`/search?intent=${intent}`}>
                      Clear Filters
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/properties">Modify Search</Link>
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
