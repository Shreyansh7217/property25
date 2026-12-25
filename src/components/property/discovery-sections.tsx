import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building,
  Building2,
  Calculator,
  Calendar,
  Clock,
  Compass,
  LandPlot,
  Layers,
  MapPin,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { SectionHeading } from "@/components/shared/section-heading";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { PropertyCard } from "@/components/property/property-card";
import { ProjectCard } from "@/components/property/project-card";
import { LocationDisplay } from "@/components/property/location-display";
import { TaxonomyIcon } from "@/components/property/taxonomy-icon";
import { FilterableProjectsGrid } from "@/components/home/homepage-sections";
import { resolveCategoryImage, resolveCityImage } from "@/lib/constants/media-assets";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EXPLORE_PROPERTY_CATEGORIES,
  IDEAL_PROPERTY_SHORTCUTS,
  POPULAR_CITY_LOCATIONS,
} from "@/lib/constants/marketplace";
import type {
  DatabaseConnectionStatus,
  DiscoveryDatasetResult,
  LocationSummary,
  ProjectSummary,
  PropertySummary,
} from "@/types";
import type { PublicCategoryDto } from "@/modules/taxonomy/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { ResolvedHomepageShowcases } from "@/modules/cms/service";
import type { PublicEditorialArticleSummary } from "@/modules/website/service";
import { cn } from "@/lib/utils/cn";

export { ProjectCard };

function getEmptyStateMeta(dbStatus: DatabaseConnectionStatus): string {
  if (dbStatus === "connected") {
    return "Live marketplace feed — no active records match this section yet";
  }
  if (dbStatus === "unconfigured") {
    return "Database connection not configured";
  }
  return "Property service is temporarily unreachable";
}

function formatEditorialDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export interface ExploreByCategorySectionProps {
  showcase?: ResolvedHomepageShowcases["categoryShowcase"];
  activeCategories?: readonly PublicCategoryDto[];
  dbStatus?: DatabaseConnectionStatus;
  selectedCity?: string;
  surface?: "white" | "warm";
}

