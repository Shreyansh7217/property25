import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { DiscoveryPropertyGrid } from "@/components/discovery/location-explorer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicDeveloperProfileBySlug } from "@/modules/discovery/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicDeveloperProfileBySlug(slug);
  if (!data) {
    return {
      title: "Developer Profile Not Found | property25",
      robots: { index: false, follow: false },
    };
  }

  const { developer, siteName, canonicalBaseUrl } = data;
  const canonicalUrl = `${canonicalBaseUrl}/developers/${encodeURIComponent(developer.slug)}`;
  const title = `${developer.name} — Verified Developer & Published Projects | ${siteName}`;
  const description =
    developer.description?.slice(0, 155) ||
    `View published projects, RERA disclosures, and active listings by ${developer.name} on property25.`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function PublicDeveloperProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPublicDeveloperProfileBySlug(slug);

  if (!data) {
    notFound();
  }

  const { developer, projects, linkedListingCounts, activeListings, canonicalBaseUrl } =
    data;
  const canonicalUrl = `${canonicalBaseUrl}/developers/${encodeURIComponent(developer.slug)}`;

  // Honest Organization JSON-LD strictly from verified DB fields (ZERO fake awards/ratings)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: canonicalBaseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Verified Developers",
            item: `${canonicalBaseUrl}/developers`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: developer.name,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Organization",
        name: developer.name,
        legalName: developer.legalName ?? undefined,
        url: developer.websiteUrl ?? canonicalUrl,
        description: developer.description ?? undefined,
        ...(developer.establishedYear
          ? { foundingDate: String(developer.establishedYear) }
          : {}),
      },
    ],
  };

  return (
    <article className="min-h-screen bg-section pb-16 pt-6 sm:pt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-[1440px] space-y-8 px-4 sm:px-6 lg:px-8">
        <DiscoveryBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "New Projects", href: "/projects" },
            { label: "Verified Developers", href: "/developers" },
            { label: developer.name },
          ]}
        />

        {/* Developer Overview Header */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle lg:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {developer.logoUrl ? (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-section">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={developer.logoUrl}
                    alt={developer.name}
                    className="h-full w-full object-contain p-1.5"
                  />
                </div>
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-primary font-display text-2xl font-bold text-white">
                  {developer.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" className="gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Verified Developer Profile</span>
                  </Badge>
                  <Badge variant="outline" className="text-xs font-semibold">
                    {projects.length}{" "}
                    {projects.length === 1 ? "Published Project" : "Published Projects"}
                  </Badge>
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {developer.name}
                </h1>

                {developer.legalName && developer.legalName !== developer.name ? (
                  <p className="text-xs font-medium text-muted-foreground">
                    Registered Entity: {developer.legalName}
                  </p>
                ) : null}

                {developer.description ? (
                  <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
                    {developer.description}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground">
                  {developer.headquartersCity ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                      <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Headquarters: {developer.headquartersCity}</span>
                    </span>
                  ) : null}
                  {developer.establishedYear ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                      <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Established {developer.establishedYear}</span>
                    </span>
                  ) : null}
                  {developer.cities.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                      <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Active Cities: {developer.cities.join(", ")}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {developer.websiteUrl ? (
                <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
                  <a href={developer.websiteUrl} target="_blank" rel="noopener noreferrer">
                    <span>Official Website</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
              <Button asChild variant="accent" size="sm" className="gap-1.5">
                <Link href="/projects">
                  <span>All New Projects</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {developer.reraRegistrationNo ? (
            <div className="mt-5 rounded-xl border border-border/80 bg-section/70 px-4 py-3 text-xs">
              <span className="font-semibold uppercase tracking-wide text-muted-foreground">
                Developer RERA Reference (Provided by Organization):{" "}
              </span>
              <span className="font-mono font-bold text-primary">
                {developer.reraRegistrationNo}
              </span>
            </div>
          ) : null}
        </section>

        {/* Published Projects by Developer */}
        <section aria-labelledby="dev-projects-heading" className="space-y-5">
          <div>
            <h2
              id="dev-projects-heading"
              className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Published Projects by {developer.name} ({projects.length})
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Inspect configurations, RERA numbers, construction stage, and submit direct
              project enquiries.
            </p>
          </div>

          {projects.length > 0 ? (
            <div className="space-y-5">
              {projects.map((project) => (
                <ProjectListCard
                  key={project.id}
                  project={project}
                  linkedListingCount={linkedListingCounts[project.id] ?? 0}
                />
              ))}
            </div>
          ) : (
            <Card className="border-border bg-surface shadow-subtle">
              <CardContent className="p-6 text-sm text-muted-foreground">
                No active published projects are currently listed for {developer.name}.
              </CardContent>
            </Card>
          )}
        </section>

        {/* Active Individual Listings Represented by Developer */}
        {activeListings.length > 0 ? (
          <section aria-labelledby="dev-listings-heading" className="space-y-5">
            <div>
              <h2
                id="dev-listings-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Active Property Listings by {developer.name} ({activeListings.length})
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Individual published residences and plots associated with this developer.
              </p>
            </div>
            <DiscoveryPropertyGrid items={activeListings} />
          </section>
        ) : null}
      </div>
    </article>
  );
}
