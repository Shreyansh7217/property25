import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
  Compass,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DiscoveryEmptyState,
  DiscoveryErrorState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import { DeveloperCard } from "@/components/discovery/project-and-developer-ui";
import { getDevelopersDirectoryData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Verified Real Estate Developers & Builders in India | ${globalSeo.siteName}`;
  const description =
    "Explore verified real estate developers and builder organizations publishing RERA-disclosed residential projects across India on Property25.";
  return {
    title,
    description,
    alternates: { canonical: `${baseUrl}/developers` },
    openGraph: { title, description, url: `${baseUrl}/developers`, type: "website" },
  };
}

interface DevelopersPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function readSingle(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function DevelopersDirectoryPage({
  searchParams,
}: DevelopersPageProps) {
  const sp = (await searchParams) ?? {};
  const q = readSingle(sp.q).trim();
  const city = readSingle(sp.city).trim();
  const reraOnly = readSingle(sp.reraOnly).trim().toLowerCase() === "true";

  const [data, globalSeo] = await Promise.all([
    getDevelopersDirectoryData({
      query: q || undefined,
      city: city || undefined,
      reraOnly: reraOnly || undefined,
    }),
    getPublishedSeoGlobalConfig(),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  const hasFilters = Boolean(q || city || reraOnly);

  const metaPill =
    data.developers.length > 0
      ? `${data.developers.length} Verified ${data.developers.length === 1 ? "Developer" : "Developers"} · Strictly Documented Organization Records`
      : "Verified Organization Directory · Zero Paid Rankings or Fabricated Ratings";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "New Projects", item: `${baseUrl}/projects` },
      {
        "@type": "ListItem",
        position: 3,
        name: "Verified Developers",
        item: `${baseUrl}/developers`,
      },
    ],
  };

  const itemListSchema =
    data.developers.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Verified Real Estate Developers on Property25",
          numberOfItems: data.developers.length,
          itemListElement: data.developers.map((dev, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: dev.name,
            url: `${baseUrl}/developers/${encodeURIComponent(dev.slug)}`,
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
        eyebrow="Verified Developers"
        title="Verified Real Estate Developers & Builders"
        description="Inspect verified developer organizations publishing approved projects across India. Profiles show strictly documented organization records and active portfolios."
        metaPill={metaPill}
        heroImageSrc="/images/auth/auth-architecture.jpg"
        heroImageAlt="Contemporary architectural facade representing verified Indian builders"
        heroCaption="Verified Builder Profiles & Transparent RERA Records"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "New Projects", href: "/projects" },
          { label: "Verified Developers" },
        ]}
        actions={
          <Button
            asChild
            variant="primary"
            size="sm"
            className="gap-1.5 rounded-[10px] font-semibold"
          >
            <Link href="/projects">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Explore New Projects</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <form
          method="GET"
          action="/developers"
          aria-label="Filter verified developers"
          className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label
                htmlFor="developers-search"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
              >
                Developer Name or City
              </label>
              <input
                id="developers-search"
                name="q"
                type="text"
                defaultValue={q}
                placeholder="Search verified developers..."
                className="h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="developers-city"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
              >
                Operating City
              </label>
              <div className="relative">
                <select
                  id="developers-city"
                  name="city"
                  defaultValue={city}
                  className="h-11 w-full appearance-none rounded-[10px] border border-border bg-surface pl-3.5 pr-9 text-sm font-medium text-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                >
                  <option value="">All Cities</option>
                  {data.availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-end lg:col-span-2">
              <label className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-warm/45 px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong">
                <input
                  type="checkbox"
                  name="reraOnly"
                  value="true"
                  defaultChecked={reraOnly}
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span>RERA Listed</span>
              </label>
            </div>

            <div className="flex items-end gap-2 lg:col-span-2">
              <Button
                type="submit"
                variant="primary"
                className="h-11 flex-1 gap-1.5 rounded-[10px] font-semibold"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </Button>
              {hasFilters ? (
                <Button
                  asChild
                  variant="outline"
                  aria-label="Reset developer filters"
                  className="h-11 w-11 shrink-0 rounded-[10px] border-border bg-surface p-0 text-foreground"
                >
                  <Link href="/developers">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </form>
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] space-y-10 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {data.dbStatus !== "connected" ? (
          <DiscoveryErrorState
            title="Developer directory temporarily unavailable"
            description="We could not load verified developers right now. Please retry shortly."
          />
        ) : data.developers.length === 0 ? (
          hasFilters ? (
            <DiscoveryEmptyState
              badge="Verified Developers"
              title="No verified developers match your filters"
              description="Try clearing your search filters or explore all published residential developments."
              primaryLabel="View All Verified Developers"
              primaryHref="/developers"
              secondaryLabel="Explore New Projects"
              secondaryHref="/projects"
            />
          ) : (
            <div className="rounded-xl border border-border bg-surface p-7 shadow-subtle sm:p-10">
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Verified Builder Organizations
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  No verified developers published yet
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Builder profiles appear publicly on Property25 only after organization verification and RERA compliance review. Explore active property listings across India or onboard your developer organization.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    asChild
                    variant="primary"
                    size="default"
                    className="gap-1.5 rounded-[10px]"
                  >
                    <Link href="/properties">
                      <span>Browse Active Properties</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="gap-1.5 rounded-[10px] border-border text-foreground"
                  >
                    <Link href="/cities">
                      <Compass className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                      <span>Explore Cities</span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="rounded-[10px] border-border text-foreground"
                  >
                    <Link href="/for-builders">For Builders &amp; Developers</Link>
                  </Button>
                </div>
              </div>
            </div>
          )
        ) : (
          <section aria-labelledby="developers-results-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
              <h2
                id="developers-results-heading"
                className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl tabular-nums"
              >
                {data.developers.length} Verified{" "}
                {data.developers.length === 1 ? "Developer" : "Developers"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Showing verified builder organizations with active records on Property25.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.developers.map((dev) => (
                <DeveloperCard key={dev.id} developer={dev} />
              ))}
            </div>
          </section>
        )}

        {/* Verification Standards & Builder Onboarding Callout */}
        <section
          aria-labelledby="developer-verification-standards-heading"
          className="rounded-xl border border-border bg-warm/65 p-5 shadow-subtle sm:p-7"
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verification &amp; Transparency Policy</span>
              </div>
              <h2
                id="developer-verification-standards-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Only documented developer facts — zero synthetic rankings
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Developer profiles display organization-submitted RERA references, active cities, and published project schedules without artificial ratings or paid badges. Buyers should always confirm project registration directly on the applicable State RERA portal.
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
                  <span>Partner as a Builder</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="default"
                className="rounded-[10px] border-border bg-surface text-foreground"
              >
                <Link href="/projects">Explore New Projects</Link>
              </Button>
            </div>
          </div>
        </section>

        {data.guides.length > 0 ? (
          <section aria-labelledby="developer-guides-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                <h2
                  id="developer-guides-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
                >
                  Due Diligence &amp; RERA Verification Guides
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
      </div>
    </div>
  );
}
