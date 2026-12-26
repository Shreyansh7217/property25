import type { MetadataRoute } from "next";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { listPublishedCmsSlugs } from "@/modules/cms/service";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";
import { listPublicEditorialArticles } from "@/modules/website/service";

export const dynamic = "force-dynamic";

const INTERNAL_CMS_CONFIG_SLUGS = new Set([
  "home",
  "properties-browse",
  "search-page",
  "property-results-page",
  "property-details",
  "post-property-page",
  "post-property-guide",
  "owner-dashboard",
  "broker-dashboard",
  "contact-advertiser",
  "contact-advertiser-page",
  "crm-portals",
  "enquiries-page",
  "site-visits-page",
  "lead-dashboard",
  "notifications",
]);

const STATIC_PUBLIC_PATHS: Array<{
  path: string;
  priority: number;
  changeFrequency: "daily" | "weekly" | "monthly";
}> = [
  { path: "", priority: 1.0, changeFrequency: "daily" },
  { path: "/cities", priority: 0.9, changeFrequency: "daily" },
  { path: "/categories", priority: 0.9, changeFrequency: "daily" },
  { path: "/projects", priority: 0.85, changeFrequency: "daily" },
  { path: "/developers", priority: 0.8, changeFrequency: "weekly" },
  { path: "/compare", priority: 0.7, changeFrequency: "weekly" },
  { path: "/localities/compare", priority: 0.7, changeFrequency: "weekly" },
  { path: "/properties", priority: 0.9, changeFrequency: "daily" },
  { path: "/search", priority: 0.9, changeFrequency: "daily" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/how-it-works", priority: 0.8, changeFrequency: "monthly" },
  { path: "/careers", priority: 0.6, changeFrequency: "monthly" },
  { path: "/for-buyers", priority: 0.8, changeFrequency: "monthly" },
  { path: "/for-owners", priority: 0.8, changeFrequency: "monthly" },
  { path: "/for-brokers", priority: 0.8, changeFrequency: "monthly" },
  { path: "/for-builders", priority: 0.7, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.7, changeFrequency: "monthly" },
  { path: "/support", priority: 0.7, changeFrequency: "monthly" },
  { path: "/report-listing", priority: 0.6, changeFrequency: "monthly" },
  { path: "/help", priority: 0.8, changeFrequency: "weekly" },
  { path: "/faq", priority: 0.8, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.8, changeFrequency: "daily" },
  { path: "/guides", priority: 0.8, changeFrequency: "weekly" },
  { path: "/resources", priority: 0.85, changeFrequency: "weekly" },
  { path: "/resources/emi-calculator", priority: 0.85, changeFrequency: "monthly" },
  { path: "/resources/affordability-calculator", priority: 0.8, changeFrequency: "monthly" },
  { path: "/resources/down-payment-calculator", priority: 0.8, changeFrequency: "monthly" },
  { path: "/resources/buying-cost-calculator", priority: 0.85, changeFrequency: "monthly" },
  { path: "/resources/stamp-duty-calculator", priority: 0.85, changeFrequency: "monthly" },
  { path: "/resources/area-converter", priority: 0.8, changeFrequency: "monthly" },
  { path: "/resources/rental-yield-calculator", priority: 0.8, changeFrequency: "monthly" },
  { path: "/resources/home-loan-comparison", priority: 0.8, changeFrequency: "monthly" },
  { path: "/privacy-policy", priority: 0.5, changeFrequency: "monthly" },
  { path: "/terms-and-conditions", priority: 0.5, changeFrequency: "monthly" },
  { path: "/cookie-policy", priority: 0.5, changeFrequency: "monthly" },
  { path: "/disclaimer", priority: 0.5, changeFrequency: "monthly" },
  { path: "/listing-policy", priority: 0.5, changeFrequency: "monthly" },
  { path: "/grievance-redressal", priority: 0.5, changeFrequency: "monthly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const globalSeo = await getPublishedSeoGlobalConfig();
  if (isStagingNoindexEnvironment(globalSeo)) {
    return [];
  }

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain).replace(
    /\/+$/,
    ""
  );
  const [cmsPages, editorialData] = await Promise.all([
    listPublishedCmsSlugs(),
    listPublicEditorialArticles({ pageSize: 50 }),
  ]);

  let activeProperties: Array<{
    slug: string;
    updatedAt: Date;
    location?: { city?: string | null; locality?: string | null } | null;
  }> = [];
  let activeCities: Array<{
    name: string;
    slug: string;
    seoTitle: string | null;
    seoDescription: string | null;
    updatedAt: Date;
  }> = [];
  let activeLocalities: Array<{
    name: string;
    slug: string;
    updatedAt: Date;
    city?: { name: string; slug: string } | null;
  }> = [];
  let activeProjects: Array<{ slug: string; updatedAt: Date }> = [];
  let activeDevelopers: Array<{ slug: string; updatedAt: Date }> = [];
  let seoLocations: Array<{
    targetType: string;
    targetSlug: string;
    updatedAt: Date;
  }> = [];

  if (isDatabaseConfigured()) {
    try {
      const propWhere = buildPublicActivePropertyWhere(
        globalSeo.excludeDemoPropertiesFromSitemap
          ? {
              owner: {
                NOT: {
                  OR: [
                    { email: { endsWith: "@avenueindia.local" } },
                    {
                      email: {
                        in: [
                          "owner@bhumisetu.in",
                          "broker@bhumisetu.in",
                          "builder@bhumisetu.in",
                          "agent@bhumisetu.in",
                          "buyer@bhumisetu.in",
                          "tenant@bhumisetu.in",
                        ],
                      },
                    },
                  ],
                },
              },
            }
          : undefined
      );
      const [props, locs, cities, localities, projects, developers] = await Promise.all([
        prisma.property.findMany({
          where: propWhere,
          select: {
            slug: true,
            updatedAt: true,
            location: { select: { city: true, locality: true } },
          },
          orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
          take: 1000,
        }),
        typeof prisma.seoLocationMetadata?.findMany === "function"
          ? prisma.seoLocationMetadata.findMany({
              where: { status: "PUBLISHED", isIndexable: true },
              select: { targetType: true, targetSlug: true, updatedAt: true },
            })
          : Promise.resolve([]),
        typeof prisma.city?.findMany === "function"
          ? prisma.city.findMany({
              where: { isActive: true },
              select: { name: true, slug: true, seoTitle: true, seoDescription: true, updatedAt: true },
              // Filtered to cities with listings below, so the limit must not cut those off first.
              take: 10_000,
            })
          : Promise.resolve([]),
        typeof prisma.locality?.findMany === "function"
          ? prisma.locality.findMany({
              where: { isActive: true, city: { isActive: true } },
              select: {
                name: true,
                slug: true,
                updatedAt: true,
                city: { select: { name: true, slug: true } },
              },
              take: 500,
            })
          : Promise.resolve([]),
        typeof prisma.project?.findMany === "function"
          ? prisma.project.findMany({
              where: {
                status: { in: ["ACTIVE", "UPCOMING"] },
                deletedAt: null,
                organization: { status: "VERIFIED", deletedAt: null },
              },
              select: { slug: true, updatedAt: true },
              take: 200,
            })
          : Promise.resolve([]),
        typeof prisma.organization?.findMany === "function"
          ? prisma.organization.findMany({
              where: {
                type: "BUILDER_DEVELOPER",
                status: "VERIFIED",
                deletedAt: null,
                projects: {
                  some: {
                    status: { in: ["ACTIVE", "UPCOMING"] },
                    deletedAt: null,
                  },
                },
              },
              select: { slug: true, updatedAt: true },
              take: 200,
            })
          : Promise.resolve([]),
      ]);
      activeProperties = props;
      seoLocations = locs;
      activeCities = cities;
      activeLocalities = localities;
      activeProjects = projects;
      activeDevelopers = developers;
    } catch {
      activeProperties = [];
      seoLocations = [];
      activeCities = [];
      activeLocalities = [];
      activeProjects = [];
      activeDevelopers = [];
    }
  }

  const entriesByUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  const now = new Date();

  for (const route of STATIC_PUBLIC_PATHS) {
    const fullUrl = `${baseUrl}${route.path}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    });
  }

  for (const loc of seoLocations) {
    const queryParam =
      loc.targetType === "CITY"
        ? `purpose=buy&city=${encodeURIComponent(loc.targetSlug)}`
        : loc.targetType === "CATEGORY"
          ? `purpose=buy&category=${encodeURIComponent(loc.targetSlug)}`
          : loc.targetType === "SEARCH_REGION"
            ? `purpose=buy&region=${encodeURIComponent(loc.targetSlug)}`
            : `purpose=buy&locality=${encodeURIComponent(loc.targetSlug)}`;
    const fullUrl = `${baseUrl}/properties?${queryParam}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: loc.updatedAt,
      changeFrequency: "daily",
      priority: 0.85,
    });
  }

  for (const page of cmsPages) {
    if (
      INTERNAL_CMS_CONFIG_SLUGS.has(page.slug) ||
      page.slug.startsWith("admin") ||
      page.slug.startsWith("dashboard") ||
      page.slug.startsWith("account/") ||
      page.slug === "account"
    ) {
      continue;
    }
    const fullUrl = `${baseUrl}/${page.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: page.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const article of editorialData.items) {
    const prefix =
      article.contentType === "GUIDE"
        ? "/guides"
        : article.contentType === "HELP"
          ? "/help"
          : "/blog";
    const fullUrl = `${baseUrl}${prefix}/${article.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: new Date(article.updatedAt),
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  // City pages without listings are marked noindex, so only cities with something to show belong here.
  const citiesWithListings = new Set(
    activeProperties.map((prop) => prop.location?.city?.trim().toLowerCase()).filter(Boolean)
  );
  for (const city of activeCities) {
    if (!citiesWithListings.has(city.name.trim().toLowerCase()) && !city.seoTitle && !city.seoDescription) continue;
    const fullUrl = `${baseUrl}/cities/${city.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: city.updatedAt,
      changeFrequency: "daily",
      priority: 0.85,
    });
  }

  // Emit canonical locality intelligence URLs ONLY for localities with active listings or published SEO metadata (avoid thin zero-inventory doorway indexing)
  const activeLocalityPairs = new Set<string>();
  for (const prop of activeProperties) {
    const c = prop.location?.city?.trim().toLowerCase();
    const l = prop.location?.locality?.trim().toLowerCase();
    if (c && l) activeLocalityPairs.add(`${c}::${l}`);
  }
  const seoPublishedLocalitySlugs = new Set(
    seoLocations
      .filter((loc) => loc.targetType === "LOCALITY")
      .map((loc) => loc.targetSlug.trim().toLowerCase())
  );

  for (const loc of activeLocalities) {
    if (!loc.city?.slug) continue;
    const pairKey = `${loc.city.name.trim().toLowerCase()}::${loc.name.trim().toLowerCase()}`;
    const isIndexableLocality =
      activeLocalityPairs.has(pairKey) ||
      seoPublishedLocalitySlugs.has(loc.slug.trim().toLowerCase());
    if (!isIndexableLocality) continue;

    const fullUrl = `${baseUrl}/cities/${loc.city.slug}/${loc.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: loc.updatedAt,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  for (const project of activeProjects) {
    const fullUrl = `${baseUrl}/projects/${project.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: project.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  for (const developer of activeDevelopers) {
    const fullUrl = `${baseUrl}/developers/${developer.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: developer.updatedAt,
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  for (const prop of activeProperties) {
    const fullUrl = `${baseUrl}/property/${prop.slug}`;
    entriesByUrl.set(fullUrl, {
      url: fullUrl,
      lastModified: prop.updatedAt,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  return Array.from(entriesByUrl.values());
}
