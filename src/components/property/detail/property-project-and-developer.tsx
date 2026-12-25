import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shouldUseUnoptimizedImage } from "@/lib/media/media-utils";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";

const PROJECT_POSSESSION_LABELS: Record<string, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

function formatMonthYear(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
  }).format(date);
}

export interface PropertyProjectOverviewProps {
  property: PropertyDetailDto;
}

/**
 * Dedicated "About the Project" architectural information block.
 * Renders strictly when the listing belongs to an actual recorded project, displaying
 * only genuinely populated fields and linking directly to `/projects/[slug]`.
 */
export function PropertyProjectOverview({ property }: PropertyProjectOverviewProps) {
  const { project, location } = property;
  if (!project) return null;

  const possessionLabel =
    PROJECT_POSSESSION_LABELS[project.possessionStatus] ?? project.possessionStatus;
  const launchFormatted = formatMonthYear(project.launchDate);
  const possessionFormatted = formatMonthYear(project.possessionDate);

  const priceRangeText =
    project.priceRangeMin && project.priceRangeMax
      ? `${formatIndianPrice(project.priceRangeMin).compactFormatted} – ${formatIndianPrice(project.priceRangeMax).compactFormatted}`
      : project.priceRangeMin
        ? `From ${formatIndianPrice(project.priceRangeMin).compactFormatted}`
        : null;

  const bhkText =
    project.bhkConfigs && project.bhkConfigs.length > 0
      ? `${project.bhkConfigs.join(", ")} BHK`
      : null;

  const projectFacts: Array<{ label: string; value: string }> = [
    { label: "Project Status", value: possessionLabel },
  ];
  if (project.totalTowers && project.totalTowers > 0) {
    projectFacts.push({
      label: "Total Towers",
      value: `${project.totalTowers} ${project.totalTowers === 1 ? "Tower" : "Towers"}`,
    });
  }
  if (project.totalUnits && project.totalUnits > 0) {
    projectFacts.push({
      label: "Total Units",
      value: project.totalUnits.toLocaleString("en-IN"),
    });
  }
  if (project.totalAreaAcres && project.totalAreaAcres > 0) {
    projectFacts.push({
      label: "Project Area",
      value: `${project.totalAreaAcres} Acres`,
    });
  }
  if (bhkText) {
    projectFacts.push({ label: "Configurations", value: bhkText });
  }
  if (launchFormatted) {
    projectFacts.push({ label: "Launch Date", value: launchFormatted });
  }
  if (possessionFormatted) {
    projectFacts.push({ label: "Possession Target", value: possessionFormatted });
  }
  if (priceRangeText) {
    projectFacts.push({ label: "Project Price Range", value: priceRangeText });
  }

  return (
    <section
      id="project"
      aria-labelledby="project-heading"
      data-testid="property-project-overview"
      className="scroll-mt-32 space-y-5 border-t border-border pt-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-blue-700">
            Associated Development
          </p>
          <h2
            id="project-heading"
            className="font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
          >
            About the Project
          </h2>
        </div>

        {project.slug ? (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
          >
            <Link href={`/projects/${encodeURIComponent(project.slug)}`}>
              <span>View Project Details</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-border/85 bg-warm/35 p-4 sm:p-5">
        <div
          className={
            project.coverImageUrl
              ? "grid grid-cols-1 gap-5 md:grid-cols-[240px_minmax(0,1fr)]"
              : "space-y-4"
          }
        >
          {project.coverImageUrl ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-surface">
              <Image
                src={project.coverImageUrl}
                alt={`${project.name} development overview`}
                fill
                sizes="(max-width: 768px) 100vw, 240px"
                unoptimized={shouldUseUnoptimizedImage(project.coverImageUrl)}
                className="object-cover"
              />
            </div>
          ) : null}

          <div className="min-w-0 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {project.name}
                </h3>
                {project.isVerified ? (
                  <Badge variant="success" className="gap-1 text-[10.5px]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>Reviewed Project</span>
                  </Badge>
                ) : null}
              </div>

              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>
                    {[location.locality, location.city].filter(Boolean).join(", ")}
                  </span>
                </span>
                {project.developerName ? (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>By {project.developerName}</span>
                  </span>
                ) : null}
              </p>

              {project.description?.trim() ? (
                <p className="max-w-[65ch] text-xs leading-relaxed text-ink-slate sm:text-[13.5px]">
                  {project.description.trim().slice(0, 260)}
                  {project.description.trim().length > 260 ? "..." : ""}
                </p>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-border/75 pt-3.5 sm:grid-cols-3">
              {projectFacts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-[11px] font-medium text-slate-blue-700">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {project.reraRegistrationNo ? (
              <p className="border-t border-border/70 pt-3 text-xs text-muted-foreground">
                <span className="font-semibold text-slate-blue-700">
                  Project RERA ID:{" "}
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {project.reraRegistrationNo}
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <PropertyDeveloperInformation property={property} />
    </section>
  );
}

/**
 * Truthful Developer / Builder Identity block.
 * Displays strictly verified source fields from `project.developer*` or an actual
 * `BUILDER` advertiser organization — never fabricates project counts, years, or ratings.
 */
export function PropertyDeveloperInformation({
  property,
}: {
  property: PropertyDetailDto;
}) {
  const { project, advertiser } = property;

  const developerName =
    project?.developerName?.trim() ||
    (advertiser.roleType === "BUILDER"
      ? (advertiser.organizationName?.trim() || advertiser.displayName?.trim() || null)
      : null);

  if (!developerName) return null;

  const developerSlug =
    project?.developerSlug ??
    (advertiser.roleType === "BUILDER" ? advertiser.organizationSlug ?? null : null);
  const logoUrl =
    project?.developerLogoUrl ??
    (advertiser.roleType === "BUILDER" ? advertiser.logoUrl ?? null : null);
  const headquartersCity =
    project?.developerHeadquartersCity ??
    (advertiser.roleType === "BUILDER" ? advertiser.headquartersCity ?? null : null);
  const establishedYear =
    project?.developerEstablishedYear ??
    (advertiser.roleType === "BUILDER" ? advertiser.establishedYear ?? null : null);
  const description =
    project?.developerDescription ??
    (advertiser.roleType === "BUILDER" ? advertiser.organizationDescription ?? null : null);
  const isVerifiedOrg =
    Boolean(project?.developerIsVerified) ||
    (advertiser.roleType === "BUILDER" && advertiser.isOrganizationVerified);

  // Only render a standalone developer sub-card when we have meaningful organization metadata
  const hasRichDetails = Boolean(
    developerSlug || logoUrl || headquartersCity || establishedYear || description
  );
  if (!hasRichDetails && !project) return null;

  const initials = developerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  return (
    <div
      data-testid="property-developer-info"
      className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-surface p-4 sm:flex-row sm:items-start sm:p-5"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        {logoUrl ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-surface p-1">
            <Image
              src={logoUrl}
              alt={`${developerName} logo`}
              fill
              sizes="48px"
              unoptimized={shouldUseUnoptimizedImage(logoUrl)}
              className="object-contain"
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-warm/60 font-display text-sm font-bold text-slate-blue-700"
          >
            {initials || "DV"}
          </div>
        )}

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
              Developer
            </p>
            {isVerifiedOrg ? (
              <Badge
                variant="outline"
                className="border-border bg-warm/50 text-[10px] font-semibold text-slate-blue-700"
              >
                Registered Builder Organization
              </Badge>
            ) : null}
          </div>

          <h3 className="font-display text-base font-bold text-foreground">
            {developerName}
          </h3>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {headquartersCity ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>HQ: {headquartersCity}</span>
              </span>
            ) : null}
            {establishedYear ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Established {establishedYear}</span>
              </span>
            ) : null}
            {advertiser.roleType === "BUILDER" && advertiser.activeListingsCount > 0 ? (
              <span className="font-medium text-foreground tabular-nums">
                {advertiser.activeListingsCount} Active{" "}
                {advertiser.activeListingsCount === 1 ? "Listing" : "Listings"}
              </span>
            ) : null}
          </div>

          {description?.trim() ? (
            <p className="max-w-[60ch] text-xs leading-relaxed text-muted-foreground">
              {description.trim().slice(0, 220)}
              {description.trim().length > 220 ? "..." : ""}
            </p>
          ) : null}
        </div>
      </div>

      {developerSlug ? (
        <Button
          asChild
          size="sm"
          variant="outline"
          className="w-fit shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
        >
          <Link href={`/developers/${encodeURIComponent(developerSlug)}`}>
            <span>Developer Profile</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
