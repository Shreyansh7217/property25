import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Building2, Search, ShieldCheck } from "lucide-react";
import {
  DiscoveryEmptyState,
  DiscoveryErrorState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import { DeveloperCard } from "@/components/discovery/project-and-developer-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDevelopersDirectoryData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0]?.trim() ?? "";
  return val?.trim() ?? "";
}

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Verified Real Estate Developers & Builders | ${globalSeo.siteName}`;
  const description =
    "Explore verified Indian real estate developers with active published residential and commercial projects on property25.";

  return {
    title,
    description,
    alternates: { canonical: `${baseUrl}/developers` },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/developers`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function DevelopersDirectoryPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = firstParam(sp.q) || undefined;
  const city = firstParam(sp.city) || undefined;
  const reraOnly = firstParam(sp.rera) === "1";

  const data = await getDevelopersDirectoryData({
    query: q,
    city,
    reraOnly,
  });

  return (
    <div className="min-h-screen bg-section pb-16">
      <DiscoveryPageHeader
        eyebrow="Verified Developers"
        title="Verified Real Estate Developers & Builders"
        description="Inspect verified developer organizations publishing approved projects across India. Profiles show strictly documented organization records and active portfolios."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "New Projects", href: "/projects" },
          { label: "Verified Developers" },
        ]}
        metaPill={
          data.totalCount > 0
            ? `${data.totalCount} Verified ${data.totalCount === 1 ? "Developer" : "Developers"}`
            : null
        }
        actions={
          <Button asChild variant="accent" size="sm" className="gap-1.5">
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
          className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label
                htmlFor="dev-q"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Developer Name or City
              </label>
              <input
                id="dev-q"
                name="q"
                type="text"
                defaultValue={q ?? ""}
                placeholder="Search verified developers..."
                className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="dev-city"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Operating City
              </label>
              <select
                id="dev-city"
                name="city"
                defaultValue={city ?? ""}
                className="h-11 w-full rounded-xl border border-border bg-section/50 px-3 text-sm font-medium text-primary focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="">All Cities</option>
                {data.availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end lg:col-span-2">
              <label className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-section/50 px-3 text-xs font-semibold text-primary">
                <input
                  type="checkbox"
                  name="rera"
                  value="1"
                  defaultChecked={reraOnly}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>RERA Listed</span>
              </label>
            </div>

            <div className="flex items-end gap-2 lg:col-span-2">
              <Button type="submit" variant="accent" className="h-11 flex-1 gap-1.5 rounded-xl font-semibold">
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </Button>
              {q || city || reraOnly ? (
                <Button asChild variant="outline" className="h-11 rounded-xl px-3 text-xs">
                  <Link href="/developers">Reset</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </form>
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="Developer directory is temporarily unavailable"
            description="We could not load verified developer records right now. Please try again shortly."
          />
        ) : data.developers.length > 0 ? (
          <section aria-label="Verified developers list" className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.developers.map((dev) => (
              <DeveloperCard key={dev.id} developer={dev} />
            ))}
          </section>
        ) : (
          <DiscoveryEmptyState
            badge="Verified Developers"
            title="No verified developers match your filters"
            description="Try clearing your search filters or explore all published residential developments."
            primaryHref="/developers"
            primaryLabel="View All Verified Developers"
            secondaryHref="/projects"
            secondaryLabel="Explore New Projects"
          />
        )}

        {data.guides.length > 0 ? (
          <section aria-labelledby="dev-guides-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="dev-guides-heading"
                className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
              >
                <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                <span>Due Diligence &amp; RERA Verification Guides</span>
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
      </div>
    </div>
  );
}
