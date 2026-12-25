import type { SeoGlobalConfigInput } from "@/validations/seo";

export interface BreadcrumbJsonLdItem {
  name: string;
  href: string;
}

/**
 * Safely serializes JSON-LD objects for embedding inside `<script type="application/ld+json">`.
 * Escapes `<`, `>`, `&`, and Unicode line/paragraph separators per OWASP XSS Prevention Cheat Sheet
 * so database-backed titles, descriptions, or locality strings can never break out of the script tag.
 */
export function serializeSafeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function normalizeAbsoluteUrl(pathOrUrl: string, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Builds Organization + WebSite (with SearchAction) JSON-LD for the public homepage.
 * Strictly factual: never fabricates AggregateRating, reviews, awards, or unverified claims.
 */
export function buildOrganizationAndWebSiteJsonLd(
  config: SeoGlobalConfigInput,
  baseUrl?: string
): Record<string, unknown> {
  const domain = (baseUrl ?? config.canonicalDomain).replace(/\/+$/, "");
  const cleanSiteName =
    config.siteName && !/bhumisetu/i.test(config.siteName)
      ? config.siteName
      : "property25";
  const cleanLegalName =
    config.organizationLegalName && !/bhumisetu/i.test(config.organizationLegalName)
      ? config.organizationLegalName
      : null;
  const cleanContactEmail =
    config.organizationContactEmail && !/bhumisetu/i.test(config.organizationContactEmail)
      ? config.organizationContactEmail
      : null;
  const cleanDescription =
    config.defaultMetaDescription && !/bhumisetu/i.test(config.defaultMetaDescription)
      ? config.defaultMetaDescription
      : "Discover verified residential and commercial properties across India on property25.";
  const logoUrl = normalizeAbsoluteUrl(
    config.organizationLogoUrl || "/branding/icon-192x192.png",
    domain
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${domain}/#organization`,
        name: cleanSiteName,
        ...(cleanLegalName &&
        cleanLegalName.toLowerCase() !== cleanSiteName.toLowerCase()
          ? { legalName: cleanLegalName }
          : {}),
        url: domain,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
        },
        ...(cleanContactEmail || config.organizationSupportPhone
          ? {
              contactPoint: [
                {
                  "@type": "ContactPoint",
                  contactType: "customer support",
                  ...(cleanContactEmail
                    ? { email: cleanContactEmail }
                    : {}),
                  ...(config.organizationSupportPhone
                    ? { telephone: config.organizationSupportPhone }
                    : {}),
                  areaServed: "IN",
                  availableLanguage: ["en-IN", "hi-IN"],
                },
              ],
            }
          : {}),
        ...(config.socialProfiles && config.socialProfiles.length > 0
          ? { sameAs: config.socialProfiles }
          : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${domain}/#website`,
        url: domain,
        name: cleanSiteName,
        description: cleanDescription,
        inLanguage: "en-IN",
        publisher: {
          "@id": `${domain}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${domain}/properties?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/**
 * Builds a schema.org BreadcrumbList JSON-LD block.
 */
export function buildBreadcrumbListJsonLd(
  items: readonly BreadcrumbJsonLdItem[],
  baseUrl: string
): Record<string, unknown> {
  const domain = baseUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: normalizeAbsoluteUrl(item.href, domain),
    })),
  };
}

/**
 * Builds factual RealEstateListing + BreadcrumbList JSON-LD for eligible published properties.
 * Never exposes privateAddress or unapproved images.
 */
export function buildPropertyListingJsonLd(params: {
  slug: string;
  title: string;
  description: string;
  price: number;
  publishedAt?: string | Date | null;
  updatedAt: string | Date;
  locality: string;
  city: string;
  state: string;
  pincode?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpetAreaSqft?: number | null;
  photoUrls: readonly string[];
  breadcrumbs: readonly BreadcrumbJsonLdItem[];
  baseUrl: string;
}): Record<string, unknown> {
  const domain = params.baseUrl.replace(/\/+$/, "");
  const listingUrl = `${domain}/property/${params.slug}`;
  const datePosted =
    params.publishedAt instanceof Date
      ? params.publishedAt.toISOString()
      : typeof params.publishedAt === "string"
        ? params.publishedAt
        : params.updatedAt instanceof Date
          ? params.updatedAt.toISOString()
          : params.updatedAt;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateListing",
        "@id": `${listingUrl}#listing`,
        name: params.title,
        description: params.description,
        url: listingUrl,
        datePosted,
        image: params.photoUrls.map((u) => normalizeAbsoluteUrl(u, domain)),
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: Number(params.price),
          url: listingUrl,
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: `${params.locality}, ${params.city}`,
          addressRegion: params.state,
          addressCountry: "IN",
          ...(params.pincode ? { postalCode: params.pincode } : {}),
        },
        ...(typeof params.bedrooms === "number"
          ? { numberOfRooms: params.bedrooms }
          : {}),
        ...(typeof params.bathrooms === "number"
          ? { numberOfBathroomsTotal: params.bathrooms }
          : {}),
        ...(typeof params.carpetAreaSqft === "number" && params.carpetAreaSqft > 0
          ? {
              floorSize: {
                "@type": "QuantitativeValue",
                value: params.carpetAreaSqft,
                unitText: "SQFT",
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: params.breadcrumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          item: normalizeAbsoluteUrl(crumb.href, domain),
        })),
      },
    ],
  };
}

