import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Building2, HelpCircle, MapPin } from "lucide-react";
import {
  DiscoveryEmptyState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import {
  CityQuickSearch,
  LocalitySearch,
} from "@/components/discovery/city-discovery-ui";
import {
  BrowseByBudget,
  BrowseByConfiguration,
  BrowseByIntent,
} from "@/components/discovery/category-and-browse-ui";
import {
  DiscoveryPropertyGrid,
  LandmarkSearchNotice,
  LocationExplorer,
  RelatedLocations,
} from "@/components/discovery/location-explorer";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCityLandingData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ citySlug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ citySlug }, globalSeo] = await Promise.all([
    params,
    getPublishedSeoGlobalConfig(),
  ]);
  const data = await getCityLandingData(citySlug);
  if (!data) {
    return {
      title: `City Not Found | ${globalSeo.siteName}`,
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title =
    data.city.seoTitle ?? `Properties in ${data.city.name} | ${globalSeo.siteName}`;
  const description =
    data.city.seoDescription ??
    `Explore residential apartments, villas, commercial spaces, plots, and localities in ${data.city.name} on ${globalSeo.siteName}.`;
  const canonical = `${baseUrl}/cities/${encodeURIComponent(data.city.slug)}`;
  // Prevent thin doorway indexing on zero-inventory towns lacking explicit CMS/SEO copy
  const hasRealContent =
    data.totalActiveProperties > 0 ||
    data.projects.length > 0 ||
    Boolean(data.city.seoTitle || data.city.seoDescription);

  return {
    title,
    description,
    alternates: { canonical },
    robots: {
      index: hasRealContent,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function CityLandingPage({ params }: PageProps) {
  const { citySlug } = await params;
  const data = await getCityLandingData(citySlug);

  if (!data) {
    notFound();
  }

  const { city } = data;
  const searchCityHref = `/properties?city=${encodeURIComponent(city.slug)}`;

  return (
    <div className="min-h-screen bg-section pb-16">
      <DiscoveryPageHeader
        eyebrow={city.stateName ? `${city.stateName} Real Estate Market` : "City Discovery"}
        title={`Properties in ${city.name}`}
        description={
          city.editorialIntro ??
          `Explore residential and commercial properties across ${city.name}.`
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Cities", href: "/cities" },
          { label: city.name },
        ]}
        metaPill={
          data.totalActiveProperties > 0
            ? `${data.totalActiveProperties} Active ${data.totalActiveProperties === 1 ? "Listing" : "Listings"}${data.localities.length > 0 ? ` · ${data.localities.length} Localities` : ""}`
            : data.localities.length > 0
              ? `${data.localities.length} Verified Localities`
              : null
        }
        actions={
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href={searchCityHref}>
              <span>Search All in {city.name}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <CityQuickSearch
          cityName={city.name}
          citySlug={city.slug}
          localities={data.localities}
        />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Intent Navigation Scoped to City */}
        <BrowseByIntent cityName={city.name} />

        {/* Available Property Types in this City */}
        {data.propertyTypeBreakdown.length > 0 ? (
          <section aria-labelledby="city-types-heading" className="space-y-4">
            <h2
              id="city-types-heading"
              className="font-display text-xl font-bold tracking-tight text-foreground"
            >
              Available Property Types in {city.name}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {data.propertyTypeBreakdown.map((item) => (
                <Link
                  key={item.propertyType}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition hover:border-accent/40 hover:shadow-card"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-primary">{item.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.count} {item.count === 1 ? "active listing" : "active listings"}
                    </p>
                  </div>
                  <Building2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Featured Eligible Listings in this City */}
        <section aria-labelledby="city-listings-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="city-listings-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Active Properties in {city.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live published listings in {city.name} with verified pricing and direct advertiser enquiry.
              </p>
            </div>
            {data.featuredProperties.length > 0 ? (
              <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
                <Link href={searchCityHref}>
                  <span>View All in {city.name}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>

          {data.featuredProperties.length > 0 ? (
            <DiscoveryPropertyGrid items={data.featuredProperties} />
          ) : (
            <DiscoveryEmptyState
              badge={city.name}
              title={`No active properties are currently published in ${city.name}`}
              description={`Listings in ${city.name} will appear here once published. Explore localities below or browse all active properties across India.`}
              primaryHref="/properties"
              primaryLabel="Browse All Active Properties"
              secondaryHref="/cities"
              secondaryLabel="Explore Other Cities"
            />
          )}
        </section>

        {/* Popular Localities inside this City */}
        {data.localities.length > 0 ? (
          <section aria-labelledby="city-localities-heading" className="space-y-5">
            <div>
              <h2
                id="city-localities-heading"
                className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                <MapPin className="h-5 w-5 text-accent" aria-hidden="true" />
                <span>Popular Localities in {city.name}</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Explore micro-markets and residential corridors within {city.name}.
              </p>
            </div>
            <LocalitySearch cityName={city.name} localities={data.localities} />
          </section>
        ) : null}

        {/* Supported Published Projects in this City */}
        {data.projects.length > 0 ? (
          <section aria-labelledby="city-projects-heading" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="city-projects-heading"
                  className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  New Projects in {city.name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Published residential developments by verified developers in {city.name}.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="bg-surface">
                <Link href={`/projects?city=${encodeURIComponent(city.name)}`}>
                  All Projects in {city.name} →
                </Link>
              </Button>
            </div>
            <div className="space-y-4">
              {data.projects.map((project) => (
                <ProjectListCard key={project.id} project={project} />
              ))}
            </div>
          </section>
        ) : null}

        {/* City-Scoped Configuration & Budget Discovery */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <BrowseByConfiguration cityName={city.name} />
          <BrowseByBudget cityName={city.name} />
        </div>

        {/* Privacy-Safe Location Explorer & Gated Landmark Note */}
        <div className="space-y-4">
          <LocationExplorer
            cityName={city.name}
            stateName={city.stateName}
            latitude={city.latitude}
            longitude={city.longitude}
            searchHref={searchCityHref}
          />
          <LandmarkSearchNotice locationLabel={city.name} />
        </div>

        {/* Helpful Guides */}
        {data.guides.length > 0 ? (
          <section aria-labelledby="city-guides-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="city-guides-heading"
                className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
              >
                <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                <span>Property Buying &amp; Renting Guides</span>
              </h2>
              <Link href="/guides" className="text-xs font-semibold text-accent hover:underline">
                View All →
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

        {/* City FAQs */}
        {data.faqs.length > 0 ? (
          <section aria-labelledby="city-faqs-heading" className="space-y-4">
            <h2
              id="city-faqs-heading"
              className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
            >
              <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </h2>
            <FAQAccordion items={data.faqs} />
          </section>
        ) : null}

        {/* Related Cities */}
        <RelatedLocations
          heading="Explore Related Cities"
          items={data.relatedCities}
        />
      </div>
    </div>
  );
}
