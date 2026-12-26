import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { ErrorState } from "@/components/ui/error-state";
import { POSSESSION_OPTIONS } from "@/lib/constants/marketplace";
import { formatIndianPrice } from "@/lib/utils/format";
import type { DiscoveryDatasetResult, ProjectSummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { SectionHead } from "./section-parts";

export interface HomepageDeveloper {
  id: string;
  name: string;
  profileHref: string;
  logoUrl: string | null;
  publishedProjectCount: number;
  cities: readonly string[];
}

export interface NewResidentialProjectsSectionProps {
  dataset: DiscoveryDatasetResult<ProjectSummary>;
  /** Verified builders with at least one published project. */
  developers?: readonly HomepageDeveloper[];
}

function priceRange(project: ProjectSummary): string {
  const money = (value: number) => formatIndianPrice(value).compactFormatted;
  const { priceRangeMin: min, priceRangeMax: max } = project;
  if (min && max) return `${money(min)} to ${money(max)}`;
  if (min) return `From ${money(min)}`;
  return "Price on request";
}

function possession(project: ProjectSummary): string {
  const stage = POSSESSION_OPTIONS.find((item) => item.value === project.possessionStatus)?.label ?? "";
  const date = project.possessionDate ? new Date(project.possessionDate) : null;
  if (!date || Number.isNaN(date.getTime()) || project.possessionStatus === "READY_TO_MOVE") return stage;
  const by = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
  return `${stage}, possession ${by}`;
}

const bhk = (project: ProjectSummary) =>
  project.bhkConfigs?.length ? `${project.bhkConfigs.join(", ")} BHK` : null;

const place = (project: ProjectSummary) =>
  [project.location.locality, project.location.city].filter(Boolean).join(", ");

function LeadProject({ project }: { project: ProjectSummary }) {
  const facts = [
    { label: "Price", value: priceRange(project) },
    { label: "Homes", value: bhk(project) },
    { label: "Stage", value: possession(project) },
    { label: "RERA", value: project.reraRegistrationNo ?? null },
  ].filter((fact) => fact.value);
  const hasPhoto = Boolean(project.coverImageUrl);
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl",
        hasPhoto ? "border border-border bg-surface" : "bg-slate-blue-950 text-white",
      )}
    >
      {hasPhoto ? (
        <MarketplaceImage
          src={project.coverImageUrl}
          alt={`${project.name}, ${place(project)}`}
          fallbackVariant="property"
          aspectClassName="aspect-[16/10] lg:aspect-auto lg:min-h-[17rem] lg:flex-1"
          sizes="(max-width: 1024px) 100vw, 720px"
        />
      ) : null}
      <div className={cn("p-5 sm:p-7", !hasPhoto && "flex flex-1 flex-col justify-end")}>
        <p className={cn("text-sm", hasPhoto ? "text-muted-foreground" : "text-white/80")}>
          {`${project.builderName}, ${place(project)}`}
        </p>
        <h3 className="mt-1 font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">
          <Link
            href={`/projects/${encodeURIComponent(project.slug)}`}
            className="underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
          >
            {project.name}
          </Link>
        </h3>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className={cn("text-[13px]", hasPhoto ? "text-muted-foreground" : "text-white/75")}>{fact.label}</dt>
              <dd className="break-words text-base font-semibold tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

/** One project given room, the rest as a ruled list, then the builders behind them. */
export function NewResidentialProjectsSection({ dataset, developers = [] }: NewResidentialProjectsSectionProps) {
  if (dataset.items.length === 0) {
    return (
      <section id="new-residential-projects" className="lsf-section-white border-b-0">
        <Container width="standard" className="space-y-6">
          <SectionHead title="New projects" more={{ href: "/projects", label: "View all projects" }} />
          {dataset.dbStatus === "connected" ? (
            <p className="max-w-2xl text-base leading-relaxed text-ink-slate">
              No builder projects are published yet. Each one is reviewed before it appears here.
            </p>
          ) : (
            <ErrorState
              title="Projects are temporarily unavailable"
              description={dataset.statusMessage ?? "Project details could not be loaded. Please try again shortly."}
            />
          )}
        </Container>
      </section>
    );
  }

  // A photographed project leads when there is one.
  const lead = dataset.items.find((item) => item.coverImageUrl) ?? dataset.items[0]!;
  const rest = dataset.items.filter((item) => item !== lead).slice(0, 5);
  const cities = [...new Set(dataset.items.map((item) => item.location.city).filter(Boolean))];

  return (
    <section id="new-residential-projects" className="lsf-section-white border-b-0">
      <Container width="standard" className="space-y-6 lg:space-y-8">
        <SectionHead title="New projects" more={{ href: "/projects", label: "View all projects" }} />

        <div className="grid gap-x-10 gap-y-2 lg:grid-cols-12">
          <div className={cn("min-w-0", rest.length ? "lg:col-span-7" : "lg:col-span-12")}>
            <LeadProject project={lead} />
          </div>
          {rest.length ? (
            <ul className="min-w-0 lg:col-span-5">
              {rest.map((project) => (
                <li key={project.id} className="border-b border-border">
                  <Link
                    href={`/projects/${encodeURIComponent(project.slug)}`}
                    className="group flex gap-4 py-4 focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {project.coverImageUrl ? (
                      <MarketplaceImage
                        src={project.coverImageUrl}
                        alt=""
                        fallbackVariant="property"
                        aspectClassName="aspect-[4/3]"
                        sizes="112px"
                        className="w-28 shrink-0 self-start rounded-md"
                      />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-base font-bold leading-snug text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">
                        {project.name}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {`${project.builderName}, ${place(project)}`}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums">
                        <span className="font-semibold text-foreground">{priceRange(project)}</span>
                        <span className="text-slate-blue-700">{[bhk(project), possession(project)].filter(Boolean).join(", ")}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {cities.length > 1 ? (
          <ul aria-label="Projects by city" className="flex flex-wrap items-center gap-x-5 text-sm">
            {cities.map((city) => (
              <li key={city}>
                <Link
                  href={`/projects?city=${encodeURIComponent(city)}`}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center font-medium text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {`Projects in ${city}`}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {developers.length ? (
          <div className="border-t border-border pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h3 className="font-display text-lg font-bold text-foreground">Builders behind these projects</h3>
              <Link
                href="/developers"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                All developers
              </Link>
            </div>
            <ul className="mt-1 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {developers.slice(0, 6).map((developer) => (
                <li key={developer.id} className="min-w-0">
                  <Link
                    href={developer.profileHref}
                    className="group flex min-h-16 items-center gap-3 py-2 focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {developer.logoUrl ? (
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-surface">
                        <MarketplaceImage src={developer.logoUrl} alt="" fallbackVariant="brand" aspectClassName="h-full" sizes="44px" hoverZoom={false} />
                      </span>
                    ) : null}
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-semibold text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">
                        <span className="truncate">{developer.name}</span>
                        <BadgeCheck className="size-4 shrink-0 text-slate-blue-700" aria-label="Verified developer account" />
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {[
                          `${developer.publishedProjectCount} ${developer.publishedProjectCount === 1 ? "project" : "projects"}`,
                          developer.cities.slice(0, 3).join(", "),
                        ]
                          .filter(Boolean)
                          .join(" in ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
