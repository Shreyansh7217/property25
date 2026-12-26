import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Factory,
  LandPlot,
  Laptop,
  MapPin,
} from "lucide-react";
import {
  DiscoveryErrorState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import {
  BrowseByBudget,
  BrowseByConfiguration,
  BrowseByIntent,
  PropertyCategoryGrid,
} from "@/components/discovery/category-and-browse-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCategoriesDirectoryData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title = `Browse Property Categories Across India | ${globalSeo.siteName}`;
  const description =
    "Explore residential apartments, independent houses, villas, commercial offices, retail spaces, warehouses, plots, and PG/co-living categories on Property25.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${baseUrl}/categories` },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/categories`,
      siteName: globalSeo.siteName,
      locale: "en_IN",
      type: "website",
    },
  };
}

export default async function CategoriesDirectoryPage() {
  const [data, globalSeo] = await Promise.all([
    getCategoriesDirectoryData(),
    getPublishedSeoGlobalConfig(),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Property Categories",
        item: `${baseUrl}/categories`,
      },
    ],
  };

  const itemListSchema =
    data.categories.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Real Estate Asset Classes on Property25",
          numberOfItems: data.categories.length,
          itemListElement: data.categories.map((cat, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: cat.name,
            url: `${baseUrl}${cat.href}`,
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
        eyebrow="Property Taxonomy"
        title="Explore Property Categories"
        description="Browse residential homes, villas, commercial offices, retail showrooms, warehouses, plots, and managed co-living spaces with category-specific filters."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Property Categories" },
        ]}
        metaPill={
          data.categories.length > 0
            ? `${data.categories.length} Supported Real Estate Asset Classes`
            : null
        }
        heroImageSrc="/images/categories/commercial-offices.jpg"
        heroImageAlt="Commercial, residential, and plotted real estate across India"
        heroCaption="Tailored Discovery Across Commercial, Land & Residential Assets"
        actions={
          <>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
            >
              <Link href="/cities">
                <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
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
                <span>Advanced Search</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      >
        <div className="hidden flex-wrap items-center gap-2.5 lg:flex">
          <Button
            asChild
            variant="primary"
            size="sm"
            className="gap-1.5 rounded-[10px] font-semibold"
          >
            <Link href="/categories/commercial">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Commercial Marketplace</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
          >
            <Link href="/categories/land-plots">
              <LandPlot className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Plots &amp; Land</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
          >
            <Link href="/categories/industrial">
              <Factory className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Warehouses &amp; Industrial</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
          >
            <Link href="/categories/coworking">
              <Laptop className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Coworking</span>
            </Link>
          </Button>
        </div>
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] space-y-11 px-4 pt-8 sm:px-6 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="Property categories are temporarily unavailable"
            description="We could not load the category taxonomy right now. Please try refreshing or open property search directly."
          />
        ) : (
          <>
            <section aria-labelledby="categories-grid-heading" className="space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Marketplace Asset Classes
                </p>
                <h2
                  id="categories-grid-heading"
                  className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  Supported Real Estate Categories
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose a category or subtype to browse relevant listings with tailored specifications and filters.
                </p>
              </div>
              <PropertyCategoryGrid categories={data.categories} />
            </section>

            <BrowseByIntent />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <BrowseByConfiguration />
              <BrowseByBudget columns={2} />
            </div>

            {data.guides.length > 0 ? (
              <section aria-labelledby="category-guides-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="category-guides-heading"
                    className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                  >
                    <BookOpen className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
                    <span>Category &amp; Inspection Guides</span>
                  </h2>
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
                    <Card
                      key={guide.id}
                      className="rounded-xl border-border bg-surface shadow-subtle transition-shadow hover:shadow-card"
                    >
                      <CardContent className="p-5">
                        <h3 className="font-display text-base font-bold text-foreground">
                          <Link
                            href={`/guides/${encodeURIComponent(guide.slug)}`}
                            className="transition-colors hover:text-primary"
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
          </>
        )}
      </div>
    </div>
  );
}
