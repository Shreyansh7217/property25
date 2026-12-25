import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  HelpCircle,
  Home,
  House,
  Info,
  KeyRound,
  LandPlot,
  Layers,
  MapPin,
  Store,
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
  LocationExplorer,
  RelatedLocations,
} from "@/components/discovery/location-explorer";
import { ProjectListCard } from "@/components/discovery/project-and-developer-ui";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { resolveCityImage } from "@/lib/constants/media-assets";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import { getCityLandingData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ citySlug: string }>;
};

const CITY_CATEGORY_TILES = [
  {
    key: "APARTMENT",
    label: "Apartments",
    subtitle: "Flats & high-rise homes",
    intent: "buy",
    icon: Building2,
  },
  {
    key: "INDEPENDENT_HOUSE",
    label: "Independent Houses",
    subtitle: "Standalone residences",
    intent: "buy",
    icon: House,
  },
  {
    key: "BUILDER_FLOOR",
    label: "Builder Floors",
    subtitle: "Low-rise independent floors",
    intent: "buy",
    icon: Layers,
  },
  {
    key: "VILLA",
    label: "Villas",
    subtitle: "Gated & garden villas",
    intent: "buy",
    icon: Home,
  },
  {
    key: "RESIDENTIAL_PLOT",
    label: "Plots & Land",
    subtitle: "Residential & freehold plots",
    intent: "plots",
    icon: LandPlot,
  },
  {
    key: "COMMERCIAL_OFFICE",
    label: "Commercial Offices",
    subtitle: "Workspaces & floorplates",
    intent: "commercial",
    icon: Briefcase,
  },
  {
    key: "COMMERCIAL_SHOP",
    label: "Shops & Retail",
    subtitle: "High-street & showrooms",
    intent: "commercial",
    icon: Store,
  },
  {
    key: "PG_ACCOMMODATION",
    label: "PG & Co-living",
    subtitle: "Shared & serviced stays",
    intent: "pg",
    icon: KeyRound,
  },
] as const;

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
  const searchCityHref = `/search?intent=buy&city=${encodeURIComponent(city.name)}`;
  const cityHeroImage = resolveCityImage(city.slug || city.name, city.imageUrl ?? null);

  const countByPropertyType = new Map<string, number>();
  for (const item of data.propertyTypeBreakdown) {
    countByPropertyType.set(item.propertyType, item.count);
  }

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
          `Explore residential homes, commercial spaces, and verified localities in ${city.name}${city.stateName ? `, ${city.stateName}` : ""}.`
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
        {/* 1. City Property Category Discovery */}
        <section aria-labelledby="city-categories-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                Property Categories
              </p>
              <h2
                id="city-categories-heading"
                className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Explore Property Types in {city.name}
              </h2>
            </div>
            <Link
              href={searchCityHref}
              className="text-xs font-semibold text-primary hover:underline"
            >
              All filters in {city.name} →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {CITY_CATEGORY_TILES.map((cat) => {
              const Icon = cat.icon;
              const liveCount = countByPropertyType.get(cat.key) ?? 0;
              const href = `/search?intent=${cat.intent}&city=${encodeURIComponent(
                city.name
              )}&propertyType=${encodeURIComponent(cat.key)}`;
              return (
                <Link
                  key={cat.key}
                  href={href}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-warm/80 text-slate-blue-700 transition-colors group-hover:border-primary/30 group-hover:bg-primary-subtle group-hover:text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="pt-1 font-display text-sm font-bold text-foreground group-hover:text-primary">
                      {cat.label}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {liveCount > 0
                        ? `${liveCount} active ${liveCount === 1 ? "listing" : "listings"}`
                        : cat.subtitle}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* 2. Active Properties in this City */}
        <section aria-labelledby="city-listings-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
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

        {/* 3. Truthful City Asking Price Snapshot (rendered ONLY when real active listings exist) */}
        {data.marketSnapshot ? (
          <section
            aria-labelledby="city-market-snapshot-heading"
            className="rounded-2xl border border-border bg-warm/60 p-5 shadow-subtle sm:p-6"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-border/80 pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Observed Asking Price Snapshot
                </p>
                <h2
                  id="city-market-snapshot-heading"
                  className="mt-1 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
                >
                  Current Asking Prices in {city.name}
                </h2>
              </div>
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span>
                  Derived strictly from {data.marketSnapshot.sampleCount} active asking{" "}
                  {data.marketSnapshot.sampleCount === 1 ? "listing" : "listings"} on Property25
                </span>
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border/80 bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-blue-700">
                  Active Listings
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold text-foreground tabular-nums">
                  {data.totalActiveProperties}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {data.marketSnapshot.forSaleCount} for sale · {data.marketSnapshot.forRentCount} for rent
                </p>
              </div>

              {data.marketSnapshot.minSalePrice !== null ? (
                <div className="rounded-xl border border-border/80 bg-surface p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-blue-700">
                    Asking Range (Sale)
                  </p>
                  <p className="mt-1.5 font-display text-lg font-bold text-foreground tabular-nums sm:text-xl">
                    {data.marketSnapshot.minSalePrice === data.marketSnapshot.maxSalePrice
                      ? formatIndianPrice(data.marketSnapshot.minSalePrice).compactFormatted
                      : `${formatIndianPrice(data.marketSnapshot.minSalePrice).compactFormatted} – ${
                          formatIndianPrice(data.marketSnapshot.maxSalePrice!).compactFormatted
                        }`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Listed asking price, not registered deal value
                  </p>
                </div>
              ) : null}

              {data.marketSnapshot.medianPricePerSqft !== null ? (
                <div className="rounded-xl border border-border/80 bg-surface p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-blue-700">
                    Median Asking Rate
                  </p>
                  <p className="mt-1.5 font-display text-xl font-bold text-foreground tabular-nums">
                    {formatPricePerSqft(data.marketSnapshot.medianPricePerSqft)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Across listed residential area basis
                  </p>
                </div>
              ) : null}

              <div className="flex flex-col justify-between rounded-xl border border-border/80 bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-blue-700">
                  Estimate Financing
                </p>
                <Link
                  href="/resources/emi-calculator"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <span>Open EMI Calculator</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {/* 4. Explore Localities inside this City */}
        {data.localities.length > 0 ? (
          <section aria-labelledby="city-localities-heading" className="space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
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

        {/* 7. Privacy-Safe Geographic Context */}
        <LocationExplorer
          cityName={city.name}
          stateName={city.stateName}
          latitude={city.latitude}
          longitude={city.longitude}
          searchHref={searchCityHref}
        />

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
