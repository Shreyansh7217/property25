import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, MapPin } from "lucide-react";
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
    "Explore residential apartments, independent houses, villas, commercial offices, retail spaces, plots, and PG/co-living categories on property25.";

  return {
    title,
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
  const data = await getCategoriesDirectoryData();

  return (
    <div className="min-h-screen bg-section pb-16">
      <DiscoveryPageHeader
        eyebrow="Property Taxonomy"
        title="Explore Property Categories"
        description="Browse residential homes, villas, commercial offices, retail shops, plots, and managed co-living spaces with category-appropriate filters."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Property Categories" },
        ]}
        metaPill={
          data.categories.length > 0
            ? `${data.categories.length} Active Asset Classes`
            : null
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/cities">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Explore Cities</span>
              </Link>
            </Button>
            <Button asChild variant="accent" size="sm" className="gap-1.5">
              <Link href="/properties">
                <span>Advanced Search</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {data.dbStatus === "unreachable" ? (
          <DiscoveryErrorState
            title="Property categories are temporarily unavailable"
            description="We could not load the category taxonomy right now. Please try refreshing or open property search directly."
          />
        ) : (
          <>
            <section aria-labelledby="categories-grid-heading" className="space-y-5">
              <div>
                <h2
                  id="categories-grid-heading"
                  className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  Supported Real Estate Categories
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose a category or subtype to browse relevant listings with tailored filters.
                </p>
              </div>
              <PropertyCategoryGrid categories={data.categories} />
            </section>

            <BrowseByIntent />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <BrowseByConfiguration />
              <BrowseByBudget />
            </div>

            {data.guides.length > 0 ? (
              <section aria-labelledby="category-guides-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="category-guides-heading"
                    className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                  >
                    <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
                    <span>Category &amp; Inspection Guides</span>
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
          </>
        )}
      </div>
    </div>
  );
}
