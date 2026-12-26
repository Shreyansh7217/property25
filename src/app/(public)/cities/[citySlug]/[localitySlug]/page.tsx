import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import { ArrowRight, Scale } from "lucide-react";
import { DiscoveryPageHeader } from "@/components/discovery/discovery-primitives";
import { CityQuickSearch } from "@/components/discovery/city-discovery-ui";
import { LocalityIntelligenceClient } from "@/components/locality/locality-intelligence-client";
import { Button } from "@/components/ui/button";
import { getLocalityIntelligenceBySlugs } from "@/modules/locality/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ citySlug: string; localitySlug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ citySlug, localitySlug }, globalSeo] = await Promise.all([
    params,
    getPublishedSeoGlobalConfig(),
  ]);
  const data = await getLocalityIntelligenceBySlugs(citySlug, localitySlug);
  if (!data) {
    return {
      title: { absolute: `Locality Not Found | ${globalSeo.siteName}` },
      robots: { index: false, follow: false },
    };
  }

  const title =
    data.locality.seoTitle ??
    `${data.locality.name}, ${data.city.name} — Locality Guide, Properties & Insights | ${globalSeo.siteName}`;
  const description =
    data.locality.seoDescription ??
    `Explore properties, category-separated asking price insights, published projects, and geographic context for ${data.locality.name}, ${data.city.name}, ${data.city.stateName}.`;
  const canonical = `${data.canonicalBaseUrl}/cities/${encodeURIComponent(
    data.city.slug
  )}/${encodeURIComponent(data.locality.slug)}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    // Phase 41 SEO Indexing Policy: prevent thin doorway indexing for zero-inventory localities without editorial content
    robots: {
      index: data.indexable,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: data.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function LocalityLandingPage({ params }: PageProps) {
  const { citySlug, localitySlug } = await params;
  const data = await getLocalityIntelligenceBySlugs(citySlug, localitySlug);

  if (!data) {
    notFound();
  }

  const { city, locality, canonicalBaseUrl } = data;
  const searchLocalityHref = `/properties?city=${encodeURIComponent(
    city.slug
  )}&localities=${encodeURIComponent(locality.name)}`;
  const compareHref =
    data.nearbyLocalities.length > 0
      ? `/localities/compare?a=${encodeURIComponent(
          locality.canonicalKey
        )}&b=${encodeURIComponent(`${city.slug}/${data.nearbyLocalities[0]!.slug}`)}`
      : `/localities/compare?a=${encodeURIComponent(locality.canonicalKey)}`;
  const canonicalUrl = `${canonicalBaseUrl}/cities/${encodeURIComponent(
    city.slug
  )}/${encodeURIComponent(locality.slug)}`;

  // Honest structured data strictly reflecting recorded geographic hierarchy (ZERO fake ratings/offers)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: canonicalBaseUrl },
          { "@type": "ListItem", position: 2, name: "Cities", item: `${canonicalBaseUrl}/cities` },
          {
            "@type": "ListItem",
            position: 3,
            name: city.name,
            item: `${canonicalBaseUrl}/cities/${encodeURIComponent(city.slug)}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: locality.name,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Place",
        name: `${locality.name}, ${city.name}`,
        url: canonicalUrl,
        address: {
          "@type": "PostalAddress",
          addressLocality: locality.name,
          addressRegion: city.stateName,
          postalCode: locality.pincode ?? undefined,
          addressCountry: "IN",
        },
        ...(typeof locality.latitude === "number" &&
        typeof locality.longitude === "number"
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: locality.latitude,
                longitude: locality.longitude,
              },
            }
          : {}),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-section pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(jsonLd) }}
      />

      <DiscoveryPageHeader
        eyebrow={[locality.district, city.name, city.stateName].filter(Boolean).join(" · ")}
        title={`${locality.name}, ${city.name}`}
        description={
          locality.editorialIntro ??
          `Explore published properties, transparent asking price ranges, neighborhood map context, and active developments in ${locality.name}, ${city.name}${locality.pincode ? ` (PIN ${locality.pincode})` : ""}.`
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Cities", href: "/cities" },
          { label: city.name, href: `/cities/${encodeURIComponent(city.slug)}` },
          { label: locality.name },
        ]}
        metaPill={
          data.totalActiveProperties > 0
            ? `${data.totalActiveProperties} Active ${data.totalActiveProperties === 1 ? "Listing" : "Listings"}${locality.pincode ? ` · PIN ${locality.pincode}` : ""}`
            : locality.pincode
              ? `PIN ${locality.pincode}`
              : city.stateName
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
              <Link href={compareHref}>
                <Scale className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Compare Locality</span>
              </Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="gap-1.5">
              <Link href={searchLocalityHref}>
                <span>Explore Properties</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      >
        <CityQuickSearch
          cityName={city.name}
          citySlug={city.slug}
          localities={[locality, ...data.nearbyLocalities]}
          defaultLocality={locality.name}
        />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 lg:px-8">
        <LocalityIntelligenceClient data={data} />
      </div>
    </div>
  );
}
