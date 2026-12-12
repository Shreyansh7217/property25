import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, HelpCircle, MapPin } from "lucide-react";
import {
  DiscoveryEmptyState,
  DiscoveryPageHeader,
} from "@/components/discovery/discovery-primitives";
import {
  BrowseByBudget,
  BrowseByConfiguration,
  CategoryQuickFilters,
} from "@/components/discovery/category-and-browse-ui";
import { DiscoveryPropertyGrid } from "@/components/discovery/location-explorer";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { Button } from "@/components/ui/button";
import { getCategoryLandingData } from "@/modules/discovery/service";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ categorySlug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ categorySlug }, globalSeo] = await Promise.all([
    params,
    getPublishedSeoGlobalConfig(),
  ]);
  const data = await getCategoryLandingData(categorySlug);
  if (!data) {
    return {
      title: `Category Not Found | ${globalSeo.siteName}`,
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const title =
    data.seoTitle ?? `${data.category.name} Properties Across India | ${globalSeo.siteName}`;
  const description =
    data.seoDescription ??
    data.editorialIntro ??
    `Explore ${data.category.name.toLowerCase()} properties with verified pricing and specifications on ${globalSeo.siteName}.`;
  const canonical = `${baseUrl}/categories/${encodeURIComponent(data.category.slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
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

export default async function CategoryLandingPage({ params }: PageProps) {
  const { categorySlug } = await params;
  const data = await getCategoryLandingData(categorySlug);

  if (!data) {
    notFound();
  }

  const { category } = data;
  const isResidential = category.code === "RESIDENTIAL";
  const allCategorySearchHref = `/properties?category=${encodeURIComponent(category.slug)}`;

  return (
    <div className="min-h-screen bg-section pb-16">
      <DiscoveryPageHeader
        eyebrow="Property Category"
        title={`${category.name} Properties`}
        description={
          data.editorialIntro ??
          `Browse active ${category.name.toLowerCase()} spaces across supported Indian cities.`
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: category.name },
        ]}
        metaPill={
          data.totalActiveProperties > 0
            ? `${data.totalActiveProperties} Active ${data.totalActiveProperties === 1 ? "Listing" : "Listings"}`
            : `${category.propertyTypeCount} Supported Subtypes`
        }
        actions={
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href={allCategorySearchHref}>
              <span>All {category.name} Filters</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <CategoryQuickFilters category={category} cities={data.cities} />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Subtypes Quick Links */}
        {category.propertyTypes && category.propertyTypes.length > 0 ? (
          <section aria-labelledby="cat-subtypes-heading" className="space-y-3">
            <h2
              id="cat-subtypes-heading"
              className="font-display text-lg font-bold tracking-tight text-foreground"
            >
              Browse {category.name} Subtypes
            </h2>
            <div className="flex flex-wrap gap-2">
              {category.propertyTypes.map((pt) => (
                <Link
                  key={pt.id}
                  href={`/properties?category=${encodeURIComponent(category.slug)}&type=${encodeURIComponent(pt.slug)}`}
                  className="rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-primary shadow-subtle transition hover:border-accent/40 hover:text-accent"
                >
                  {pt.name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Featured Category Listings */}
        <section aria-labelledby="cat-listings-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="cat-listings-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Featured {category.name} Listings
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Live published {category.name.toLowerCase()} properties with transparent pricing and direct enquiry.
              </p>
            </div>
            {data.featuredProperties.length > 0 ? (
              <Button asChild variant="outline" size="sm" className="bg-surface">
                <Link href={allCategorySearchHref}>View All in Search →</Link>
              </Button>
            ) : null}
          </div>

          {data.featuredProperties.length > 0 ? (
            <DiscoveryPropertyGrid items={data.featuredProperties} />
          ) : (
            <DiscoveryEmptyState
              badge={category.name}
              title={`No active ${category.name.toLowerCase()} listings are currently published`}
              description="Try exploring another property category or open all active listings across India."
              primaryHref="/properties"
              primaryLabel="Browse All Properties"
              secondaryHref="/categories"
              secondaryLabel="All Categories"
            />
          )}
        </section>

        {/* Popular Cities for this Category */}
        {data.cities.length > 0 ? (
          <section aria-labelledby="cat-cities-heading" className="space-y-3">
            <h2
              id="cat-cities-heading"
              className="font-display text-lg font-bold tracking-tight text-foreground"
            >
              Explore {category.name} by City
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.cities.map((c) => (
                <Link
                  key={c.slug}
                  href={`/properties?category=${encodeURIComponent(category.slug)}&city=${encodeURIComponent(c.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-primary shadow-subtle transition hover:border-accent/40 hover:text-accent"
                >
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>{c.name}</span>
                  {c.activeCount > 0 ? (
                    <span className="rounded-full bg-section px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {c.activeCount}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Category-Aware Shortcuts: BHK strictly shown only for Residential */}
        {isResidential ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <BrowseByConfiguration />
            <BrowseByBudget />
          </div>
        ) : (
          <BrowseByBudget
            defaultIntent={category.code === "PG_COLIVING" ? "rent" : "buy"}
          />
        )}

        {data.faqs.length > 0 ? (
          <section aria-labelledby="cat-faqs-heading" className="space-y-4">
            <h2
              id="cat-faqs-heading"
              className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
            >
              <HelpCircle className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </h2>
            <FAQAccordion items={data.faqs} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
