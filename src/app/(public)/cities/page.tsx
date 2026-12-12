import type { Metadata } from "next";
import Link from "next/link";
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
import {
  BrowseByBudget,
  BrowseByConfiguration,
  BrowseByIntent,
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
  const title = `Explore Properties Across Indian Cities | ${globalSeo.siteName}`;
  const description =
    "Discover residential apartments, villas, commercial offices, plots, and new projects across verified Indian cities and localities on property25.";

  return {
    title,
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
  const data = await getExploreCitiesData();
  const allSearchableLocations = [...data.searchRegions, ...data.allCities];

  return (
    <div className="min-h-screen bg-section pb-16">
      <DiscoveryPageHeader
        eyebrow="Location Discovery"
        title={data.cmsHeading}
        description={data.cmsSubheading}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Explore Cities" },
        ]}
        metaPill={
          data.totalCitiesCount > 0
            ? `${data.totalStatesAndUtsCount} States & UTs · ${data.totalDistrictsCount.toLocaleString("en-IN")} Districts · ${data.totalCitiesCount.toLocaleString("en-IN")} Cities & Towns${data.totalActiveListings > 0 ? ` · ${data.totalActiveListings} Active Listings` : ""}`
            : null
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/categories">
                <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Browse Categories</span>
              </Link>
            </Button>
            <Button asChild variant="accent" size="sm" className="gap-1.5">
              <Link href="/properties">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Advanced Search</span>
              </Link>
            </Button>
          </>
        }
      >
        <CitySearch cities={allSearchableLocations} />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="City directory is temporarily unavailable"
            description="We could not connect to the location directory right now. You can retry shortly or browse property search directly."
          />
        ) : (
          <>
            {/* Curated Popular Cities */}
            {data.featuredCities.length > 0 ? (
              <section aria-labelledby="popular-cities-heading" className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id="popular-cities-heading"
                      className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                    >
                      Popular Cities &amp; Key Urban Markets
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Select a city to explore micro-localities, category breakdowns, and live properties.
                    </p>
                  </div>
                </div>
                <FeaturedCityGrid cities={data.featuredCities} />
              </section>
            ) : null}

            {/* Metropolitan Search Regions */}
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
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.searchRegions.map((region) => (
                    <CityCard key={region.id} city={region} />
                  ))}
                </div>
              </section>
            ) : null}

            {/* Key National Cities Directory */}
            {data.allCities.length > 0 ? (
              <section aria-labelledby="all-cities-heading" className="space-y-5">
                <div>
                  <h2
                    id="all-cities-heading"
                    className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                  >
                    Major Indian Markets ({data.allCities.length} Featured of{" "}
                    {data.totalCitiesCount.toLocaleString("en-IN")} Cities &amp; Towns)
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Use the Pan-India search bar above to discover any of India&apos;s{" "}
                    {data.totalCitiesCount.toLocaleString("en-IN")} cities and towns across all{" "}
                    {data.totalStatesAndUtsCount} States and Union Territories.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {data.allCities.map((city) => (
                    <CityCard key={city.id} city={city} />
                  ))}
                </div>
              </section>
            ) : null}

            {/* Browse by Intent, Configuration, Budget */}
            <BrowseByIntent />
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <BrowseByConfiguration />
              <BrowseByBudget />
            </div>

            {/* Recently Published City-Based Listings */}
            {data.recentListings.length > 0 ? (
              <section aria-labelledby="recent-city-listings-heading" className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id="recent-city-listings-heading"
                      className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                    >
                      Recently Published Properties Across India
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Verified active listings across supported cities ready for inspection and direct enquiry.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
                    <Link href="/properties">
                      <span>View All Listings</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
                <DiscoveryPropertyGrid items={data.recentListings} />
              </section>
            ) : null}

            {/* Helpful Location Guides */}
            {data.guides.length > 0 ? (
              <section aria-labelledby="location-guides-heading" className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2
                      id="location-guides-heading"
                      className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                    >
                      <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                      <span>Location &amp; Buyer Guides</span>
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Practical checklists for evaluating micro-markets, RERA compliance, and legal documentation.
                    </p>
                  </div>
                  <Link
                    href="/guides"
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    All Guides →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.guides.map((guide) => (
                    <Card key={guide.id} className="border-border bg-surface shadow-subtle">
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                            {guide.category?.name ?? "Guide"}
                          </span>
                          <h3 className="font-display text-base font-bold text-foreground">
                            <Link
                              href={`/guides/${encodeURIComponent(guide.slug)}`}
                              className="hover:text-accent"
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
                          className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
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
