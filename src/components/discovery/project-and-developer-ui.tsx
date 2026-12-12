"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import { LocationDisplay } from "@/components/property/location-display";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { BUY_BUDGET_BRACKETS, POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { ProjectSummary, PropertySummary } from "@/types";

export interface DiscoveryDeveloperItem {
  id: string;
  slug: string;
  name: string;
  headquartersCity: string | null;
  reraRegistrationNo: string | null;
  logoUrl: string | null;
  description: string | null;
  publishedProjectCount: number;
  cities: readonly string[];
  projectsHref: string;
  profileHref?: string;
  websiteUrl?: string | null;
  establishedYear?: number | null;
}

export interface ProjectConfigurationRow {
  id: string;
  label: string;
  areaLabel: string | null;
  priceLabel: string;
  propertyHref?: string;
}

/**
 * Reusable Society Card Primitive (UI-04 Section 22)
 * Ready for future Society Directory integration when dedicated society records are modeled.
 */
export interface SocietyCardItem {
  id: string;
  name: string;
  locality: string;
  city: string;
  coverImageUrl?: string | null;
  resaleCount?: number | null;
  rentalCount?: number | null;
  href: string;
}

export function SocietyCard({ society }: { society: SocietyCardItem }) {
  return (
    <Link
      href={society.href}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-section">
        {society.coverImageUrl ? (
          <Image
            src={society.coverImageUrl}
            alt={society.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <MediaFallbackSurface variant="property" label={society.name} />
        )}
      </div>
      <div className="space-y-2 p-4">
        <div>
          <h3 className="font-display text-base font-bold text-foreground group-hover:text-accent">
            {society.name}
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>
              {society.locality}, {society.city}
            </span>
          </p>
        </div>
        {(society.resaleCount || society.rentalCount) ? (
          <div className="flex flex-wrap gap-2 border-t border-border/70 pt-2.5 text-[11px] font-medium text-muted-foreground">
            {society.resaleCount ? <span>{society.resaleCount} resale</span> : null}
            {society.rentalCount ? <span>{society.rentalCount} rentals</span> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}

function formatProjectPriceRange(project: ProjectSummary): string {
  if (project.priceRangeMin && project.priceRangeMax) {
    return `${formatIndianPrice(project.priceRangeMin).compactFormatted} – ${formatIndianPrice(project.priceRangeMax).compactFormatted}`;
  }
  if (project.priceRangeMin) {
    return `From ${formatIndianPrice(project.priceRangeMin).compactFormatted}`;
  }
  return "Price on Request";
}

function formatPossessionMonthYear(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

/**
 * Wide Desktop / Responsive Project List Card (Image Left | Details Center | Pricing & CTA Right)
 */
export function ProjectListCard({
  project,
  linkedListingCount,
}: {
  project: ProjectSummary;
  linkedListingCount?: number;
}) {
  const detailHref = `/projects/${encodeURIComponent(project.slug)}`;
  const priceDisplay = formatProjectPriceRange(project);
  const possessionLabel = formatPossessionMonthYear(project.possessionDate);

  return (
    <article className="group grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:border-slate-300 hover:shadow-elevated lg:grid-cols-12">
      {/* Left Image */}
      <Link
        href={detailHref}
        className="relative aspect-[16/10] w-full overflow-hidden bg-section lg:col-span-4 lg:aspect-auto lg:min-h-[250px]"
      >
        {project.coverImageUrl ? (
          project.coverImageUrl.startsWith("/images/") ? (
            <Image
              src={project.coverImageUrl}
              alt={project.name}
              fill
              sizes="(max-width: 1024px) 100vw, 35vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.coverImageUrl}
              alt={project.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )
        ) : (
          <MediaFallbackSurface
            variant="property"
            label="Project elevation media pending upload"
          />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {project.isFeatured ? (
            <Badge className="bg-primary/95 text-[10px] font-semibold text-white">
              Featured Project
            </Badge>
          ) : null}
          <PropertyStatusBadge
            reraRegistrationNo={project.reraRegistrationNo}
            possessionStatus={project.possessionStatus}
          />
        </div>
      </Link>

      {/* Center Details */}
      <div className="flex flex-col justify-between gap-4 p-5 lg:col-span-5 lg:p-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {project.builderSlug ? (
              <Link
                href={`/developers/${encodeURIComponent(project.builderSlug)}`}
                className="inline-flex items-center rounded-full border border-border bg-section px-2.5 py-0.5 text-[11px] font-semibold text-primary transition hover:border-accent/40 hover:text-accent"
              >
                {project.builderName}
              </Link>
            ) : (
              <Badge
                variant="secondary"
                className="border border-border bg-section text-[11px] font-semibold text-primary"
              >
                {project.builderName}
              </Badge>
            )}
            {project.isVerified ? (
              <Badge variant="success" className="gap-1 text-[10px]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>Verified Development</span>
              </Badge>
            ) : null}
          </div>

          <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
            <Link href={detailHref} className="transition-colors hover:text-accent">
              {project.name}
            </Link>
          </h3>

          <LocationDisplay location={project.location} />

          {project.bhkConfigs && project.bhkConfigs.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {project.bhkConfigs.map((b) => (
                <Badge
                  key={b}
                  variant="outline"
                  className="bg-section/60 text-[10px] font-semibold text-primary"
                >
                  {b} BHK
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
            {project.totalTowers ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>
                  {project.totalTowers} {project.totalTowers === 1 ? "Tower" : "Towers"}
                </span>
              </span>
            ) : null}
            {project.totalUnits ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{project.totalUnits.toLocaleString("en-IN")} Units</span>
              </span>
            ) : null}
            {possessionLabel ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Possession: {possessionLabel}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
          {project.reraRegistrationNo ? (
            <span className="font-mono">RERA: {project.reraRegistrationNo}</span>
          ) : null}
          {typeof linkedListingCount === "number" && linkedListingCount > 0 ? (
            <span className="font-semibold text-accent">
              {linkedListingCount} active {linkedListingCount === 1 ? "listing" : "listings"} available
            </span>
          ) : null}
        </div>
      </div>

      {/* Right Pricing & Action */}
      <div className="flex flex-col justify-between gap-4 border-t border-border/80 bg-section/60 p-5 lg:col-span-3 lg:border-l lg:border-t-0 lg:p-6">
        <div className="space-y-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Price Range
          </span>
          <p className="font-display text-xl font-bold text-primary">{priceDisplay}</p>
          {project.possessionStatus ? (
            <div className="pt-1.5">
              <PropertyStatusBadge possessionStatus={project.possessionStatus} />
            </div>
          ) : null}
        </div>

        <div className="space-y-2">
          <Button asChild variant="accent" size="sm" className="w-full gap-1.5 font-semibold">
            <Link href={detailHref}>
              <span>View Project</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="w-full bg-surface text-xs">
            <Link
              href={`/search?intent=buy&city=${encodeURIComponent(project.location.city)}&locality=${encodeURIComponent(project.location.locality)}`}
            >
              Browse {project.location.locality}
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/**
 * Compact Grid Project Card
 */
export function ProjectGridCard({
  project,
  linkedListingCount,
}: {
  project: ProjectSummary;
  linkedListingCount?: number;
}) {
  const detailHref = `/projects/${encodeURIComponent(project.slug)}`;
  const priceDisplay = formatProjectPriceRange(project);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-elevated">
      <Link
        href={detailHref}
        className="relative aspect-[16/9] w-full overflow-hidden bg-section"
      >
        {project.coverImageUrl ? (
          project.coverImageUrl.startsWith("/images/") ? (
            <Image
              src={project.coverImageUrl}
              alt={project.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.coverImageUrl}
              alt={project.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )
        ) : (
          <MediaFallbackSurface variant="property" label={project.name} />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <PropertyStatusBadge
            reraRegistrationNo={project.reraRegistrationNo}
            possessionStatus={project.possessionStatus}
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between">
        <div className="space-y-2.5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {project.builderSlug ? (
              <Link
                href={`/developers/${encodeURIComponent(project.builderSlug)}`}
                className="inline-flex items-center rounded-full border border-border bg-section px-2.5 py-0.5 text-[11px] font-semibold text-primary transition hover:border-accent/40 hover:text-accent"
              >
                {project.builderName}
              </Link>
            ) : (
              <Badge variant="secondary" className="border border-border bg-section text-[11px] font-semibold text-primary">
                {project.builderName}
              </Badge>
            )}
            {project.possessionStatus ? (
              <PropertyStatusBadge possessionStatus={project.possessionStatus} />
            ) : null}
          </div>
          <h3 className="font-display text-lg font-bold text-foreground">
            <Link href={detailHref} className="transition-colors hover:text-accent">
              {project.name}
            </Link>
          </h3>
          <LocationDisplay location={project.location} />
          {(project.bhkConfigs?.length || linkedListingCount) ? (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
              {project.bhkConfigs && project.bhkConfigs.length > 0 ? (
                <span className="font-semibold text-primary">
                  {project.bhkConfigs.map((b) => `${b} BHK`).join(", ")}
                </span>
              ) : null}
              {typeof linkedListingCount === "number" && linkedListingCount > 0 ? (
                <span className="font-semibold text-accent">
                  {linkedListingCount} active {linkedListingCount === 1 ? "listing" : "listings"}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/80 bg-section/60 px-5 py-3.5">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Starting Price
            </span>
            <span className="font-display text-base font-bold text-primary">
              {priceDisplay}
            </span>
          </div>
          <Button asChild variant="accent" size="sm" className="gap-1 text-xs font-semibold">
            <Link href={detailHref}>
              <span>View Project</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/**
 * Keyboard-Accessible Featured Project Carousel (No Autoplay)
 */
export function FeaturedProjectCarousel({
  projects,
}: {
  projects: readonly ProjectSummary[];
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  if (projects.length === 0) return null;

  const safeIndex = Math.min(activeIndex, projects.length - 1);
  const current = projects[safeIndex]!;

  return (
    <div className="space-y-3" aria-label="Featured projects showcase">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Featured Project {projects.length > 1 ? `${safeIndex + 1} of ${projects.length}` : "Spotlight"}
        </p>
        {projects.length > 1 ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Previous featured project"
              onClick={() =>
                setActiveIndex((prev) => (prev === 0 ? projects.length - 1 : prev - 1))
              }
              className="h-8 w-8 bg-surface"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Next featured project"
              onClick={() =>
                setActiveIndex((prev) => (prev === projects.length - 1 ? 0 : prev + 1))
              }
              className="h-8 w-8 bg-surface"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>

      <ProjectListCard project={current} />
    </div>
  );
}

/**
 * Project Configurations Table (Derived strictly from real linked properties/units)
 */
export function ProjectConfigurationPreview({
  properties,
}: {
  properties: readonly PropertySummary[];
}) {
  const rows: ProjectConfigurationRow[] = React.useMemo(() => {
    return properties.map((prop) => {
      const configLabel = prop.bedrooms
        ? `${prop.bedrooms} BHK ${prop.propertyType.replaceAll("_", " ")}`
        : prop.propertyType.replaceAll("_", " ");
      const areaSqft = prop.carpetAreaSqft ?? prop.plotAreaSqft ?? prop.builtUpAreaSqft;
      return {
        id: prop.id,
        label: configLabel,
        areaLabel: areaSqft ? formatAreaSqft(areaSqft) : null,
        priceLabel: formatIndianPrice(prop.price).compactFormatted,
        propertyHref: `/property/${encodeURIComponent(prop.slug)}`,
      };
    });
  }, [properties]);

  if (rows.length === 0) return null;

  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardContent className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
            Available Configurations &amp; Published Units
          </h2>
          <Badge variant="secondary" className="text-xs font-semibold">
            {rows.length} Active
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="pb-2.5 pr-4">Configuration</th>
                <th className="pb-2.5 pr-4">Recorded Area</th>
                <th className="pb-2.5 pr-4">Quoted Price</th>
                <th className="pb-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-section/50">
                  <td className="py-3 pr-4 font-semibold text-primary">{row.label}</td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {row.areaLabel ?? "On request"}
                  </td>
                  <td className="py-3 pr-4 font-display font-bold text-primary">
                    {row.priceLabel}
                  </td>
                  <td className="py-3 text-right">
                    {row.propertyHref ? (
                      <Link
                        href={row.propertyHref}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                      >
                        <span>View Unit</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * URL-Synced Project Filter Bar for `/projects`
 */
export function ProjectFilterBar({
  cities,
  initialCity = "",
  initialQuery = "",
  initialPossession = "",
  initialMaxBudget = "",
}: {
  cities: readonly string[];
  initialCity?: string;
  initialQuery?: string;
  initialPossession?: string;
  initialMaxBudget?: string;
}) {
  const router = useRouter();
  const [city, setCity] = React.useState(initialCity);
  const [q, setQ] = React.useState(initialQuery);
  const [possession, setPossession] = React.useState(initialPossession);
  const [maxBudget, setMaxBudget] = React.useState(initialMaxBudget);

  const hasFilters = Boolean(city || q || possession || maxBudget);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (q.trim()) params.set("q", q.trim());
    if (possession) params.set("status", possession);
    if (maxBudget) params.set("maxPrice", maxBudget);
    const qs = params.toString();
    router.push(qs ? `/projects?${qs}` : "/projects");
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Filter new projects"
      className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <label
            htmlFor="project-filter-city"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            City
          </label>
          <select
            id="project-filter-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="project-filter-query"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Project, Locality or Developer
          </label>
          <input
            id="project-filter-query"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g., Whitefield, Horizon Greens..."
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary placeholder:text-muted-foreground focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="project-filter-status"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Possession
          </label>
          <select
            id="project-filter-status"
            value={possession}
            onChange={(e) => setPossession(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
          >
            <option value="">Any Status</option>
            {POSSESSION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="project-filter-budget"
            className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            Max Budget
          </label>
          <select
            id="project-filter-budget"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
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

        <div className="flex items-end gap-2 lg:col-span-2">
          <Button type="submit" variant="accent" className="h-11 flex-1 gap-1.5 rounded-xl font-semibold">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              aria-label="Reset project filters"
              onClick={() => {
                setCity("");
                setQ("");
                setPossession("");
                setMaxBudget("");
                router.push("/projects");
              }}
              className="h-11 w-11 shrink-0 rounded-xl p-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

/**
 * Verified Developer / Builder Card (Zero invented ratings, awards, or years of experience)
 */
export function DeveloperCard({
  developer,
}: {
  developer: DiscoveryDeveloperItem;
}) {
  const profileHref = developer.profileHref ?? `/developers/${encodeURIComponent(developer.slug)}`;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition-all hover:border-slate-300 hover:shadow-card">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {developer.logoUrl ? (
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border bg-section">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={developer.logoUrl}
                  alt={developer.name}
                  className="h-full w-full object-contain p-1"
                />
              </div>
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/5 font-display text-base font-bold text-primary">
                {developer.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-bold text-foreground">
                {developer.slug ? (
                  <Link href={profileHref} className="transition-colors hover:text-accent">
                    {developer.name}
                  </Link>
                ) : (
                  developer.name
                )}
              </h3>
              {developer.headquartersCity || developer.establishedYear ? (
                <p className="text-xs text-muted-foreground">
                  {[
                    developer.headquartersCity
                      ? `Operating Base: ${developer.headquartersCity}`
                      : null,
                    developer.establishedYear
                      ? `Est. ${developer.establishedYear}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </div>
          </div>
          <Badge variant="success" className="shrink-0 gap-1 text-[10px]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            <span>Verified</span>
          </Badge>
        </div>

        {developer.description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {developer.description}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="font-semibold text-primary">
            {developer.publishedProjectCount}{" "}
            {developer.publishedProjectCount === 1 ? "Published Project" : "Published Projects"}
          </span>
          {developer.reraRegistrationNo ? (
            <span className="font-mono text-[11px]">RERA: {developer.reraRegistrationNo}</span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="truncate text-xs text-muted-foreground">
          {developer.cities.length > 0 ? developer.cities.join(", ") : developer.headquartersCity ?? "India"}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          {developer.slug ? (
            <Link
              href={profileHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-accent hover:underline"
            >
              <span>Developer Profile</span>
            </Link>
          ) : null}
          <Link
            href={developer.projectsHref}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>View Projects</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DeveloperDirectory({
  developers,
  showDirectoryLink = true,
}: {
  developers: readonly DiscoveryDeveloperItem[];
  showDirectoryLink?: boolean;
}) {
  if (developers.length === 0) return null;

  return (
    <section aria-labelledby="verified-developers-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="verified-developers-heading"
            className="font-display text-xl font-bold tracking-tight text-foreground"
          >
            Verified Builders &amp; Developers
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Verified developer organizations with active published projects on property25.
          </p>
        </div>
        {showDirectoryLink ? (
          <Link
            href="/developers"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>All Verified Developers</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {developers.map((dev) => (
          <DeveloperCard key={dev.id} developer={dev} />
        ))}
      </div>
    </section>
  );
}