function appendCityParam(href: string, selectedCity?: string): string {
  if (!selectedCity || selectedCity === "ALL_INDIA") return href;
  if (href.includes("city=")) return href;
  if (!href.startsWith("/properties") && !href.startsWith("/search")) return href;
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}city=${encodeURIComponent(selectedCity)}`;
}

export interface PropertyCategoryCardProps {
  title: string;
  subtitle: string;
  href: string;
  iconName: string | null;
  imageUrl: string | null;
  variant?: "lead" | "tile";
  className?: string;
}

/**
 * Reusable Concept C PropertyCategoryCard (Phase 09)
 * - Clean architectural imagery + Ivory Creme editorial metadata + Slate Blue affordance.
 */
export function PropertyCategoryCard({
  title,
  subtitle,
  href,
  iconName,
  imageUrl,
  variant = "tile",
  className,
}: PropertyCategoryCardProps) {
  if (variant === "lead") {
    return (
      <Link
        href={href}
        className={cn(
          "group relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-inverse shadow-architectural transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:min-h-[396px]",
          className
        )}
      >
        <div className="absolute inset-0">
          <MarketplaceImage
            src={imageUrl}
            alt={title}
            fallbackVariant="category"
            fallbackLabel={title}
            aspectClassName="h-full w-full"
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/35 to-foreground/10"
          />
        </div>

        <div className="relative z-10 flex items-center justify-between p-5">
          <span className="inline-flex items-center rounded-md bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-foreground shadow-subtle">
            Featured Asset Class
          </span>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-foreground/70 text-white backdrop-blur-sm transition-all duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-primary group-hover:bg-primary">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="relative z-10 space-y-2 p-5 sm:p-6">
          <h3 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-[26px]">
            {title}
          </h3>
          <p className="line-clamp-2 max-w-md text-xs leading-relaxed text-white/85 sm:text-sm">
            {subtitle}
          </p>
          <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-white/95">
            <span>Browse {title}</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className
      )}
    >
      <div className="relative overflow-hidden border-b border-border/80 bg-surface-muted">
        <MarketplaceImage
          src={imageUrl}
          alt={title}
          fallbackVariant="category"
          fallbackLabel={title}
          aspectClassName="aspect-[16/10]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 24vw"
          className="transition-transform duration-slow ease-architectural group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span className="pointer-events-none absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-border/75 bg-surface/95 text-slate-blue-700 shadow-subtle backdrop-blur-sm">
          <TaxonomyIcon name={iconName} className="h-4 w-4" />
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 bg-surface p-3 sm:gap-2.5 sm:p-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-primary">
              {title}
            </h3>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-slate-blue-700 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-ink-slate">
            {subtitle}
          </p>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-blue-700 transition-colors duration-fast group-hover:text-primary">
          <span>Explore category</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

/**
 * SECTION 02: Curated Property Category Mosaic (Phase 09 — Concept C)
 * - Asymmetric 5/7 architectural mosaic: 1 tall Featured Asset Class lead tile paired with
 *   balanced supporting photography cards (dynamically fills 5-card or 6-card layouts with zero orphan holes).
 */
export function ExploreByCategorySection({
  showcase,
  activeCategories,
  dbStatus,
  selectedCity,
  surface = "white",
}: ExploreByCategorySectionProps = {}) {
  if (showcase && !showcase.isEnabled) {
    return null;
  }

  const useCmsCards = Boolean(showcase && showcase.cards.length > 0);
  const useDbCategories =
    !useCmsCards &&
    dbStatus === "connected" &&
    activeCategories &&
    activeCategories.length > 0;

  const cards: Array<{
    id: string;
    title: string;
    subtitle: string;
    href: string;
    iconName: string | null;
    imageUrl: string | null;
    ctaLabel?: string;
  }> = useCmsCards
    ? showcase!.cards.map((card) => ({
        id: card.id,
        title: card.title,
        subtitle: card.subtitle,
        href: appendCityParam(card.ctaHref, selectedCity),
        iconName: card.icon,
        imageUrl: resolveCategoryImage(card.targetCode, card.imageUrl),
        ctaLabel: card.ctaLabel,
      }))
    : useDbCategories
      ? activeCategories!.map((cat) => ({
          id: cat.id,
          title: cat.name,
          subtitle: cat.description ?? `${cat.propertyTypeCount} property types`,
          href: appendCityParam(
            `/properties?category=${encodeURIComponent(cat.slug)}`,
            selectedCity
          ),
          iconName: cat.icon,
          imageUrl: resolveCategoryImage(cat.slug, cat.imageUrl),
        }))
      : EXPLORE_PROPERTY_CATEGORIES.map((cat) => ({
          id: cat.id,
          title: cat.title,
          subtitle: cat.subtitle,
          href: appendCityParam(cat.href, selectedCity),
          iconName: cat.iconName,
          imageUrl: resolveCategoryImage(cat.id, null),
        }));

  const [leadCategory, ...supportingAll] = cards;
  const supportingCategories = supportingAll.slice(0, 6);
  const isFiveCardSplit = supportingCategories.length === 5;

  return (
    <section
      id="explore-categories"
      className={surface === "warm" ? "lsf-section-warm" : "lsf-section-white"}
    >
      <Container width="standard" className="space-y-7">
        <SectionHeading
          eyebrow={showcase?.eyebrow ?? "Browse by Property Type"}
          title={showcase?.heading ?? "Explore By Property Category"}
          description={
            showcase?.description ||
            "Discover apartments, independent homes, villas, plots, commercial offices, and co-living spaces tailored to your requirements."
          }
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/categories">
                <span>Browse All Categories</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {leadCategory ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            <PropertyCategoryCard
              title={leadCategory.title}
              subtitle={leadCategory.subtitle}
              href={leadCategory.href}
              iconName={leadCategory.iconName}
              imageUrl={leadCategory.imageUrl}
              variant="lead"
              className="sm:col-span-2 lg:col-span-5"
            />

            <div
              className={cn(
                "grid grid-cols-1 gap-3.5 min-[360px]:grid-cols-2 sm:col-span-2 lg:col-span-7 lg:gap-4",
                isFiveCardSplit ? "lg:grid-cols-6" : "lg:grid-cols-3"
              )}
            >
              {supportingCategories.map((category, idx) => (
                <PropertyCategoryCard
                  key={category.id}
                  title={category.title}
                  subtitle={category.subtitle}
                  href={category.href}
                  iconName={category.iconName}
                  imageUrl={category.imageUrl}
                  variant="tile"
                  className={cn(
                    isFiveCardSplit &&
                      (idx < 3
                        ? "lg:col-span-2"
                        : idx === 4
                          ? "min-[360px]:col-span-2 lg:col-span-3"
                          : "lg:col-span-3")
                  )}
                />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Layers}
            badge="Property Categories"
            title="No active categories are currently configured"
            description="Activate property categories or publish showcase cards from the admin console."
          />
        )}
      </Container>
    </section>
  );
}

export interface PropertyFeedSectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  dataset: DiscoveryDatasetResult<PropertySummary>;
  emptyTitle: string;
  emptyDescription: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  surface?: "white" | "slate";
}

/**
 * SECTION 04 (Featured Properties) & Newly Listed Properties Feed
 */
export function PropertyFeedSection({
  id,
  eyebrow,
  title,
  description,
  dataset,
  emptyTitle,
  emptyDescription,
  viewAllHref = "/search?intent=buy",
  viewAllLabel = "Browse All Properties",
  surface = "white",
}: PropertyFeedSectionProps) {
  return (
    <section
      id={id}
      className={surface === "slate" ? "lsf-section-slate" : "lsf-section-white"}
    >
      <div className="container space-y-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href={viewAllHref}>
                <span>{viewAllLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {dataset.items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {dataset.items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant={id === "featured-properties" ? "featured" : "grid"}
              />
            ))}
          </div>
        ) : dataset.dbStatus !== "connected" ? (
          <ErrorState
            title={`${title} are temporarily unavailable`}
            description={
              dataset.statusMessage ??
              "Property listings could not be loaded right now. Please try again shortly."
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            badge="Live Inventory Feed"
            title={emptyTitle}
            description={emptyDescription}
            metadata={getEmptyStateMeta(dataset.dbStatus)}
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href={viewAllHref}>Open Search Results Page</Link>
              </Button>
            }
          />
        )}
      </div>
    </section>
  );
}

/**
 * SECTION 08: Discover by Requirement / Find Your Ideal Property (UI-10 Phase 16)
 * Compact architectural shortcut tiles linking directly to validated real search filters.
 */
export function FindIdealPropertySection({
  selectedCity,
}: {
  selectedCity?: string;
} = {}) {
  return (
    <section id="ideal-property-shortcuts" className="lsf-section-slate">
      <div className="container space-y-7">
        <SectionHeading
          eyebrow="Browse by Requirement"
          title="Find Your Ideal Property"
          description="Jump straight into structured property collections filtered by readiness, budget bracket, or ownership type."
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {IDEAL_PROPERTY_SHORTCUTS.map((shortcut) => (
            <Link
              key={shortcut.id}
              href={appendCityParam(shortcut.href, selectedCity)}
              className="group relative flex items-start justify-between gap-4 overflow-hidden rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all duration-fast ease-architectural hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-accent/0 transition-colors duration-fast group-hover:bg-accent"
              />
              <div className="min-w-0 space-y-1.5">
                <Badge
                  variant="warm"
                  className="text-[10px] font-bold uppercase tracking-[0.08em]"
                >
                  {shortcut.filterSummary}
                </Badge>
                <h3 className="font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-accent">
                  {shortcut.title}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-slate">
                  {shortcut.description}
                </p>
              </div>
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-section text-muted-foreground transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle group-hover:text-accent">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export interface NewResidentialProjectsSectionProps {
  dataset: DiscoveryDatasetResult<ProjectSummary>;
}

/**
 * SECTION 05: New & Noteworthy Projects
 * Includes interactive city filter chips when multiple cities have active projects.
 */
export function NewResidentialProjectsSection({
  dataset,
}: NewResidentialProjectsSectionProps) {
  return (
    <section id="new-residential-projects" className="lsf-section-white">
      <Container width="standard" className="space-y-8">
        <SectionHeading
          eyebrow="New & Noteworthy"
          title="New Residential Projects"
          description="Explore active residential developments, multi-tower townships, and builder communities with verified project disclosures."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/projects">
                <span>View All Projects</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {dataset.items.length > 0 ? (
          <FilterableProjectsGrid projects={dataset.items} />
        ) : dataset.dbStatus !== "connected" ? (
          <ErrorState
            title="Project listings are temporarily unavailable"
            description={
              dataset.statusMessage ??
              "Project details could not be loaded right now. Please try again shortly."
            }
          />
        ) : (
          <EmptyState
            icon={Building}
            badge="Developer Developments"
            title="No residential builder projects published yet"
            description="Published residential projects with developer details, possession timelines, and starting price ranges appear here once added."
            metadata={getEmptyStateMeta(dataset.dbStatus)}
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href="/search?intent=projects">Open Projects Search</Link>
              </Button>
            }
          />
        )}
      </Container>
    </section>
  );
}

export interface PopularLocalitiesSectionProps {
  dataset: DiscoveryDatasetResult<LocationSummary>;
  showcase?: ResolvedHomepageShowcases["locationShowcase"];
  popularCities?: readonly PublicCityOrRegionDto[];
  cityListingCounts?: Readonly<Record<string, number>>;
  panIndiaTotalCities?: number;
  heading?: string;
}

const CITY_COUNT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  gurugram: ["gurgaon"],
  bengaluru: ["bangalore"],
  mumbai: ["bombay"],
  kolkata: ["calcutta"],
  chennai: ["madras"],
  "delhi-ncr": ["delhi", "new delhi"],
  delhi: ["new delhi"],
};

function resolveCityListingCount(
  candidates: readonly (string | null | undefined)[],
  counts?: Readonly<Record<string, number>>
): number {
  if (!counts) return 0;
  const seen = new Set<string>();
  let total = 0;

  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = raw.trim().toLowerCase();
    if (!normalized) continue;
    const keys = [normalized, ...(CITY_COUNT_ALIASES[normalized] ?? [])];
    for (const key of keys) {
      if (seen.has(key)) continue;
      seen.add(key);
      const val = counts[key];
      if (typeof val === "number" && val > 0) {
        total += val;
      }
    }
  }
  return total;
}

function formatCityListingBadge(count: number): string | null {
  if (count <= 0) return null;
  return `${count} ${count === 1 ? "Active Listing" : "Active Listings"}`;
}

interface NormalizedCityTile {
  id: string;
  title: string;
  subtitleTag: string;
  supportingText: string;
  href: string;
  imageUrl: string | null;
  countBadge: string | null;
  listingCount: number;
}

export interface CityDiscoveryCardProps {
  city: NormalizedCityTile;
  variant?: "lead" | "tile";
  className?: string;
}

/**
 * Reusable CityDiscoveryCard (Phase 09)
 * - Displays geographically accurate city photography with crisp readable contrast,
 *   real listing count badges (only when > 0), and clean Ivory/Slate fallback if a city lacks an image.
 */
export function CityDiscoveryCard({
  city,
  variant = "tile",
  className,
}: CityDiscoveryCardProps) {
  const hasPhoto = Boolean(city.imageUrl);

  if (variant === "lead") {
    return (
      <Link
        href={city.href}
        className={cn(
          "group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-2xl border border-border shadow-architectural transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:min-h-[416px]",
          hasPhoto ? "bg-inverse text-white" : "bg-surface text-foreground",
          className
        )}
      >
        {hasPhoto ? (
          <div className="absolute inset-0">
            <MarketplaceImage
              src={city.imageUrl}
              alt={`${city.title} cityscape`}
              fallbackVariant="city"
              fallbackLabel={city.title}
              aspectClassName="h-full w-full"
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/35 to-foreground/10"
            />
          </div>
        ) : null}

        <div className="relative z-10 flex items-center justify-between gap-2 p-5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] shadow-subtle",
              hasPhoto
                ? "border border-white/20 bg-foreground/75 text-white backdrop-blur-sm"
                : "border border-border bg-secondary-subtle text-slate-blue-700"
            )}
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            <span>{city.subtitleTag}</span>
          </span>
          {city.countBadge ? (
            <span className="rounded-md bg-surface/95 px-2.5 py-1 text-[11px] font-bold text-primary shadow-subtle tabular-nums">
              {city.countBadge}
            </span>
          ) : null}
        </div>

        <div className="relative z-10 space-y-2 p-5 sm:p-6">
          <h3
            className={cn(
              "font-display text-2xl font-extrabold tracking-tight sm:text-3xl",
              hasPhoto ? "text-white" : "text-foreground"
            )}
          >
            {city.title}
          </h3>
          <p
            className={cn(
              "line-clamp-2 text-xs leading-relaxed sm:text-sm",
              hasPhoto ? "text-white/85" : "text-ink-slate"
            )}
          >
            {city.supportingText}
          </p>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 pt-1 text-xs font-semibold",
              hasPhoto ? "text-white" : "text-primary"
            )}
          >
            <span>Explore {city.title}</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    );
  }

  if (!hasPhoto) {
    return (
      <Link
        href={city.href}
        className={cn(
          "group flex min-h-[196px] flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          className
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary-subtle text-slate-blue-700">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          {city.countBadge ? (
            <span className="rounded-md bg-primary-subtle px-2 py-0.5 text-[10px] font-bold text-primary tabular-nums">
              {city.countBadge}
            </span>
          ) : null}
        </div>
        <div className="space-y-1">
          <span className="block truncate text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            {city.subtitleTag}
          </span>
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-display text-lg font-bold text-foreground transition-colors duration-fast group-hover:text-primary">
              {city.title}
            </h3>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-slate-blue-700 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {city.supportingText}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={city.href}
      className={cn(
        "group relative flex min-h-[152px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-inverse shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:min-h-[196px]",
        className
      )}
    >
      <div className="absolute inset-0">
        <MarketplaceImage
          src={city.imageUrl}
          alt={`${city.title} cityscape`}
          fallbackVariant="city"
          fallbackLabel={city.title}
          aspectClassName="h-full w-full"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 22vw"
          className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/30 to-transparent"
        />
      </div>

      <div className="relative z-10 flex justify-end p-3">
        {city.countBadge ? (
          <span className="rounded-md bg-surface/95 px-2.5 py-0.5 text-[10px] font-bold text-primary shadow-subtle tabular-nums">
            {city.countBadge}
          </span>
        ) : null}
      </div>

      <div className="relative z-10 flex items-end justify-between gap-2 p-3 sm:p-4">
        <div className="min-w-0">
          <span className="block truncate text-[10px] font-bold uppercase tracking-[0.12em] text-white/85">
            {city.subtitleTag}
          </span>
          <h3 className="truncate font-display text-[15px] font-bold text-white sm:text-lg">
            {city.title}
          </h3>
        </div>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors duration-fast group-hover:bg-primary sm:h-7 sm:w-7">
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

/**
 * SECTION 04: Signature Explore India Cities Bento Mosaic (Phase 09)
 * - Prioritizes supported cities with verified photography & active inventory (zero ugly missing-photo boxes).
 * - Normalizes city aliases (Gurugram/Gurgaon, Bengaluru/Bangalore) so real active listing counts surface accurately.
 */
export function PopularLocalitiesSection({
  dataset,
  showcase,
  popularCities,
  cityListingCounts,
  panIndiaTotalCities,
  heading,
}: PopularLocalitiesSectionProps) {
  if (showcase && !showcase.isEnabled) {
    return null;
  }

  const hasCmsCities = Boolean(showcase && showcase.cards.length > 0);
  const hasDbCities = Boolean(
    !hasCmsCities && popularCities && popularCities.length > 0
  );

  const cityTiles: NormalizedCityTile[] = hasCmsCities
    ? showcase!.cards.map((item) => {
        const listingCount = resolveCityListingCount(
          [item.title, item.targetSlug],
          cityListingCounts
        );
        return {
          id: item.id,
          title: item.title,
          subtitleTag: item.subtitleTag,
          supportingText: item.supportingText,
          href: item.href,
          imageUrl: resolveCityImage(item.targetSlug || item.title, item.imageUrl),
          countBadge: formatCityListingBadge(listingCount),
          listingCount,
        };
      })
    : hasDbCities
      ? popularCities!
          .map((item) => {
            const listingCount = resolveCityListingCount(
              [item.name, item.slug, ...(item.aliases ?? [])],
              cityListingCounts
            );
            const imageUrl = resolveCityImage(item.slug || item.name, null);
            return {
              id: item.id,
              title: item.name,
              subtitleTag: item.stateName ?? "Metropolitan Region",
              supportingText:
                item.description ??
                (item.administrativeDistrict
                  ? `${item.administrativeDistrict} · Active urban market`
                  : `Browse residential & commercial spaces in ${item.name}`),
              href:
                item.kind === "SEARCH_REGION"
                  ? `/properties?region=${encodeURIComponent(item.slug)}`
                  : `/cities/${encodeURIComponent(item.slug)}`,
              imageUrl,
              countBadge: formatCityListingBadge(listingCount),
              listingCount,
            };
          })
          // Prefer cities with verified photography so visual skyline slots stay crisp (never fabricating data)
          .sort((a, b) => {
            const photoDelta = Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl));
            if (photoDelta !== 0) return photoDelta;
            return b.listingCount - a.listingCount;
          })
          .slice(0, 7)
      : dataset.items.length === 0
        ? POPULAR_CITY_LOCATIONS.slice(0, 7).map((item) => {
            const listingCount = resolveCityListingCount(
              [item.city],
              cityListingCounts
            );
            return {
              id: item.city,
              title: item.city,
              subtitleTag: item.state,
              supportingText: item.corridorSummary,
              href: item.href,
              imageUrl: resolveCityImage(item.city, null),
              countBadge: formatCityListingBadge(listingCount),
              listingCount,
            };
          })
        : [];

  const [leadCity, ...otherCityTiles] = cityTiles;

  return (
    <section id="popular-locations" className="lsf-section-warm">
      <Container width="standard" className="space-y-7">
        <SectionHeading
          eyebrow={showcase?.eyebrow ?? "Explore India's Markets"}
          title={heading ?? showcase?.heading ?? "Explore Popular Locations"}
          description={
            showcase?.description ||
            "Browse major metropolitan hubs and search across every supported Indian state, union territory, district, city, and town."
          }
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/cities">
                <span>Explore All Cities</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {leadCity ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
              <CityDiscoveryCard
                city={leadCity}
                variant="lead"
                className="lg:col-span-5"
              />

              <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:col-span-7 lg:grid-cols-3">
                {otherCityTiles.slice(0, 6).map((item) => (
                  <CityDiscoveryCard key={item.id} city={item} variant="tile" />
                ))}
              </div>
            </div>

            {/* Nationwide Location Directory Strip */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4 shadow-subtle sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary-subtle text-slate-blue-700">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-foreground">
                    Searching beyond major metros?
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {panIndiaTotalCities && panIndiaTotalCities > 0
                      ? `Search ${panIndiaTotalCities.toLocaleString("en-IN")} cities & towns across all 28 States and 8 Union Territories of India.`
                      : "Browse all supported Indian states, union territories, districts, cities, and towns."}
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link href="/cities">
                  <span>Open Pan-India Directory</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dataset.items.map((locality) => (
              <Link
                key={locality.id}
                href={`/search?intent=buy&city=${encodeURIComponent(locality.city)}&locality=${encodeURIComponent(locality.locality)}`}
                className="group block rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-all duration-fast hover:-translate-y-0.5 hover:border-border-strong hover:shadow-architectural"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                      {locality.city}
                    </span>
                    {locality.pincode ? (
                      <span className="font-mono text-xs text-muted-foreground">
                        {locality.pincode}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-primary">
                    {locality.locality}
                  </h3>
                  <LocationDisplay location={locality} compact />
                </div>

                {typeof locality.activePropertyCount === "number" &&
                locality.activePropertyCount > 0 ? (
                  <div className="mt-3 border-t border-border pt-2.5 text-xs font-medium text-slate-blue-700 tabular-nums">
                    {locality.activePropertyCount}{" "}
                    {locality.activePropertyCount === 1
                      ? "active listing"
                      : "active listings"}
                  </div>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

export const CityDiscoverySection = PopularLocalitiesSection;

const PLATFORM_BENEFITS = [
  {
    number: "01",
    icon: Compass,
    title: "Organized property disclosures",
    description:
      "Review carpet area, built-up dimensions, floor position, facing direction, furnishing status, and possession timelines in one consistent architectural format.",
  },
  {
    number: "02",
    icon: Layers,
    title: "Compare options with Indian Rupee clarity",
    description:
      "Evaluate apartments, villas, independent homes, plots, and commercial workspaces with transparent Lakh/Crore and per-sq.ft. pricing.",
  },
  {
    number: "03",
    icon: MapPin,
    title: "Pan-India location-first exploration",
    description:
      "Browse major Indian metros alongside districts, cities, and towns across all 28 States and 8 Union Territories using canonical location hierarchies.",
  },
  {
    number: "04",
    icon: SlidersHorizontal,
    title: "Direct, uncluttered enquiry experience",
    description:
      "Inspect full specifications and send an enquiry directly on any published listing page without popups, dark patterns, or forced registration hoops.",
  },
] as const;

/**
 * SECTION 09: Why property25 — Editorial Numbered Composition (UI-10 Phase 17)
 * Replaces repetitive 4-icon marketing cards with an architectural split editorial story
 * anchored in real platform capabilities (zero fabricated statistics or claims).
 */
export function WhyChoosePlatformSection() {
  return (
    <section id="why-choose-platform" className="lsf-section-warm">
      <div className="container">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Editorial Thesis + Framed Architectural Detail */}
          <div className="space-y-6 lg:col-span-5">
            <SectionHeading
              eyebrow="Why property25"
              title="Engineered for clarity across every property search"
              description="property25 focuses on structured specifications, honest location hierarchies, and a calm browsing experience from initial discovery to direct enquiry."
            />

            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-architectural">
              <MarketplaceImage
                src="/images/hero/luxury-living-interior.jpg"
                alt="Sunlit contemporary living interior representing property25 architectural clarity"
                fallbackVariant="category"
                fallbackLabel="Architectural Clarity"
                aspectClassName="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="border-t border-border bg-surface px-5 py-3.5">
                <p className="text-xs font-medium leading-relaxed text-ink-slate">
                  Every public listing displays structured Indian measurements, available RERA details, and direct advertiser context — never fabricated metrics.
                </p>
              </div>
            </div>
          </div>

          {/* Right: 01-04 Editorial Hairline Numbered Pillars */}
          <div className="divide-y divide-border border-y border-border lg:col-span-7">
            {PLATFORM_BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.number}
                  className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-5 sm:py-7"
                >
                  <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                    <span className="font-display text-xl font-extrabold tracking-tight text-accent tabular-nums">
                      {benefit.number}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-primary shadow-subtle">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-foreground">
                      {benefit.title}
                    </h3>
                    <p className="text-sm leading-[1.7] text-ink-slate">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// Backward-compatible alias
export const TrustAndServicesSection = WhyChoosePlatformSection;

const PROPERTY_TOOL_CARDS = [
  {
    id: "emi-calculator",
    icon: Calculator,
    tag: "Loan Planning",
    title: "Home Loan EMI Calculator",
    description:
      "Estimate monthly installments, principal-to-interest split, and tenure impact before shortlisting.",
    href: "/resources/emi-calculator",
    ctaLabel: "Calculate EMI",
  },
  {
    id: "affordability-calculator",
    icon: Wallet,
    tag: "Budget Clarity",
    title: "Affordability Calculator",
    description:
      "Evaluate a comfortable property budget based on household income, existing obligations, and down payment.",
    href: "/resources/affordability-calculator",
    ctaLabel: "Check Budget",
  },
  {
    id: "area-converter",
    icon: LandPlot,
    tag: "Indian Units",
    title: "Land Area Converter",
    description:
      "Convert Indian measurements accurately across sq.ft., sq.yd., sq.m., acres, bigha, and guntha.",
    href: "/resources/area-converter",
    ctaLabel: "Convert Area",
  },
  {
    id: "rental-yield-calculator",
    icon: TrendingUp,
    tag: "Investment Yield",
    title: "Rental Yield Calculator",
    description:
      "Compare gross and net annual rental yields across residential flats and commercial offices.",
    href: "/resources/rental-yield-calculator",
    ctaLabel: "Estimate Yield",
  },
] as const;

export interface PropertyServicesSectionProps {
  eyebrow?: string;
  title?: string;
  description?: string;
}

export interface PropertyToolCardProps {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  tag: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
}

/**
 * Compact Reusable PropertyToolCard (Phase 09)
 * - Slate Blue iconography on crisp white architectural surface; never fabricates calculators.
 */
export function PropertyToolCard({
  icon: Icon,
  tag,
  title,
  description,
  href,
  ctaLabel,
}: PropertyToolCardProps) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-5 sm:p-6"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-secondary-subtle text-slate-blue-700 transition-colors duration-fast group-hover:border-primary/25 group-hover:bg-primary-subtle group-hover:text-primary">
        <Icon className="h-5 w-5" aria-hidden={true} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              {tag}
            </span>
            <ArrowUpRight
              className="h-4 w-4 text-slate-blue-700 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </div>
          <h3 className="font-display text-base font-bold text-foreground transition-colors duration-fast group-hover:text-primary sm:text-lg">
            {title}
          </h3>
          <p className="text-xs leading-relaxed text-ink-slate sm:text-sm">
            {description}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <span>{ctaLabel}</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}

/**
 * SECTION 11: Property Calculators & Tools — Editorial 2x2 Grid (Phase 09)
 * Links directly to genuinely working interactive calculators under `/resources/...`.
 */
export function PropertyServicesSection({
  eyebrow = "Planning Calculators",
  title = "Property Services",
  description = "Practical real estate calculators to plan loans, verify land measurements, and evaluate rental returns.",
}: PropertyServicesSectionProps = {}) {
  return (
    <section id="property-services" className="lsf-section-warm">
      <Container width="standard" className="space-y-7">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/resources">
                <span>All Property Tools</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
          {PROPERTY_TOOL_CARDS.map((tool) => (
            <PropertyToolCard
              key={tool.id}
              icon={tool.icon}
              tag={tool.tag}
              title={tool.title}
              description={tool.description}
              href={tool.href}
              ctaLabel={tool.ctaLabel}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

export interface GuidesAndInsightsSectionProps {
  articles?: readonly PublicEditorialArticleSummary[];
  eyebrow?: string;
  title?: string;
  description?: string;
}

function resolveArticleHref(article: PublicEditorialArticleSummary): string {
  if (article.contentType === "GUIDE") return `/guides/${article.slug}`;
  if (article.contentType === "HELP") return `/help/${article.slug}`;
  return `/blog/${article.slug}`;
}

/**
 * SECTION 12: Editorial Property Guides — Magazine Split Composition (UI-10 Phase 20)
 * - 1 large featured editorial lead story (`lg:col-span-7`) paired with stacked compact
 *   supporting reading cards (`lg:col-span-5`), strictly driven by real published CMS articles.
 */
export function GuidesAndInsightsSection({
  articles = [],
  eyebrow = "Editorial & Research",
  title = "Guides and Insights",
  description = "Practical buyer checklists, home loan strategies, and market guides published by the property25 editorial desk.",
}: GuidesAndInsightsSectionProps = {}) {
  const [leadArticle, ...supportingArticles] = articles;

  return (
    <section id="guides-and-insights" className="lsf-section-white">
      <div className="container space-y-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/guides">
                  <span>Guides</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/blog">
                  <span>All Articles</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          }
        />

        {leadArticle ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Large Featured Lead Guide */}
            <article className="lsf-card-interactive group flex flex-col justify-between overflow-hidden rounded-2xl lg:col-span-7">
              <div>
                <Link
                  href={resolveArticleHref(leadArticle)}
                  className="block overflow-hidden border-b border-border/80 bg-section"
                >
                  <MarketplaceImage
                    src={leadArticle.coverImageUrl ?? "/images/marketplace-hero.jpg"}
                    alt={leadArticle.coverImageAlt || leadArticle.title}
                    fallbackVariant="category"
                    fallbackLabel={leadArticle.category.name}
                    aspectClassName="aspect-[16/9]"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="transition-transform duration-slow ease-architectural group-hover:scale-[1.025]"
                  />
                </Link>

                <div className="space-y-3.5 p-6 sm:p-7">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]",
                        leadArticle.contentType === "GUIDE"
                          ? "bg-emerald-50 text-success"
                          : "bg-accent-subtle text-accent"
                      )}
                    >
                      {leadArticle.category.name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{leadArticle.readingTimeMinutes} min read</span>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{formatEditorialDate(leadArticle.publishedAt)}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-extrabold leading-snug tracking-[-0.02em] text-foreground transition-colors duration-fast group-hover:text-accent sm:text-2xl">
                    <Link href={resolveArticleHref(leadArticle)}>
                      {leadArticle.title}
                    </Link>
                  </h3>

                  <p className="line-clamp-3 text-sm leading-relaxed text-ink-slate">
                    {leadArticle.excerpt}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/70 bg-warm/50 px-6 py-4 text-xs sm:px-7">
                <span className="font-semibold text-primary">
                  property25 Editorial
                </span>
                <Link
                  href={resolveArticleHref(leadArticle)}
                  className="inline-flex items-center gap-1.5 font-semibold text-accent hover:text-accent-hover"
                >
                  <span>Read Full Guide</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </article>

            {/* Stacked Supporting Editorial Articles */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              {supportingArticles.map((article) => {
                const href = resolveArticleHref(article);
                const pubDate = formatEditorialDate(article.publishedAt);
                return (
                  <article
                    key={article.id}
                    className="lsf-card-interactive group flex flex-1 flex-col justify-between overflow-hidden rounded-2xl sm:flex-row lg:flex-row"
                  >
                    <Link
                      href={href}
                      className="block shrink-0 overflow-hidden bg-section sm:w-40 lg:w-44"
                    >
                      <MarketplaceImage
                        src={article.coverImageUrl ?? "/images/marketplace-hero.jpg"}
                        alt={article.coverImageAlt || article.title}
                        fallbackVariant="category"
                        fallbackLabel={article.category.name}
                        aspectClassName="aspect-[16/10] sm:h-full sm:aspect-auto"
                        sizes="(max-width: 640px) 100vw, 180px"
                        className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.04]"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                              article.contentType === "GUIDE"
                                ? "bg-emerald-50 text-success"
                                : "bg-accent-subtle text-accent"
                            )}
                          >
                            {article.category.name}
                          </span>
                          <span>{article.readingTimeMinutes} min</span>
                        </div>

                        <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-foreground transition-colors duration-fast group-hover:text-accent">
                          <Link href={href}>{article.title}</Link>
                        </h3>

                        <p className="line-clamp-2 text-xs leading-relaxed text-ink-slate">
                          {article.excerpt}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px]">
                        <span className="text-muted-foreground tabular-nums">{pubDate}</span>
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1 font-semibold text-accent hover:text-accent-hover"
                        >
                          <span>Read</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={BookOpen}
            badge="Editorial CMS Feed"
            title="No editorial articles or market guides are published yet"
            description="Published guides and market research articles appear here with author metadata and publication timestamps once published in the CMS."
          />
        )}
      </div>
    </section>
  );
}
