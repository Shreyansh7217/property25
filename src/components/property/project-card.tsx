import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Building2, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import { LocationDisplay } from "@/components/property/location-display";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ProjectSummary } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface ProjectCardProps {
  project: ProjectSummary;
  featuredSingle?: boolean;
}

/**
 * Reusable ProjectCard Component (UI-01)
 * - Displays architectural elevation media, developer name, RERA & possession badges,
 *   location, starting price range, tower/unit metadata where available, and Explore CTA.
 */
export function ProjectCard({
  project,
  featuredSingle = false,
}: ProjectCardProps) {
  const detailHref = `/projects/${encodeURIComponent(project.slug)}`;

  const priceDisplay =
    project.priceRangeMin && project.priceRangeMax
      ? `${formatIndianPrice(project.priceRangeMin).compactFormatted} – ${formatIndianPrice(project.priceRangeMax).compactFormatted}`
      : project.priceRangeMin
        ? `From ${formatIndianPrice(project.priceRangeMin).compactFormatted}`
        : "Price on Request";

  return (
    <Card
      className={cn(
        "group flex overflow-hidden rounded-xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-elevated",
        featuredSingle
          ? "flex-col lg:grid lg:grid-cols-12"
          : "flex-col justify-between"
      )}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden bg-section",
          featuredSingle
            ? "aspect-[16/10] lg:col-span-6 lg:aspect-auto lg:min-h-[300px]"
            : "aspect-[16/9]"
        )}
      >
        {project.coverImageUrl ? (
          project.coverImageUrl.startsWith("/images/") ? (
            <Image
              src={project.coverImageUrl}
              alt={project.name}
              fill
              sizes={
                featuredSingle
                  ? "(max-width: 1024px) 100vw, 50vw"
                  : "(max-width: 768px) 100vw, 50vw"
              }
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.coverImageUrl}
              alt={project.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )
        ) : (
          <MediaFallbackSurface
            variant="property"
            label="Project elevation media pending upload"
          />
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/55 to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
          {project.isFeatured ? (
            <Badge className="bg-primary/95 text-[10px] font-semibold text-white shadow-subtle">
              Featured Development
            </Badge>
          ) : null}
          <PropertyStatusBadge
            reraRegistrationNo={project.reraRegistrationNo}
            possessionStatus={project.possessionStatus}
          />
        </div>
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col justify-between",
          featuredSingle && "lg:col-span-6"
        )}
      >
        <CardHeader className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              variant="secondary"
              className="border border-border bg-section text-[11px] font-semibold text-primary"
            >
              {project.builderName}
            </Badge>
            {project.possessionStatus ? (
              <PropertyStatusBadge possessionStatus={project.possessionStatus} />
            ) : null}
          </div>

          <div className="space-y-1.5">
            <CardTitle className="font-display text-xl font-bold text-primary sm:text-2xl">
              <Link
                href={detailHref}
                className="transition-colors hover:text-accent"
              >
                {project.name}
              </Link>
            </CardTitle>
            <LocationDisplay location={project.location} />
          </div>

          {(project.totalTowers || project.totalUnits || project.reraRegistrationNo) ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
              {project.totalTowers ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {project.totalTowers}{" "}
                    {project.totalTowers === 1 ? "Tower" : "Towers"}
                  </span>
                </span>
              ) : null}
              {project.totalUnits ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>{project.totalUnits.toLocaleString("en-IN")} Residences</span>
                </span>
              ) : null}
              {project.reraRegistrationNo ? (
                <span className="font-mono text-[11px] text-muted-foreground">
                  RERA: {project.reraRegistrationNo}
                </span>
              ) : null}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E7E2D8] bg-warm/65 px-5 py-4 sm:px-6">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Starting Price
            </span>
            <span className="lsf-price-figure text-lg">
              {priceDisplay}
            </span>
          </div>

          <Button asChild variant="accent" size="sm" className="gap-1.5 px-4">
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
