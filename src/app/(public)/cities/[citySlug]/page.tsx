import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  HelpCircle,
  MapPin,
} from "lucide-react";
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
} from "@/components/discovery/category-and-browse-ui";
import {
  DiscoveryPropertyGrid,
  RelatedLocations,
} from "@/components/discovery/location-explorer";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceMapSection } from "@/components/discovery/place-map-section";
import { resolvePlaceCentre } from "@/lib/maps/place-centre";
import { resolveCityImage } from "@/lib/constants/media-assets";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import { getCityLandingData, MIN_CITY_PRICE_SAMPLE } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ citySlug: string }>;
};

const FALLBACK_TILES = [
  { label: "Homes for sale", query: "purpose=buy&category=RESIDENTIAL" },
  { label: "Homes for rent", query: "purpose=rent&category=RESIDENTIAL" },
  { label: "Plots and land", query: "category=PLOT_LAND" },
  { label: "Commercial spaces", query: "category=COMMERCIAL" },
] as const;

const priceRange = (range: { min: number; max: number }) =>
  range.min === range.max
    ? formatIndianPrice(range.min).compactFormatted
    : `${formatIndianPrice(range.min).compactFormatted} to ${formatIndianPrice(range.max).compactFormatted}`;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ citySlug }, globalSeo] = await Promise.all([
    params,
    getPublishedSeoGlobalConfig(),
  ]);
  const data = await getCityLandingData(citySlug);
  if (!data) {
    return {
      title: { absolute: `City Not Found | ${globalSeo.siteName}` },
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
    title: { absolute: title },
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
  const [{ citySlug }, globalSeo] = await Promise.all([
    params,
    getPublishedSeoGlobalConfig(),
  ]);
  const data = await getCityLandingData(citySlug);

  if (!data) {
    notFound();
  }

  const { city } = data;
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const canonicalUrl = `${baseUrl}/cities/${encodeURIComponent(city.slug)}`;
  const searchCityHref = `/properties?city=${encodeURIComponent(city.slug)}`;
  const cityHeroImage = resolveCityImage(city.slug || city.name, city.imageUrl ?? null);


  const cityCentre = resolvePlaceCentre({ city: city.name, locality: null });
  const snapshot = data.marketSnapshot;
  const priceFacts = [
    snapshot?.homeSale && {
      label: "Middle asking price, homes for sale",
      value: formatIndianPrice(snapshot.homeSale.median).compactFormatted,
      note: `${priceRange(snapshot.homeSale)}, ${snapshot.homeSale.sampleCount} homes`,
    },
    snapshot?.homeRent && {
      label: "Middle monthly rent, homes",
      value: formatIndianPrice(snapshot.homeRent.median).compactFormatted,
      note: `${priceRange(snapshot.homeRent)}, ${snapshot.homeRent.sampleCount} homes`,
    },
    snapshot?.carpetRate && {
      label: "Middle rate on carpet area, homes for sale",
      value: formatPricePerSqft(snapshot.carpetRate.median),
      note: `${snapshot.carpetRate.sampleCount} homes with a stated carpet area`,
    },
  ].filter((fact) => fact !== null && fact !== undefined);

  const metaSegments: string[] = [];
  if (city.administrativeDistrict && city.administrativeDistrict.toLowerCase() !== city.name.toLowerCase()) {
    metaSegments.push(`${city.administrativeDistrict} District`);
  }
  if (city.stateName) {
    metaSegments.push(city.stateName);
  }
  if (data.totalActiveProperties > 0) {
    metaSegments.push(
      `${data.totalActiveProperties} Active ${data.totalActiveProperties === 1 ? "Listing" : "Listings"}`
    );
  }
  if (data.localities.length > 0) {
    metaSegments.push(
      `${data.localities.length} ${data.localities.length === 1 ? "Locality" : "Localities"}`
    );
  }

  // Honest structured data strictly reflecting recorded city hierarchy & real active inventory
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Cities", item: `${baseUrl}/cities` },
          { "@type": "ListItem", position: 3, name: city.name, item: canonicalUrl },
        ],
      },
      ...(data.featuredProperties.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Active Properties in ${city.name}`,
              numberOfItems: data.featuredProperties.length,
              itemListElement: data.featuredProperties.map((prop, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: prop.title,
                url: `${baseUrl}/property/${encodeURIComponent(prop.slug)}`,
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
        eyebrow={city.stateName ? `${city.stateName} · Real Estate` : "City Discovery"}
        title={`Properties in ${city.name}`}
        description={
          city.editorialIntro ??
          `Homes, commercial spaces, plots and localities in ${city.name}${city.stateName ? `, ${city.stateName}` : ""}.`
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Cities", href: "/cities" },
          { label: city.name },
        ]}
        metaPill={metaSegments.length > 0 ? metaSegments.join(" · ") : null}
        heroImageSrc={cityHeroImage}
        heroImageAlt={`${city.name} real estate skyline and residential corridor`}
        heroCaption={city.stateName ? `${city.name}, ${city.stateName}` : city.name}
        actions={
          <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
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

      <div className="mx-auto max-w-[1360px] space-y-12 px-4 pt-8 sm:px-6 lg:space-y-14 lg:px-8">
        {/* 1. What is listed here, counted over every active listing in the city */}
        <section aria-labelledby="city-categories-heading" className="space-y-4">
          <h2
            id="city-categories-heading"
            className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            {data.propertyTypeBreakdown.length > 0
              ? `What is listed in ${city.name}`
              : `Search ${city.name} by type`}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {(data.propertyTypeBreakdown.length > 0
              ? data.propertyTypeBreakdown.slice(0, 10)
              : FALLBACK_TILES.map((tile) => ({
                  label: tile.label,
                  count: 0,
                  href: `${searchCityHref}&${tile.query}`,
                }))
            ).map((type) => (
              <li key={type.label}>
                <Link
                  href={type.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-fast hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {type.label}
                  {type.count > 0 ? (
                    <span className="font-medium text-muted-foreground tabular-nums">{type.count}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. Active Properties in this City */}
        <section aria-labelledby="city-listings-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                Available Inventory
              </p>
              <h2
                id="city-listings-heading"
                className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Active Properties in {city.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Published listings in {city.name} with transparent asking prices and direct enquiry.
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
              description={`Published properties in ${city.name} will appear here as owners and brokers list them. Explore other supported markets or browse all active listings across India.`}
              primaryHref="/search"
              primaryLabel="Browse All Active Properties"
              secondaryHref="/cities"
              secondaryLabel="Explore Other Cities"
            />
          )}
        </section>

        {/* 3. Asking prices, only where enough listings support them */}
        {snapshot ? (
          <section
            aria-labelledby="city-market-snapshot-heading"
            className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
          >
            <h2
              id="city-market-snapshot-heading"
              className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Asking prices in {city.name}
            </h2>
            {priceFacts.length > 0 ? (
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                {priceFacts.map((fact) => (
                  <div key={fact.label} className="border-l-2 border-primary/30 pl-4">
                    <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                    <dd className="mt-0.5 font-display text-2xl font-bold text-foreground tabular-nums">
                      {fact.value}
                    </dd>
                    <dd className="mt-0.5 text-xs text-muted-foreground tabular-nums">{fact.note}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-foreground">
                There are too few priced homes in {city.name} to give a typical price. We show one
                once at least {MIN_CITY_PRICE_SAMPLE} similar homes are listed.
              </p>
            )}
            <p className="max-w-[75ch] text-xs leading-relaxed text-muted-foreground">
              Worked out from homes listed on property25 today ({snapshot.forSaleCount} listings for
              sale and {snapshot.forRentCount} for rent of all types). These are asking prices, not
              registered sale values.{" "}
              <Link href="/resources/emi-calculator" className="font-semibold text-primary underline-offset-4 hover:underline">
                Estimate an EMI
              </Link>
            </p>
          </section>
        ) : null}

        {/* 4. Explore Localities inside this City */}
        {data.localities.length > 0 ? (
          <section aria-labelledby="city-localities-heading" className="space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                Micro-Market Discovery
              </p>
              <h2
                id="city-localities-heading"
                className="mt-1 flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Explore Localities in {city.name}</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse supported localities and residential corridors within {city.name}.
              </p>
            </div>
            <LocalitySearch cityName={city.name} localities={data.localities} />
          </section>
        ) : null}

        {/* 5. Supported Published Projects in this City */}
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

        {/* 6. City-Scoped Configuration & Budget Discovery */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <BrowseByConfiguration cityName={city.name} />
          <BrowseByBudget cityName={city.name} />
        </div>

        {/* 7. Map of the city itself */}
        {cityCentre ? (
          <PlaceMapSection
            id="city-map"
            heading={`${city.name} on the map`}
            centre={cityCentre}
            listingCount={data.totalActiveProperties}
            mapHref={`${searchCityHref}&view=map`}
          />
        ) : null}

        {/* 8. Other Cities in the Same State (Truthfully Labeled — Never Faked as "Nearby") */}
        {data.sameStateCities.length > 0 && city.stateName ? (
          <RelatedLocations
            heading={`Other Cities in ${city.stateName}`}
            items={data.sameStateCities}
          />
        ) : null}

        {/* 9. Other Supported Major Markets */}
        {data.relatedCities.length > 0 ? (
          <RelatedLocations
            heading="Explore Other Supported Cities"
            items={data.relatedCities}
          />
        ) : null}

        {/* 10. Helpful Guides */}
        {data.guides.length > 0 ? (
          <section aria-labelledby="city-guides-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="city-guides-heading"
                className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
              >
                <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Property Buying &amp; Renting Guides</span>
              </h2>
              <Link href="/guides" className="text-xs font-semibold text-primary hover:underline">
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
                        className="hover:text-primary"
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

        {/* 11. City FAQs */}
        {data.faqs.length > 0 ? (
          <section aria-labelledby="city-faqs-heading" className="space-y-4">
            <h2
              id="city-faqs-heading"
              className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
            >
              <HelpCircle className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </h2>
            <FAQAccordion items={data.faqs} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
