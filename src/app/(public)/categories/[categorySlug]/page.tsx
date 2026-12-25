import type { Metadata } from "next";
import Link from "next/link";
import { serializeSafeJsonLd } from "@/modules/seo/structured-data";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Compass,
  HelpCircle,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { DiscoveryPageHeader } from "@/components/discovery/discovery-primitives";
import {
  BrowseByBudget,
  BrowseByConfiguration,
  CategoryQuickFilters,
} from "@/components/discovery/category-and-browse-ui";
import { LandAreaQuickConverter } from "@/components/discovery/land-area-quick-converter";
import { DiscoveryPropertyGrid } from "@/components/discovery/location-explorer";
import { FAQAccordion } from "@/components/home/faq-accordion";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { Button } from "@/components/ui/button";
import {
  resolveCategoryLandingPresentation,
  SUBTYPE_DISCOVERY_MEDIA,
} from "@/lib/marketplace/category-capabilities";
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
  const presentation = resolveCategoryLandingPresentation(
    data.category.code,
    data.category.name,
    data.editorialIntro ??
      `Explore ${data.category.name.toLowerCase()} properties with verified pricing and specifications on ${globalSeo.siteName}.`
  );
  const title =
    data.seoTitle ??
    (data.category.code === "LAND_PLOTS"
      ? `Plots & Land for Sale or Lease Across India | ${globalSeo.siteName}`
      : `${data.category.name} Properties Across India | ${globalSeo.siteName}`);
  const description =
    data.seoDescription ?? data.editorialIntro ?? presentation.heroDescription;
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
  const [data, globalSeo] = await Promise.all([
    getCategoryLandingData(categorySlug),
    getPublishedSeoGlobalConfig(),
  ]);

  if (!data) {
    notFound();
  }

  const { category } = data;
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const presentation = resolveCategoryLandingPresentation(
    category.code,
    category.name,
    data.editorialIntro ??
      `Browse active ${category.name.toLowerCase()} spaces across supported Indian cities.`
  );

  const isVisualSubtypeGrid =
    category.code === "COMMERCIAL" ||
    category.code === "INDUSTRIAL" ||
    category.code === "COWORKING" ||
    category.code === "LAND_PLOTS";

  const defaultPurpose =
    category.allowedPurposes[0]?.code.toLowerCase() ?? "buy";
  const allCategorySearchHref = `/properties?purpose=${encodeURIComponent(defaultPurpose)}&category=${encodeURIComponent(category.slug)}`;

  const subtypeCount =
    category.propertyTypes?.length || category.propertyTypeCount;
  const purposeLabel = category.allowedPurposes
    .map((p) => p.name)
    .join(" · ");

  const metaPill =
    data.totalActiveProperties > 0
      ? `${data.totalActiveProperties} Active ${data.totalActiveProperties === 1 ? "Listing" : "Listings"} · ${subtypeCount} Supported Types`
      : `${subtypeCount} Supported Asset Types · ${purposeLabel}`;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: "Categories", item: `${baseUrl}/categories` },
      {
        "@type": "ListItem",
        position: 3,
        name: category.name,
        item: `${baseUrl}/categories/${encodeURIComponent(category.slug)}`,
      },
    ],
  };

  const itemListSchema =
    data.featuredProperties.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: presentation.listingsHeading,
          numberOfItems: data.featuredProperties.length,
          itemListElement: data.featuredProperties.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: p.title,
            url: `${baseUrl}/property/${encodeURIComponent(p.slug)}`,
          })),
        }
      : category.propertyTypes && category.propertyTypes.length > 0
        ? {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: presentation.subtypesHeading,
            numberOfItems: category.propertyTypes.length,
            itemListElement: category.propertyTypes.map((pt, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: pt.name,
              url: `${baseUrl}/properties?purpose=${encodeURIComponent(defaultPurpose)}&category=${encodeURIComponent(category.slug)}&type=${encodeURIComponent(pt.slug)}`,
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
        eyebrow={presentation.eyebrow}
        title={presentation.heroTitle}
        description={presentation.heroDescription}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: category.name },
        ]}
        metaPill={metaPill}
        heroImageSrc={presentation.heroImageSrc}
        heroImageAlt={presentation.heroImageAlt}
        heroCaption={presentation.heroCaption}
        actions={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="hidden gap-1.5 rounded-[10px] border-border bg-surface font-semibold text-foreground hover:border-border-strong hover:bg-warm/50 sm:inline-flex"
          >
            <Link href={allCategorySearchHref}>
              <span>All {category.name} Filters</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <CategoryQuickFilters category={category} cities={data.cities} />
      </DiscoveryPageHeader>

      <div className="mx-auto max-w-[1360px] space-y-11 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Visual Subtype Discovery Grid (Commercial, Industrial, Coworking, Land/Plots) or Compact Subtype Bar */}
        {category.propertyTypes && category.propertyTypes.length > 0 ? (
          <section aria-labelledby="cat-subtypes-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Category Discovery
                </p>
                <h2
                  id="cat-subtypes-heading"
                  className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  {presentation.subtypesHeading}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {presentation.subtypesSubheading}
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1 rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong hover:bg-warm/45"
              >
                <Link href={allCategorySearchHref}>
                  <span>Open Full Search</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            {isVisualSubtypeGrid ? (
              <div
                className={
                  subtypeCount === 6 || subtypeCount === 9
                    ? "grid grid-cols-2 gap-4 sm:grid-cols-3"
                    : "grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4"
                }
              >
                {category.propertyTypes.map((pt) => {
                  const visual = SUBTYPE_DISCOVERY_MEDIA[pt.slug];
                  const imgSrc = visual?.imageSrc ?? presentation.heroImageSrc;
                  const tagline =
                    visual?.tagline ??
                    `Explore ${pt.name.toLowerCase()} listings with tailored filters`;
                  return (
                    <Link
                      key={pt.id}
                      href={`/properties?purpose=${encodeURIComponent(defaultPurpose)}&category=${encodeURIComponent(category.slug)}&type=${encodeURIComponent(pt.slug)}`}
                      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="relative overflow-hidden border-b border-border/70 bg-section">
                        <MarketplaceImage
                          src={imgSrc}
                          alt={`${pt.name} category visual`}
                          fallbackVariant="category"
                          fallbackLabel={pt.name}
                          aspectClassName="aspect-[4/3]"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-inverse/70 via-inverse/20 to-transparent" />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-[15px]">
                              {pt.name}
                            </h3>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                            {tagline}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {category.propertyTypes.map((pt) => (
                  <Link
                    key={pt.id}
                    href={`/properties?purpose=${encodeURIComponent(defaultPurpose)}&category=${encodeURIComponent(category.slug)}&type=${encodeURIComponent(pt.slug)}`}
                    className="rounded-[10px] border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground shadow-subtle transition hover:border-slate-blue-400 hover:bg-warm/50 hover:text-primary"
                  >
                    {pt.name}
                  </Link>
                ))}
              </div>
            )}

            {isVisualSubtypeGrid ? (
              <p className="text-[11px] text-muted-foreground">
                Category visuals illustrate typical asset classes and do not represent photographs of specific individual listings.
              </p>
            ) : null}
          </section>
        ) : null}

        {/* Live Published Category Listings — NEVER substitutes residential listings into Commercial/Land */}
        <section aria-labelledby="cat-listings-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/80 pb-3.5">
            <div>
              <h2
                id="cat-listings-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                {presentation.listingsHeading}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {presentation.listingsSubheading}
              </p>
            </div>
            {data.featuredProperties.length > 0 ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong"
              >
                <Link href={allCategorySearchHref}>View All in Search →</Link>
              </Button>
            ) : null}
          </div>

          {data.featuredProperties.length > 0 ? (
            <DiscoveryPropertyGrid items={data.featuredProperties} />
          ) : (
            <div className="rounded-xl border border-border bg-surface p-7 shadow-subtle sm:p-10">
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  {category.name}
                </p>
                <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  No active {category.name.toLowerCase()} listings are currently published
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Property25 displays strictly live, moderation-approved {category.name.toLowerCase()} inventory and never substitutes unrelated residential listings. List your {category.name.toLowerCase()} property or explore other verified categories.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    asChild
                    variant="primary"
                    size="default"
                    className="gap-1.5 rounded-[10px] font-semibold"
                  >
                    <Link href="/post-property">
                      <span>Post {category.name} Property</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="gap-1.5 rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
                  >
                    <Link href="/categories">
                      <Compass className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                      <span>All Categories</span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="rounded-[10px] border-border bg-surface text-foreground hover:border-border-strong hover:bg-warm/45"
                  >
                    <Link href="/properties">Explore All Properties</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Cross-Category Commercial Ecosystem Links (Commercial <-> Industrial <-> Coworking <-> Land/Plots) */}
        {isVisualSubtypeGrid ? (
          <section
            aria-labelledby="related-commercial-ecosystems"
            className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Adjacent Asset Classes
                </p>
                <h2
                  id="related-commercial-ecosystems"
                  className="mt-1 font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Explore Related Commercial &amp; Land Categories
                </h2>
              </div>
              <Link
                href="/categories"
                className="text-xs font-semibold text-primary hover:underline"
              >
                All Asset Classes →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  code: "COMMERCIAL",
                  href: "/categories/commercial",
                  title: "Offices, Retail & Showrooms",
                  desc: "Commercial spaces for purchase, rent, or lease",
                },
                {
                  code: "INDUSTRIAL",
                  href: "/categories/industrial",
                  title: "Warehouses & Industrial",
                  desc: "Logistics hubs, sheds, factories & industrial plots",
                },
                {
                  code: "COWORKING",
                  href: "/categories/coworking",
                  title: "Coworking & Managed Offices",
                  desc: "Flexible desks, cabins & enterprise suites",
                },
                {
                  code: "LAND_PLOTS",
                  href: "/categories/land-plots",
                  title: "Plots & Land Parcels",
                  desc: "Residential, commercial, industrial & farm land",
                },
              ]
                .filter((item) => item.code !== category.code)
                .map((item) => (
                  <Link
                    key={item.code}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-[10px] border border-border bg-warm/40 p-4 transition-colors hover:border-slate-blue-400 hover:bg-surface"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
            </div>
          </section>
        ) : null}

        {/* City-Specific Discovery for this Category */}
        {data.cities.length > 0 ? (
          <section
            aria-labelledby="cat-cities-heading"
            className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Geographic Discovery
                </p>
                <h2
                  id="cat-cities-heading"
                  className="mt-1 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
                >
                  {presentation.citySectionHeading}
                </h2>
              </div>
              <Link
                href="/cities"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <span>All Cities</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.cities.map((c) => (
                <Link
                  key={c.slug}
                  href={`/properties?purpose=${encodeURIComponent(defaultPurpose)}&category=${encodeURIComponent(category.slug)}&city=${encodeURIComponent(c.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-warm/45 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-slate-blue-400 hover:bg-warm hover:text-primary"
                >
                  <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>{c.name}</span>
                  {c.activeCount > 0 ? (
                    <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                      {c.activeCount}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Verified Land Area Converter Utility on Land/Plots & Industrial */}
        {presentation.supportsLandAreaConverter ? (
          <LandAreaQuickConverter />
        ) : null}

        {/* Category-Aware Shortcuts: BHK strictly shown ONLY for Residential */}
        {presentation.supportsBhk ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <BrowseByConfiguration />
            <BrowseByBudget
              categoryCode={category.code}
              categorySlug={category.slug}
            />
          </div>
        ) : (
          <BrowseByBudget
            categoryCode={category.code}
            categorySlug={category.slug}
            defaultIntent={
              category.code === "PG_COLIVING"
                ? "rent"
                : category.code === "COWORKING"
                  ? "lease"
                  : "buy"
            }
          />
        )}

        {/* Calm Regulatory / Land-Use Due Diligence Disclosure */}
        {presentation.regulatoryAdvisory ? (
          <section
            aria-labelledby="category-regulatory-advisory-heading"
            data-testid="category-regulatory-advisory"
            className="rounded-xl border border-border bg-warm/60 p-5 shadow-subtle sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-slate-blue-700">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  {presentation.regulatoryAdvisory.eyebrow}
                </p>
                <h2
                  id="category-regulatory-advisory-heading"
                  className="font-display text-base font-bold text-foreground sm:text-lg"
                >
                  {presentation.regulatoryAdvisory.title}
                </h2>
                <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {presentation.regulatoryAdvisory.body}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {data.faqs.length > 0 ? (
          <section aria-labelledby="cat-faqs-heading" className="space-y-4">
            <h2
              id="cat-faqs-heading"
              className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
            >
              <HelpCircle className="h-5 w-5 text-slate-blue-700" aria-hidden="true" />
              <span>Frequently Asked Questions</span>
            </h2>
            <FAQAccordion items={data.faqs} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
