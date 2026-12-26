import type { Metadata } from "next";
import { DiscoveryBreadcrumb } from "@/components/discovery/discovery-primitives";
import { CompareWorkspace } from "@/components/compare/compare-workspace";
import { getComparePageBootstrapData } from "@/modules/compare/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parseRawIdentifiers(
  sp: Record<string, string | string[] | undefined>
): string[] {
  const tokens: string[] = [];
  for (const key of ["ids", "slugs", "id"] as const) {
    const val = sp[key];
    if (Array.isArray(val)) {
      for (const item of val) {
        tokens.push(...item.split(","));
      }
    } else if (typeof val === "string") {
      tokens.push(...val.split(","));
    }
  }
  return tokens.map((t) => t.trim()).filter(Boolean);
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [sp, globalSeo] = await Promise.all([
    searchParams,
    getPublishedSeoGlobalConfig(),
  ]);
  const rawIds = parseRawIdentifiers(sp);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Compare Properties Side by Side | ${globalSeo.siteName}`;
  const description =
    "Compare up to four published properties side by side across asking price, carpet and plot area, configurations, amenities, possession status, and location on property25.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${baseUrl}/compare` },
    robots:
      rawIds.length > 0
        ? { index: false, follow: true }
        : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/compare`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function ComparePropertiesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const rawIds = parseRawIdentifiers(sp);
  const data = await getComparePageBootstrapData(rawIds);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Compare Properties",
    description:
      "Explore prices, specifications and features of published properties side by side.",
    url: `${data.canonicalBaseUrl}/compare`,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: data.canonicalBaseUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: "Properties",
          item: `${data.canonicalBaseUrl}/properties`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Compare Properties",
          item: `${data.canonicalBaseUrl}/compare`,
        },
      ],
    },
  };

  return (
    <div className="min-h-screen bg-section pb-16 pt-6 sm:pt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(jsonLd) }}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 lg:px-8">
        <DiscoveryBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Properties", href: "/properties" },
            { label: "Compare Properties" },
          ]}
        />

        <CompareWorkspace
          initialItems={data.result.items}
          initialUnavailableIdentifiers={data.result.unavailableIdentifiers}
          initialTruncatedCount={data.result.truncatedCount}
          initialDbStatus={data.result.dbStatus}
          hadExplicitUrlIds={rawIds.length > 0}
          suggestedProperties={data.suggestedProperties}
          faqs={data.faqs}
        />
      </div>
    </div>
  );
}
