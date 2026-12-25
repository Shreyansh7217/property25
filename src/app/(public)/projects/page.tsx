import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { ArrowRight, BookOpen, Building2, Compass, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { getProjectsDirectoryData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import type { PossessionStatusValue, SortOptionValue } from "@/validations/search";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `New Residential Projects & Verified Developments in India | ${globalSeo.siteName}`;
  const description =
    "Explore approved residential projects and townships from verified developers across India with RERA disclosures, price ranges, and possession stages.";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${baseUrl}/projects` },
    openGraph: { title, description, url: `${baseUrl}/projects`, type: "website" },
  };
}

const VALID_POSSESSION: ReadonlySet<string> = new Set([
  "READY_TO_MOVE",
  "UNDER_CONSTRUCTION",
  "NEW_LAUNCH",
]);

const VALID_SORT: ReadonlySet<string> = new Set([
  "RELEVANCE",
  "NEWEST",
  "PRICE_ASC",
  "PRICE_DESC",
]);

const MAJOR_PROJECT_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Gurugram",
  "Noida",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Delhi",
] as const;

interface ProjectsPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function readSingle(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

function parseBhkList(raw: string): number[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10);
}

export default async function ProjectsDirectoryPage({
  searchParams,
}: ProjectsPageProps) {
  const sp = (await searchParams) ?? {};
  const city = readSingle(sp.city).trim();
  const q = readSingle(sp.q).trim();
  const developer = readSingle(sp.developer).trim();
  const statusRaw = readSingle(sp.status).trim().toUpperCase();
  const possessionStatus = VALID_POSSESSION.has(statusRaw)
    ? (statusRaw as PossessionStatusValue)
    : undefined;
  const minPriceRaw = readSingle(sp.minPrice).trim();
  const maxPriceRaw = readSingle(sp.maxPrice).trim();
  const minBudget =
    minPriceRaw && !Number.isNaN(Number(minPriceRaw)) ? Number(minPriceRaw) : undefined;
  const maxBudget =
    maxPriceRaw && !Number.isNaN(Number(maxPriceRaw)) ? Number(maxPriceRaw) : undefined;
  const bhkList = parseBhkList(readSingle(sp.bhk));
  const reraOnly = readSingle(sp.reraOnly).trim().toLowerCase() === "true";
  const sortRaw = readSingle(sp.sortBy).trim().toUpperCase();
  const sortBy = VALID_SORT.has(sortRaw) ? (sortRaw as SortOptionValue) : "RELEVANCE";
  const pageRaw = Number(readSingle(sp.page));
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  const [data, globalSeo] = await Promise.all([
    getProjectsDirectoryData({
      city: city || undefined,
      query: q || undefined,
      developer: developer || undefined,
      possessionStatus,
      minBudget,
      maxBudget,
      bedrooms: bhkList.length > 0 ? bhkList : undefined,
      reraOnly: reraOnly || undefined,
      sortBy,
      page,
      pageSize: 12,
    }),
    getPublishedSeoGlobalConfig(),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  const hasFilters = Boolean(
    city ||
      q ||
      developer ||
      possessionStatus ||
      minBudget ||
      maxBudget ||
      bhkList.length > 0 ||
      reraOnly
  );
  const featured = !hasFilters && page === 1 ? data.projects.filter((p) => p.isFeatured) : [];

  const cityQuickLinks = (() => {
    const base: string[] = [...MAJOR_PROJECT_CITIES];
    if (
      city &&
      !base.some((c) => c.toLowerCase() === city.toLowerCase())
    ) {
      base.unshift(city);
    }
    return base.slice(0, 8);
  })();

  const metaPill =
    data.totalCount > 0
      ? `${data.totalCount} Published ${data.totalCount === 1 ? "Project" : "Projects"} · ${data.developers.length} Verified ${data.developers.length === 1 ? "Developer" : "Developers"}`
      : "Verified Developer Catalog · Transparent RERA Disclosures & Unit Schedules";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "New Projects", item: `${baseUrl}/projects` },
    ],
  };

  const itemListSchema =
    data.projects.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: city
            ? `New Residential Projects in ${city}`
            : "New Residential Projects in India",
          numberOfItems: data.projects.length,
          itemListElement: data.projects.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: p.name,
            url: `${baseUrl}/projects/${encodeURIComponent(p.slug)}`,
          })),
        }
      : null;

  return (
    <div className="min-h-screen bg-section pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(breadcrumbSchema) }}
      />
      {itemListSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(itemListSchema) }}
        />
      ) : null}

      <DiscoveryPageHeader
        eyebrow="New Developments"
        title={city ? `New Residential Projects in ${city}` : "New Residential Projects"}
        description="Discover approved residential developments and townships from verified developers with recorded RERA disclosures, transparent price ranges, and active units."
        metaPill={metaPill}
        heroImageSrc="/images/categories/residential-apartments.jpg"
        heroImageAlt="Modern residential apartment developments in India"
        heroCaption="Verified Builder Developments & RERA-Disclosed Projects"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "New Projects", href: city ? "/projects" : undefined },
          ...(city ? [{ label: city }] : []),
        ]}
        actions={
          <>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground"
            >
              <Link href="/developers">
                <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Verified Developers</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground"
            >
              <Link href="/cities">
                <Compass className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Explore Cities</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="primary"
              size="sm"
              className="gap-1.5 rounded-[10px] font-semibold"
            >
              <Link href="/properties">
                <span>Browse All Properties</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      >
        {/* Quick Desktop Action Row when hero photo occupies right column */}
        <div className="hidden flex-wrap items-center gap-2.5 lg:flex">
          <Button
            asChild
            variant="primary"
            size="sm"
            className="gap-1.5 rounded-[10px] font-semibold"
          >
            <Link href="/properties">
              <span>Browse All Properties</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground"
          >
            <Link href="/developers">
              <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Verified Developers</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground"
          >
            <Link href="/cities">
              <Compass className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Explore Cities</span>
            </Link>
          </Button>
        </div>
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] space-y-10 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {data.dbStatus !== "connected" ? (
          <DiscoveryErrorState
            title="New projects directory temporarily unavailable"
            description="We could not load published residential developments right now. Please retry shortly."
          />
        ) : (
          <>
            {featured.length > 0 ? <FeaturedProjectCarousel projects={featured} /> : null}

            <ProjectsDirectoryWorkspace
              projects={data.projects}
              totalCount={data.totalCount}
              page={data.page}
              totalPages={data.totalPages}
              linkedListingCounts={data.linkedListingCounts}
              availableCities={data.availableCities}
              developers={data.developers}
              initialFilters={{
                city,
                q,
                developer,
                status: possessionStatus ?? "",
                minPrice: minPriceRaw,
                maxPrice: maxPriceRaw,
                bhk: bhkList,
                reraOnly,
                sortBy,
              }}
            />

            {/* Explore New Projects by City Strip (Zero fabricated counts) */}
            <section
              aria-labelledby="projects-by-city-heading"
              className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                    Geographic Discovery
                  </p>
                  <h2
                    id="projects-by-city-heading"
                    className="mt-1 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
                  >
                    Explore New Projects by City
                  </h2>
                </div>
                <Link
                  href="/cities"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <span>All Supported Cities</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {cityQuickLinks.map((cityName) => {
                  const isSelected = city.toLowerCase() === cityName.toLowerCase();
                  return (
                    <Link
                      key={cityName}
                      href={`/projects?city=${encodeURIComponent(cityName)}`}
                      className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-warm/45 text-foreground hover:border-slate-blue-400 hover:bg-warm"
                      }`}
                    >
                      <MapPin
                        className={`h-3.5 w-3.5 ${
                          isSelected ? "text-white" : "text-slate-blue-700"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{cityName}</span>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Verified Developers Section */}
            <DeveloperDirectory developers={data.developers} />

            {/* Builder / Developer Onboarding & Transparency Strip */}
            <section
              aria-labelledby="developer-partnership-heading"
              className="rounded-xl border border-border bg-warm/65 p-5 shadow-subtle sm:p-7"
            >
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>For Builders &amp; Developers</span>
                  </div>
                  <h2
                    id="developer-partnership-heading"
                    className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                  >
                    Showcase RERA-disclosed projects to serious home buyers
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Publish structured unit configurations, tower schedules, floor plans, and direct site-visit enquiry workflows through a verified Property25 developer profile.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <Button
                    asChild
                    variant="primary"
                    size="default"
                    className="gap-1.5 rounded-[10px] font-semibold"
                  >
                    <Link href="/for-builders">
                      <span>Explore Builder Solutions</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="rounded-[10px] border-border bg-surface text-foreground"
                  >
                    <Link href="/developers">Developer Directory</Link>
                  </Button>
                </div>
              </div>
            </section>

            <BrowseByConfiguration cityName={city || undefined} intent="buy" />

            {data.guides.length > 0 ? (
              <section aria-labelledby="project-guides-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                    <h2
                      id="project-guides-heading"
                      className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
                    >
                      New Project &amp; RERA Guides
                    </h2>
                  </div>
                  <Link
                    href="/guides"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>All Guides</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.guides.map((guide) => (
                    <Link
                      key={guide.id}
                      href={`/guides/${encodeURIComponent(guide.slug)}`}
                      className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card"
                    >
                      <div className="space-y-2">
                        <h3 className="font-display text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                          {guide.title}
                        </h3>
                        {guide.excerpt ? (
                          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                            {guide.excerpt}
                          </p>
                        ) : null}
                      </div>
                    </Link>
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
