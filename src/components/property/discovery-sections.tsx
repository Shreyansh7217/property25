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
}

function appendCityParam(href: string, selectedCity?: string): string {
  if (!selectedCity || selectedCity === "ALL_INDIA") return href;
  if (href.includes("city=")) return href;
  if (!href.startsWith("/properties") && !href.startsWith("/search")) return href;
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}city=${encodeURIComponent(selectedCity)}`;
}

/**
 * SECTION 02: Curated Property Category Mosaic (UI-10 Phase 09)
 * - Asymmetric architectural mosaic: 1 tall 2-column feature lead tile paired with crisp
 *   supporting landscape photography cards, synced to Homepage CMS (`CATEGORY_SHOWCASE`) & live taxonomy.
 */
export function ExploreByCategorySection({
  showcase,
  activeCategories,
  dbStatus,
  selectedCity,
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
          href: appendCityParam(`/properties?category=${encodeURIComponent(cat.slug)}`, selectedCity),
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

  const [leadCategory, ...supportingCategories] = cards;

  return (
    <section id="explore-categories" className="lsf-section-white">
      <div className="container space-y-8">
        <SectionHeading
          eyebrow={showcase?.eyebrow ?? "Browse by Property Type"}
          title={showcase?.heading ?? "Explore By Property Category"}
          description={
            showcase?.description ||
            "Discover apartments, independent homes, villas, plots, commercial offices, and co-living spaces tailored to your needs."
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
            {/* Lead Curated Architectural Tile */}
            <Link
              href={leadCategory.href}
              className="group relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-primary shadow-architectural transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:col-span-2 lg:col-span-5 lg:min-h-[390px]"
            >
              <div className="absolute inset-0">
                <MarketplaceImage
                  src={leadCategory.imageUrl}
                  alt={leadCategory.title}
                  fallbackVariant="category"
                  fallbackLabel={leadCategory.title}
                  aspectClassName="h-full w-full"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-overlay/90 via-overlay/35 to-transparent" />
              </div>

              <div className="relative flex items-center justify-between p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-surface/95 text-accent shadow-subtle backdrop-blur-sm">
                  <TaxonomyIcon name={leadCategory.iconName} className="h-4 w-4" />
                </span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-inverse/75 text-white backdrop-blur-md transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-accent">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="relative space-y-2 p-5 sm:p-6">
                <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Featured Asset Class
                </span>
                <h3 className="font-display text-2xl font-extrabold tracking-tight text-white">
                  {leadCategory.title}
                </h3>
                <p className="line-clamp-2 max-w-md text-xs leading-relaxed text-slate-200/95 sm:text-sm">
                  {leadCategory.subtitle}
                </p>
              </div>
            </Link>

            {/* Supporting Editorial Mosaic Grid */}
            <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3 lg:gap-4">
              {supportingCategories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  href={category.href}
                  className="lsf-card-interactive group flex flex-col justify-between overflow-hidden rounded-2xl"
                >
                  <div className="relative overflow-hidden border-b border-border/80 bg-section">
                    <MarketplaceImage
                      src={category.imageUrl}
                      alt={category.title}
                      fallbackVariant="category"
                      fallbackLabel={category.title}
                      aspectClassName="aspect-[16/10]"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      className="transition-transform duration-slow ease-architectural group-hover:scale-[1.035]"
                    />
                    <div className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-white/40 bg-surface/95 text-accent shadow-subtle backdrop-blur-sm">
                      <TaxonomyIcon name={category.iconName} className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-[15px] font-bold text-foreground transition-colors duration-fast group-hover:text-accent">
                          {category.title}
                        </h3>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink-slate">
                        {category.subtitle}
                      </p>
                    </div>
                  </div>
                </Link>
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
      </div>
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
      <div className="container space-y-8">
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
      </div>
    </section>
  );
}

export interface PopularLocalitiesSectionProps {
  dataset: DiscoveryDatasetResult<LocationSummary>;
  showcase?: ResolvedHomepageShowcases["locationShowcase"];
  popularCities?: readonly PublicCityOrRegionDto[];
  cityListingCounts?: Readonly<Record<string, number>>;
  panIndiaTotalCities?: number;
}

function getCityListingBadge(
  cityNameOrSlug: string,
  counts?: Readonly<Record<string, number>>
): string | null {
  if (!counts) return null;
  const key = cityNameOrSlug.trim().toLowerCase();
  const count = counts[key];
  if (typeof count === "number" && count > 0) {
    return `${count} ${count === 1 ? "Active Listing" : "Active Listings"}`;
  }
  return null;
}

interface NormalizedCityTile {
  id: string;
  title: string;
  subtitleTag: string;
  supportingText: string;
  href: string;
  imageUrl: string | null;
  countBadge: string | null;
}

/**
 * SECTION 04: Signature Explore India Cities Bento Mosaic (UI-10 Phase 12)
 * - Editorial architectural bento: 1 dramatic featured metro skyline tile paired with 6
 *   supporting city photography tiles, real listing count badges (never fabricated),
 *   and a Pan-India directory strip linking to all imported Indian States, UTs, Districts & Towns.
 */
export function PopularLocalitiesSection({
  dataset,
  showcase,
  popularCities,
  cityListingCounts,
  panIndiaTotalCities,
}: PopularLocalitiesSectionProps) {
  if (showcase && !showcase.isEnabled) {
    return null;
  }

  const hasCmsCities = Boolean(showcase && showcase.cards.length > 0);
  const hasDbCities = Boolean(
    !hasCmsCities && popularCities && popularCities.length > 0
  );

  const cityTiles: NormalizedCityTile[] = hasCmsCities
    ? showcase!.cards.map((item) => ({
        id: item.id,
        title: item.title,
        subtitleTag: item.subtitleTag,
        supportingText: item.supportingText,
        href: item.href,
        imageUrl: resolveCityImage(item.targetSlug || item.title, item.imageUrl),
        countBadge:
          getCityListingBadge(item.title, cityListingCounts) ??
          getCityListingBadge(item.targetSlug, cityListingCounts),
      }))
    : hasDbCities
      ? popularCities!.slice(0, 7).map((item) => ({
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
          imageUrl: resolveCityImage(item.slug || item.name, null),
          countBadge:
            getCityListingBadge(item.name, cityListingCounts) ??
            getCityListingBadge(item.slug, cityListingCounts),
        }))
      : dataset.items.length === 0
        ? POPULAR_CITY_LOCATIONS.slice(0, 7).map((item) => ({
            id: item.city,
            title: item.city,
            subtitleTag: item.state,
            supportingText: item.corridorSummary,
            href: item.href,
            imageUrl: resolveCityImage(item.city, null),
            countBadge: getCityListingBadge(item.city, cityListingCounts),
          }))
        : [];

  const [leadCity, ...otherCityTiles] = cityTiles;

  return (
    <section id="popular-locations" className="lsf-section-slate">
      <div className="container space-y-8">
        <SectionHeading
          eyebrow={showcase?.eyebrow ?? "Explore India's Markets"}
          title={showcase?.heading ?? "Explore Popular Locations"}
          description={
            showcase?.description ||
            "Browse major metropolitan hubs and search across every imported Indian state, union territory, district, city, and town."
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
              {/* Featured Lead City Skyline Card */}
              <Link
                href={leadCity.href}
                className="group relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-primary shadow-architectural transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:col-span-5 lg:min-h-[410px]"
              >
                <div className="absolute inset-0">
                  <MarketplaceImage
                    src={leadCity.imageUrl}
                    alt={leadCity.title}
                    fallbackVariant="city"
                    fallbackLabel={leadCity.title}
                    aspectClassName="h-full w-full"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-overlay/90 via-overlay/45 to-transparent" />
                </div>

                <div className="relative flex items-center justify-between p-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-inverse/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-subtle backdrop-blur-md">
                    <MapPin className="h-3 w-3 text-inverse-foreground" aria-hidden="true" />
                    <span>{leadCity.subtitleTag}</span>
                  </span>
                  {leadCity.countBadge ? (
                    <span className="rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-subtle tabular-nums">
                      {leadCity.countBadge}
                    </span>
                  ) : null}
                </div>

                <div className="relative space-y-2 p-5 sm:p-6">
                  <h3 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {leadCity.title}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-200/95 sm:text-sm">
                    {leadCity.supportingText}
                  </p>
                  <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-inverse-foreground/90 transition-colors group-hover:text-white">
                    <span>Explore {leadCity.title}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>

              {/* Supporting City Photo Mosaic */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
                {otherCityTiles.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="group relative flex min-h-[195px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-primary shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:shadow-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <div className="absolute inset-0">
                      <MarketplaceImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackVariant="city"
                        fallbackLabel={item.title}
                        aspectClassName="h-full w-full"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 22vw"
                        className="h-full w-full transition-transform duration-slow ease-architectural group-hover:scale-[1.04]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-overlay/90 via-overlay/30 to-transparent" />
                    </div>

                    <div className="relative flex justify-end p-3">
                      {item.countBadge ? (
                        <span className="rounded-full bg-surface/95 px-2.5 py-0.5 text-[10px] font-semibold text-primary shadow-subtle tabular-nums">
                          {item.countBadge}
                        </span>
                      ) : null}
                    </div>

                    <div className="relative flex items-end justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <span className="block truncate text-[10px] font-bold uppercase tracking-[0.14em] text-inverse-foreground/90">
                          {item.subtitleTag}
                        </span>
                        <h3 className="truncate font-display text-lg font-bold text-white">
                          {item.title}
                        </h3>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-white/80 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Nationwide Location Directory Strip */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-4 shadow-subtle sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-primary">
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
                className="lsf-card-interactive group block p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {locality.city}
                    </span>
                    {locality.pincode ? (
                      <span className="font-mono text-xs text-muted-foreground">
                        {locality.pincode}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground group-hover:text-accent">
                    {locality.locality}
                  </h3>
                  <LocationDisplay location={locality} compact />
                </div>

                {typeof locality.activePropertyCount === "number" &&
                locality.activePropertyCount > 0 ? (
                  <div className="mt-3 border-t border-border pt-2.5 text-xs text-muted-foreground">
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
      </div>
    </section>
  );
}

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

/**
 * SECTION 11: Property Calculators & Tools — Editorial 2x2 Architectural Grid (UI-10 Phase 19)
 * Links directly to genuinely working interactive calculators under `/resources/...`.
 */
export function PropertyServicesSection({
  eyebrow = "Planning Calculators",
  title = "Property Services",
  description = "Practical real estate calculators to plan loans, verify land measurements, and evaluate rental returns.",
}: PropertyServicesSectionProps = {}) {
  return (
    <section id="property-services" className="lsf-section-slate">
      <div className="container space-y-8">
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
          {PROPERTY_TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.id}
                href={tool.href}
                className="lsf-card-interactive group flex items-start gap-4 rounded-2xl p-5 sm:gap-5 sm:p-6"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-section text-accent transition-colors duration-fast group-hover:border-accent/30 group-hover:bg-accent-subtle">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        {tool.tag}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-muted-foreground transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-base font-bold text-foreground transition-colors duration-fast group-hover:text-accent sm:text-lg">
                      {tool.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-ink-slate sm:text-sm">
                      {tool.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <span>{tool.ctaLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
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
