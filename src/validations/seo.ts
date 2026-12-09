import { z } from "zod";

export const ALLOWED_SEO_TEMPLATE_VARIABLES = [
  "pageTitle",
  "siteName",
  "propertyType",
  "categoryName",
  "purpose",
  "bhkLabel",
  "locality",
  "city",
  "state",
  "location",
  "price",
  "referenceCode",
] as const;

export type AllowedSeoTemplateVariable =
  (typeof ALLOWED_SEO_TEMPLATE_VARIABLES)[number];

export function sanitizeSeoText(value: string): string {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSafeInternalOrCanonicalUrl(
  value: string | null | undefined,
  canonicalDomain?: string
): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (
    trimmed.startsWith("javascript:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("vbscript:") ||
    trimmed.startsWith("//") ||
    trimmed.includes("..")
  ) {
    return false;
  }
  if (trimmed.startsWith("/")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    if (canonicalDomain) {
      const domainHost = new URL(canonicalDomain).host.toLowerCase();
      return (
        parsed.host.toLowerCase() === domainHost ||
        parsed.hostname === "localhost"
      );
    }
    return true;
  } catch {
    return false;
  }
}

export const PROTECTED_ROUTE_PREFIXES = [
  "/admin",
  "/dashboard",
  "/api",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/dev-mail",
  "/_next",
  "/icon",
  "/favicon",
  "/robots.txt",
  "/sitemap.xml",
] as const;

export function isProtectedRoutePath(path: string): boolean {
  const normalized = path.trim().toLowerCase();
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) =>
      normalized === prefix ||
      normalized.startsWith(`${prefix}/`) ||
      normalized.startsWith(`${prefix}?`)
  );
}

export const seoGlobalConfigSchema = z
  .object({
    siteName: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(2).max(80)),
    defaultTitleTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(4).max(180)),
    defaultMetaDescription: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(10).max(320)),
    canonicalDomain: z
      .string()
      .trim()
      .url()
      .refine(
        (v) => v.startsWith("https://") || v.startsWith("http://localhost"),
        "Canonical domain must use HTTPS or http://localhost."
      ),
    defaultOgImageUrl: z
      .string()
      .trim()
      .min(1)
      .max(400)
      .refine(
        (v) =>
          (v.startsWith("/") && !v.startsWith("//") && !v.includes("..")) ||
          v.startsWith("https://"),
        "Default OG image must be a safe internal asset path or HTTPS URL."
      ),
    twitterHandle: z.string().trim().max(60).optional().nullable(),
    organizationLegalName: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(2).max(140)),
    organizationLogoUrl: z.string().trim().min(1).max(300),
    organizationContactEmail: z.string().trim().email().max(160),
    organizationSupportPhone: z.string().trim().min(6).max(40),
    socialProfiles: z.array(z.string().trim().url().startsWith("https://")).max(10).optional().default([]),
    allowSearchIndexing: z.boolean(),
    noindexStagingAndDemo: z.boolean(),
    excludeDemoPropertiesFromSitemap: z.boolean(),
    minInventoryForLocationIndex: z.coerce.number().int().min(0).max(100),
    propertyTitleTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(6).max(200)),
    propertyDescriptionTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(10).max(360)),
    categoryTitleTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(6).max(200)),
    categoryDescriptionTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(10).max(360)),
    cityTitleTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(6).max(200)),
    cityDescriptionTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(10).max(360)),
    localityTitleTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(6).max(200)),
    localityDescriptionTemplate: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(10).max(360)),
  })
  .strict();

export type SeoGlobalConfigInput = z.infer<typeof seoGlobalConfigSchema>;

