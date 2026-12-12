import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Building2, MapPin } from "lucide-react";
import {
  DiscoveryErrorState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import {
  DeveloperDirectory,
  FeaturedProjectCarousel,
} from "@/components/discovery/project-and-developer-ui";
import { BrowseByConfiguration } from "@/components/discovery/category-and-browse-ui";
import { ProjectsDirectoryWorkspace } from "@/components/projects/projects-directory-workspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getProjectsDirectoryData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import type { PossessionStatusValue, SortOptionValue } from "@/validations/search";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0]?.trim() ?? "";
  return val?.trim() ?? "";
}

function parseBhkList(raw: string): number[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10)
    )
  ).sort((a, b) => a - b);
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const city = firstParam(sp.city) || undefined;
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = city
    ? `New Residential Projects in ${city} | ${globalSeo.siteName}`
    : `New Residential Projects & Verified Developers | ${globalSeo.siteName}`;
  const description = city
    ? `Explore published residential developments, configurations, RERA disclosures, and verified developers in ${city} on property25.`
    : "Explore published residential developments, RERA disclosures, possession status, and verified developers across India on property25.";

  return {
    title,
    description,
    alternates: { canonical: `${baseUrl}/projects` },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/projects`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function ProjectsDirectoryPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const city = firstParam(sp.city) || undefined;
  const q = firstParam(sp.q) || firstParam(sp.locality) || undefined;
  const developer = firstParam(sp.developer) || undefined;
  const rawStatus = firstParam(sp.status);
  const possessionStatus =
    rawStatus === "READY_TO_MOVE" ||
    rawStatus === "UNDER_CONSTRUCTION" ||
    rawStatus === "NEW_LAUNCH"
      ? (rawStatus as PossessionStatusValue)
      : undefined;
  const rawMin = Number(firstParam(sp.minPrice));
  const minBudget = Number.isFinite(rawMin) && rawMin > 0 ? rawMin : undefined;
  const rawMax = Number(firstParam(sp.maxPrice));
  const maxBudget = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : undefined;
  const bedrooms = parseBhkList(firstParam(sp.bhk));
  const reraOnly = firstParam(sp.rera) === "1" || firstParam(sp.rera) === "true";
  const rawSort = firstParam(sp.sort);
  const sortBy: SortOptionValue =
    rawSort === "NEWEST" || rawSort === "PRICE_ASC" || rawSort === "PRICE_DESC"
      ? rawSort
      : "RELEVANCE";
  const rawPage = Number(firstParam(sp.page));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [data, globalSeo] = await Promise.all([
    getProjectsDirectoryData({
      city,
      query: q,
      developer,
      possessionStatus,
      minBudget,
      maxBudget,
      bedrooms: bedrooms.length > 0 ? bedrooms : undefined,
      reraOnly,
      sortBy,
      page,
      pageSize: 12,
    }),
    getPublishedSeoGlobalConfig(),
  ]);

  const isFiltered = Boolean(
    city ||
      q ||
      developer ||
      possessionStatus ||
      minBudget ||
      maxBudget ||
      bedrooms.length > 0 ||
      reraOnly
  );
  const featuredProjects = data.projects.filter((p) => p.isFeatured);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: city ? `New Residential Projects in ${city}` : "New Residential Projects",
    url: `${baseUrl}/projects`,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
        { "@type": "ListItem", position: 2, name: "New Projects", item: `${baseUrl}/projects` },
      ],
    },
  };

  return (
    <div className="min-h-screen bg-section pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <DiscoveryPageHeader
        eyebrow="New Developments"
        title={city ? `New Projects in ${city}` : "New Residential Projects"}
        description="Discover approved residential developments and townships from verified developers with recorded RERA disclosures, transparent price ranges, and active units."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "New Projects", href: city ? "/projects" : undefined },
          ...(city ? [{ label: city }] : []),
        ]}
        metaPill={
          data.totalCount > 0
            ? `${data.totalCount} Published ${data.totalCount === 1 ? "Project" : "Projects"}`
            : null
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/developers">
                <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Verified Developers</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/cities">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Explore Cities</span>
              </Link>
            </Button>
            <Button asChild variant="accent" size="sm" className="gap-1.5">
              <Link href="/properties">
                <span>Browse All Properties</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="New Projects directory is temporarily unavailable"
            description="We could not load published project records right now. Please try again shortly."
          />
        ) : (
          <>
            {/* Featured Project Spotlight / Carousel when unfiltered */}
            {!isFiltered && page === 1 && featuredProjects.length > 0 ? (
              <FeaturedProjectCarousel projects={featuredProjects} />
            ) : null}

            {/* Interactive Directory Workspace: Filters, Chips, Sort, Grid/List, Pagination */}
            <section aria-labelledby="projects-list-heading">
              <ProjectsDirectoryWorkspace
                projects={data.projects}
                totalCount={data.totalCount}
                page={data.page}
                totalPages={data.totalPages}
                linkedListingCounts={data.linkedListingCounts}
                availableCities={data.availableCities}
                developers={data.developers}
                initialFilters={{
                  city: city ?? "",
                  q: q ?? "",
                  developer: developer ?? "",
                  status: possessionStatus ?? "",
                  minPrice: minBudget ? String(minBudget) : "",
                  maxPrice: maxBudget ? String(maxBudget) : "",
                  bhk: bedrooms,
                  reraOnly,
                  sortBy,
                }}
              />
            </section>

            {/* Verified Developers */}
            <DeveloperDirectory developers={data.developers} />

            {/* Projects by Configuration Shortcut */}
            <BrowseByConfiguration cityName={city} />

            {/* Helpful New-Project Guides */}
            {data.guides.length > 0 ? (
              <section aria-labelledby="project-guides-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="project-guides-heading"
                    className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                  >
                    <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                    <span>New Project &amp; RERA Guides</span>
                  </h2>
                  <Link href="/guides" className="text-xs font-semibold text-accent hover:underline">
                    All Guides →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.guides.map((guide) => (
                    <Card key={guide.id} className="border-border bg-surface shadow-subtle">
                      <CardContent className="p-5">
                        <h3 className="font-display text-base font-bold text-foreground">
                          <Link
                            href={`/guides/${encodeURIComponent(guide.slug)}`}
                            className="hover:text-accent"
                          >
                            {guide.title}
                          </Link>
                        </h3>
                        {guide.excerpt ? (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {guide.excerpt}
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
