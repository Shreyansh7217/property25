import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, Layers, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { LocationDisplay } from "@/components/property/location-display";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ProjectSummary } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface ProjectCardProps {
  project: ProjectSummary;
  featuredSingle?: boolean;
  /** Set on the first card of a page, whose photo should load at once. */
  priority?: boolean;
}

/**
 * Property25 Architectural ProjectCard (Phase 08)
 * - Distinct development hierarchy: Clickable Elevation Photo -> Builder Eyebrow & Possession ->
 *   Project Name & Locality -> Ivory Structured Development Specs (Towers, Residences, RERA) ->
 *   Warm Ivory Starting Price Range & Burgundy Prime Explore Project CTA.
 * - Never fabricates developer claims, RERA numbers, or unit counts.
 */
export function ProjectCard({
  project,
  featuredSingle = false,
  priority = false,
}: ProjectCardProps) {
  const detailHref = `/projects/${encodeURIComponent(project.slug)}`;

  const hasRange = Boolean(project.priceRangeMin && project.priceRangeMax);
  const priceDisplay = hasRange
    ? `${formatIndianPrice(project.priceRangeMin!).compactFormatted} – ${formatIndianPrice(project.priceRangeMax!).compactFormatted}`
    : project.priceRangeMin
      ? `From ${formatIndianPrice(project.priceRangeMin).compactFormatted}`
      : "Price on Request";

  const hasProjectSpecs = Boolean(
    project.totalTowers || project.totalUnits || project.reraRegistrationNo
  );

  return (
    <Card
      data-component="project-card"
      className={cn(
        "group/card flex h-full overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-base ease-architectural hover:-translate-y-0.5 hover:border-border-strong hover:shadow-elevated motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        featuredSingle
          ? "flex-col lg:grid lg:grid-cols-12"
          : "flex-col justify-between"
      )}
    >
      {/* Clickable Architectural Elevation Photograph */}
      <div
        className={cn(
          "relative w-full shrink-0 overflow-hidden bg-surface-muted",
          featuredSingle
            ? "aspect-[16/10] lg:col-span-6 lg:aspect-auto lg:min-h-[320px]"
            : "aspect-[16/9]"
        )}
      >
        <Link
          href={detailHref}
          aria-label={`Explore ${project.name}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <MarketplaceImage
            src={project.coverImageUrl}
            alt={project.name}
            fallbackVariant="property"
            fallbackLabel="Project elevation media pending upload"
            aspectClassName="h-full w-full"
            sizes={
              featuredSingle
                ? "(max-width: 1024px) 100vw, 50vw"
                : "(max-width: 768px) 100vw, 50vw"
            }
            priority={priority}
          />
        </Link>

        {project.coverImageUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-foreground/55 via-foreground/15 to-transparent"
          />
        ) : null}

        {/* Single Restrained Overlay Priority Signal */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 flex items-center gap-1.5">
          {project.isFeatured ? (
            <Badge className="bg-primary text-xs font-semibold tracking-wide text-primary-foreground shadow-subtle">
              Featured Development
            </Badge>
          ) : project.reraRegistrationNo ? (
            <PropertyStatusBadge
              reraRegistrationNo={project.reraRegistrationNo}
              className="bg-surface/95 shadow-subtle backdrop-blur-sm"
            />
          ) : null}
        </div>
      </div>

      {/* Development Specification & Price Panel */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col justify-between",
          featuredSingle && "lg:col-span-6"
        )}
      >
        <CardHeader className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 truncate rounded-md border border-border/80 bg-secondary-subtle px-2.5 py-0.5 text-xs font-semibold text-slate-blue-700">
              <Building2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{project.builderName}</span>
            </span>

            {project.possessionStatus ? (
              <PropertyStatusBadge
                possessionStatus={project.possessionStatus}
                className="shrink-0 text-xs"
              />
            ) : null}
          </div>

          <div className="space-y-1.5">
            <CardTitle className="font-display text-lg font-extrabold leading-snug tracking-[-0.018em] text-foreground sm:text-xl">
              <Link
                href={detailHref}
                className="transition-colors duration-fast hover:text-primary focus-visible:outline-none focus-visible:underline"
              >
                {project.name}
              </Link>
            </CardTitle>
            <LocationDisplay location={project.location} compact />
          </div>

          {hasProjectSpecs ? (
            <dl className="rounded-xl border border-border/80 bg-warm/60 px-3.5 py-2.5 text-xs tabular-nums">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {project.totalTowers ? (
                  <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Building2
                      className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Towers</dt>
                    <dd className="font-semibold text-foreground">
                      {project.totalTowers}{" "}
                      {project.totalTowers === 1 ? "Tower" : "Towers"}
                    </dd>
                  </div>
                ) : null}

                {project.totalUnits ? (
                  <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Layers
                      className="h-3.5 w-3.5 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Residences</dt>
                    <dd className="font-semibold text-foreground">
                      {project.totalUnits.toLocaleString("en-IN")} Residences
                    </dd>
                  </div>
                ) : null}
              </div>

              {project.reraRegistrationNo ? (
                <div className="mt-2 flex items-center gap-1.5 border-t border-border/65 pt-1.5 text-xs font-medium text-slate-blue-700">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">RERA Registration</dt>
                  <dd className="truncate font-mono text-xs">
                    RERA: {project.reraRegistrationNo}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </CardHeader>

        {/* Warm Ivory Starting Price Strip & Primary Burgundy CTA */}
        <CardContent className="flex flex-wrap items-center justify-between gap-4 border-t border-border/80 bg-warm/80 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
              {hasRange ? "Price Range" : "Starting Price"}
            </span>
            <span className="lsf-price-figure font-display text-lg font-extrabold text-foreground tabular-nums">
              {priceDisplay}
            </span>
          </div>

          <Button asChild variant="primary" size="sm" className="shrink-0 gap-1.5 px-4">
            <Link href={detailHref}>
              <span>Explore Project</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </div>
    </Card>
  );
}