export const DEFAULT_SEO_GLOBAL_CONFIG: SeoGlobalConfigInput = {
  siteName: "property25",
  defaultTitleTemplate: "{{pageTitle}} | property25",
  defaultMetaDescription:
    "Discover residential and commercial properties with property25. Explore property listings, compare options and connect with advertisers.",
  canonicalDomain: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  defaultOgImageUrl: "/branding/land-space-finder-og.png",
  twitterHandle: null,
  organizationLegalName: "property25",
  organizationLogoUrl: "/branding/icon-192x192.png",
  organizationContactEmail: "support@landspacefinder.local",
  organizationSupportPhone: "+91-124-4800990",
  socialProfiles: [],
  allowSearchIndexing: true,
  noindexStagingAndDemo: true,
  excludeDemoPropertiesFromSitemap: false,
  minInventoryForLocationIndex: 1,
  propertyTitleTemplate:
    "{{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} | property25",
  propertyDescriptionTemplate:
    "Explore this {{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} priced at {{price}}. Verified specifications, photos, and locality details on property25.",
  categoryTitleTemplate: "{{categoryName}} for {{purpose}} in {{location}} | property25",
  categoryDescriptionTemplate:
    "Browse active {{categoryName}} listings for {{purpose}} in {{location}} with transparent pricing, area specifications, and advertiser contact on property25.",
  cityTitleTemplate: "Properties for Sale & Rent in {{city}} | property25",
  cityDescriptionTemplate:
    "Explore residential apartments, villas, plots, and commercial properties in {{city}}, {{state}}. Compare top localities and developments on property25.",
  localityTitleTemplate: "Properties in {{locality}}, {{city}} — Buy & Rent | property25",
  localityDescriptionTemplate:
    "Find residential and commercial properties in {{locality}}, {{city}}. Filter by budget, BHK, and possession status on property25.",
};

export const seoLocationMetadataSchema = z
  .object({
    targetType: z.enum(["CITY", "SEARCH_REGION", "LOCALITY", "CATEGORY"]),
    targetSlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case.")
      .max(120),
    targetLabel: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().min(2).max(120)),
    seoTitle: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().max(180))
      .optional()
      .nullable(),
    metaDescription: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().max(320))
      .optional()
      .nullable(),
    h1Heading: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().max(180))
      .optional()
      .nullable(),
    introContent: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().max(3000))
      .optional()
      .nullable(),
    featuredImageUrl: z
      .string()
      .trim()
      .max(400)
      .refine(
        (v) =>
          !v ||
          (v.startsWith("/") && !v.startsWith("//") && !v.includes("..")) ||
          v.startsWith("https://"),
        "Featured image must be a safe internal path or HTTPS URL."
      )
      .optional()
      .nullable(),
    featuredImageAlt: z
      .string()
      .trim()
      .transform(sanitizeSeoText)
      .pipe(z.string().max(180))
      .optional()
      .nullable(),
    faqs: z
      .array(
        z
          .object({
            question: z.string().trim().min(4).max(240),
            answer: z.string().trim().min(4).max(1200),
          })
          .strict()
      )
      .max(12)
      .optional()
      .default([]),
    relatedLinks: z
      .array(
        z
          .object({
            label: z.string().trim().min(2).max(100),
            href: z
              .string()
              .trim()
              .refine(
                (v) => v.startsWith("/") && !v.startsWith("//") && !v.includes(".."),
                "Related link must be a safe internal path."
              ),
          })
          .strict()
      )
      .max(15)
      .optional()
      .default([]),
    isIndexable: z.boolean().default(true),
  })
  .strict();

export type SeoLocationMetadataInput = z.infer<typeof seoLocationMetadataSchema>;

export const seoRedirectInputSchema = z
  .object({
    sourcePath: z
      .string()
      .trim()
      .min(2)
      .max(240)
      .refine(
        (v) =>
          v.startsWith("/") &&
          !v.startsWith("//") &&
          !v.includes("..") &&
          !isProtectedRoutePath(v),
        "Source path must be a safe public internal path and cannot override protected routes."
      ),
    destinationPath: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .refine(
        (v) =>
          v.startsWith("/") &&
          !v.startsWith("//") &&
          !v.includes("..") &&
          !v.startsWith("javascript:"),
        "Destination path must be a safe internal path starting with /."
      ),
    statusCode: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).default(308),
    isActive: z.boolean().default(true),
    reason: z.string().trim().max(240).optional().nullable(),
  })
  .strict()
  .refine(
    (data) => data.sourcePath.toLowerCase() !== data.destinationPath.toLowerCase(),
    "Redirect sourcePath and destinationPath cannot be identical (self-loop)."
  );

export type SeoRedirectInput = z.infer<typeof seoRedirectInputSchema>;

export const webVitalReportSchema = z
  .object({
    name: z.enum(["LCP", "INP", "CLS", "TTFB", "FCP"]),
    value: z.number().min(0).max(120_000),
    rating: z.enum(["good", "needs-improvement", "poor"]),
    pathname: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine((v) => v.startsWith("/") && !v.startsWith("//")),
    navigationType: z.string().trim().max(40).optional(),
  })
  .strict();

export type WebVitalReportInput = z.infer<typeof webVitalReportSchema>;
