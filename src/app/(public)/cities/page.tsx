import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { ArrowRight, BookOpen, Compass, Layers } from "lucide-react";
import {
  DiscoveryErrorState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import {
  CityCard,
  CitySearch,
  FeaturedCityGrid,
} from "@/components/discovery/city-discovery-ui";
import { StateDirectory } from "@/components/discovery/state-directory";
import {
  BrowseByBudget,
  BrowseByConfiguration,
} from "@/components/discovery/category-and-browse-ui";
import { DiscoveryPropertyGrid } from "@/components/discovery/location-explorer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getExploreCitiesData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Explore Properties by City in India | ${globalSeo.siteName}`;
  const description =
    "Search supported Indian cities, states, union territories, and localities to browse residential apartments, villas, commercial spaces, and plots on Property25.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${baseUrl}/cities` },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/cities`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function ExploreCitiesPage() {
  const [data, globalSeo] = await Promise.all([
    getExploreCitiesData(),
    getPublishedSeoGlobalConfig(),
  ]);
  const allSearchableLocations = [...data.searchRegions, ...data.allCities];
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  // Active property count lookup for State Directory items
  const activePropertyCountBySlug: Record<string, number> = {};
  for (const city of data.allCities) {
    if (city.activePropertyCount > 0) {
      activePropertyCountBySlug[city.slug.toLowerCase()] = city.activePropertyCount;
    }
  }

  // Honest structured data strictly reflecting supported directory pages
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Explore Cities", item: `${baseUrl}/cities` },
        ],
      },
      ...(data.featuredCities.length > 0
        ? [
            {
              "@type": "ItemList",
              name: "Featured Cities on Property25",
              itemListElement: data.featuredCities.map((city, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: city.name,
                url: `${baseUrl}${city.href}`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-section pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(jsonLd) }}
      />

      <DiscoveryPageHeader
        eyebrow="Location Directory"
        title={data.cmsHeading}
        description={data.cmsSubheading}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore Cities" },
        ]}
        metaPill={
          data.totalCitiesCount > 0
            ? `${data.totalStatesAndUtsCount} States & UTs · ${data.totalDistrictsCount > 0 ? `${data.totalDistrictsCount.toLocaleString("en-IN")} Districts · ` : ""}${data.totalCitiesCount.toLocaleString("en-IN")} Cities & Towns${data.totalActiveListings > 0 ? ` · ${data.totalActiveListings} Active ${data.totalActiveListings === 1 ? "Listing" : "Listings"}` : ""}`
            : null
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
              <Link href="/categories">
                <Layers className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Browse Categories</span>
              </Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="gap-1.5">
              <Link href="/search">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Advanced Search</span>
              </Link>
            </Button>
          </>
        }
      >
        <CitySearch cities={allSearchableLocations} />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] space-y-12 px-4 pt-8 sm:px-6 lg:space-y-14 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="City directory is temporarily unavailable"
            description="We could not connect to the location directory right now. You can retry shortly or browse property search directly."
          />
        ) : (
          <>
            {/* 1. Featured Cities (4-column balanced cards with authentic city photography) */}
            {data.featuredCities.length > 0 ? (
              <section aria-labelledby="popular-cities-heading" className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      Key Urban Markets
                    </p>
                    <h2
                      id="popular-cities-heading"
                      className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[26px]"
                    >
                      Explore Cities
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Select a city to browse local inventory, localities, and category filters.
                    </p>
                  </div>
                  <a
                    href="#state-directory"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Browse all {data.totalStatesAndUtsCount} States &amp; UTs</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
                <FeaturedCityGrid cities={data.featuredCities} />
              </section>
            ) : null}

            {/* 2. Metropolitan Search Regions (when present in DB) */}
            {data.searchRegions.length > 0 ? (
              <section aria-labelledby="metro-regions-heading" className="space-y-4">
                <div>
                  <h2
                    id="metro-regions-heading"
                    className="font-display text-xl font-bold tracking-tight text-foreground"
                  >
                    Metropolitan Search Regions
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Browse interconnected multi-city corridors in a single view.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.searchRegions.map((region) => (
                    <CityCard key={region.id} city={region} />
                  ))}
                </div>
              </section>
            ) : null}

            {/* 3. Scalable State-Wise Location Directory (28 States & 8 UTs · 5,055 Cities & Towns) */}
            {data.statesDirectory.length > 0 ? (
              <StateDirectory
                states={data.statesDirectory}
                initialStateId={data.initialStateId}
                initialCities={data.initialStateCities}
                initialTotalCities={data.initialStateTotalCities}
                totalCitiesCount={data.totalCitiesCount}
                activePropertyCountBySlug={activePropertyCountBySlug}
              />
            ) : null}

            {/* 4. Recently Published Listings Across Supported Cities */}
            {data.recentListings.length > 0 ? (
              <section aria-labelledby="recent-city-listings-heading" className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      Live Marketplace Inventory
                    </p>
                    <h2
                      id="recent-city-listings-heading"
                      className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[26px]"
                    >
                      Active Properties Across Supported Cities
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Published listings across supported markets ready for inspection and enquiry.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
                    <Link href="/search">
                      <span>View All Listings</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
                <DiscoveryPropertyGrid items={data.recentListings} />
              </section>
            ) : null}

            {/* 5. Browse by Configuration & Budget */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <BrowseByConfiguration />
              <BrowseByBudget columns={2} />
            </div>

            {/* 6. Helpful Location Guides */}
            {data.guides.length > 0 ? (
              <section aria-labelledby="location-guides-heading" className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2
                      id="location-guides-heading"
                      className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                    >
                      <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                      <span>Location &amp; Buyer Guides</span>
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Practical checklists for evaluating localities, RERA records, and legal paperwork.
                    </p>
                  </div>
                  <Link
                    href="/guides"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    All Guides →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.guides.map((guide) => (
                    <Card key={guide.id} className="border-border bg-surface shadow-subtle">
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div className="space-y-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                            {guide.category?.name ?? "Guide"}
                          </span>
                          <h3 className="font-display text-base font-bold text-foreground">
                            <Link
                              href={`/guides/${encodeURIComponent(guide.slug)}`}
                              className="hover:text-primary"
                            >
                              {guide.title}
                            </Link>
                          </h3>
                          {guide.excerpt ? (
                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {guide.excerpt}
                            </p>
                          ) : null}
                        </div>
                        <Link
                          href={`/guides/${encodeURIComponent(guide.slug)}`}
                          className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <span>Read Guide</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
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