/**
 * Builds BlogPosting / Article JSON-LD for published editorial content.
 */
export function buildEditorialArticleJsonLd(params: {
  slug: string;
  contentType: "BLOG" | "GUIDE" | "HELP";
  title: string;
  excerpt: string;
  publishedAt?: string | Date | null;
  updatedAt: string | Date;
  authorName?: string | null;
  coverImageUrl?: string | null;
  baseUrl: string;
  siteName?: string;
}): Record<string, unknown> {
  const domain = params.baseUrl.replace(/\/+$/, "");
  const routePrefix =
    params.contentType === "GUIDE"
      ? "/guides"
      : params.contentType === "HELP"
        ? "/help"
        : "/blog";
  const articleUrl = `${domain}${routePrefix}/${params.slug}`;
  const schemaType = params.contentType === "BLOG" ? "BlogPosting" : "Article";

  const publishedIso =
    params.publishedAt instanceof Date
      ? params.publishedAt.toISOString()
      : typeof params.publishedAt === "string"
        ? params.publishedAt
        : params.updatedAt instanceof Date
          ? params.updatedAt.toISOString()
          : params.updatedAt;
  const modifiedIso =
    params.updatedAt instanceof Date
      ? params.updatedAt.toISOString()
      : params.updatedAt;

  return {
    "@context": "https://schema.org",
    "@type": schemaType,
    headline: params.title,
    description: params.excerpt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    datePublished: publishedIso,
    dateModified: modifiedIso,
    author: {
      "@type": params.authorName ? "Person" : "Organization",
      name: params.authorName || `${params.siteName ?? "property25"} Editorial Desk`,
    },
    publisher: {
      "@type": "Organization",
      name: params.siteName ?? "property25",
      logo: {
        "@type": "ImageObject",
        url: `${domain}/icon.png`,
      },
    },
    ...(params.coverImageUrl
      ? { image: [normalizeAbsoluteUrl(params.coverImageUrl, domain)] }
      : {}),
  };
}

/**
 * Builds FAQPage JSON-LD from verified published Q&A items.
 */
export function buildFaqPageJsonLd(
  faqs: ReadonlyArray<{ question: string; answer: string }>
): Record<string, unknown> | null {
  const validFaqs = faqs.filter(
    (f) => f.question.trim().length > 0 && f.answer.trim().length > 0
  );
  if (validFaqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer.trim(),
      },
    })),
  };
}

/**
 * Validates a JSON-LD structured data payload against schema.org structural & anti-fabrication rules.
 */
export function validateJsonLdDocument(doc: Record<string, unknown>): {
  valid: boolean;
  schemaTypes: string[];
  errors: string[];
} {
  const errors: string[] = [];
  const schemaTypes: string[] = [];

  if (doc["@context"] !== "https://schema.org") {
    errors.push('Missing or invalid @context (expected "https://schema.org").');
  }

  const inspectNode = (node: Record<string, unknown>, path: string) => {
    const t = node["@type"];
    if (typeof t === "string" && t.trim()) {
      schemaTypes.push(t);
    } else {
      errors.push(`${path}: Missing @type.`);
    }

    // Strict anti-fabrication rule: forbid synthetic AggregateRating or Review nodes
    if (t === "AggregateRating" || t === "Review" || "aggregateRating" in node || "review" in node) {
      errors.push(`${path}: Synthetic AggregateRating / Review markup is prohibited.`);
    }

    // Check required fields by type
    if (t === "Organization" && !node.name) {
      errors.push(`${path}: Organization requires a non-empty name.`);
    }
    if (t === "RealEstateListing") {
      if (!node.name) errors.push(`${path}: RealEstateListing requires name.`);
      if (!node.offers || typeof node.offers !== "object") {
        errors.push(`${path}: RealEstateListing requires offers.`);
      }
      const addr = node.address as Record<string, unknown> | undefined;
      if (addr && "streetAddress" in addr) {
        errors.push(`${path}: RealEstateListing must not expose private streetAddress.`);
      }
    }
    if ((t === "BlogPosting" || t === "Article") && !node.headline) {
      errors.push(`${path}: ${t} requires headline.`);
    }
    if (t === "FAQPage" && (!Array.isArray(node.mainEntity) || node.mainEntity.length === 0)) {
      errors.push(`${path}: FAQPage requires non-empty mainEntity array.`);
    }
  };

  if (Array.isArray(doc["@graph"])) {
    for (let i = 0; i < doc["@graph"].length; i++) {
      const item = doc["@graph"][i];
      if (item && typeof item === "object") {
        inspectNode(item as Record<string, unknown>, `@graph[${i}]`);
      }
    }
  } else {
    inspectNode(doc, "root");
  }

  // Ensure JSON serializability and absence of unsafe schemes
  const serialized = JSON.stringify(doc);
  if (serialized.includes("javascript:")) {
    errors.push("JSON-LD contains unsafe javascript: scheme.");
  }

  return {
    valid: errors.length === 0,
    schemaTypes,
    errors,
  };
}
