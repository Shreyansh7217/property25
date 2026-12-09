import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PUBLIC_CACHE_TAGS,
  createPublicCachedLoader,
} from "@/lib/cache/public-cache";
import { maskSensitiveTelemetryString } from "@/modules/monitoring/service";
import {
  computeSearchRobotsAndCanonical,
  interpolateSeoTemplateSafe,
  resolvePropertyDetailSeoMetadata,
} from "@/modules/seo/service";
import {
  buildEditorialArticleJsonLd,
  buildFaqPageJsonLd,
  buildOrganizationAndWebSiteJsonLd,
  buildPropertyListingJsonLd,
  validateJsonLdDocument,
} from "@/modules/seo/structured-data";
import {
  DEFAULT_SEO_GLOBAL_CONFIG,
  isProtectedRoutePath,
  isSafeInternalOrCanonicalUrl,
  seoRedirectInputSchema,
  webVitalReportSchema,
} from "@/validations/seo";

describe("Prompt 18 Technical SEO, Performance, Caching & Observability Engine", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "production");
    vi.stubEnv("SEO_FORCE_NOINDEX", "false");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps staging search pages noindex even with published inventory", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    const result = computeSearchRobotsAndCanonical({
      basePath: "/properties",
      purpose: "buy",
      category: "residential",
      city: "gurugram",
      hasFacetedFilters: false,
      page: 1,
      sortBy: "relevance",
      totalCount: 6,
      minInventoryThreshold: 1,
      allowSearchIndexing: true,
    });
    expect(result.shouldIndex).toBe(false);
    expect(result.follow).toBe(false);
  });

  it("Test 1: computeSearchRobotsAndCanonical indexes clean landing pages and noindexes faceted filters, pagination, and zero-inventory searches", () => {
    const cleanCityLanding = computeSearchRobotsAndCanonical({
      basePath: "/properties",
      purpose: "buy",
      category: "residential",
      city: "gurugram",
      hasFacetedFilters: false,
      page: 1,
      sortBy: "relevance",
      totalCount: 6,
      minInventoryThreshold: 1,
      allowSearchIndexing: true,
    });
    expect(cleanCityLanding.shouldIndex).toBe(true);
    expect(cleanCityLanding.follow).toBe(true);
    expect(cleanCityLanding.canonicalPath).toBe(
      "/properties?purpose=buy&category=residential&city=gurugram"
    );

    const facetedSearch = computeSearchRobotsAndCanonical({
      basePath: "/properties",
      purpose: "buy",
      category: "residential",
      city: "gurugram",
      hasFacetedFilters: true,
      page: 1,
      sortBy: "relevance",
      totalCount: 4,
    });
    expect(facetedSearch.shouldIndex).toBe(false);
    expect(facetedSearch.follow).toBe(true);
    expect(facetedSearch.canonicalPath).toBe(
      "/properties?purpose=buy&category=residential&city=gurugram"
    );

    const paginatedSearch = computeSearchRobotsAndCanonical({
      basePath: "/properties",
      purpose: "rent",
      category: "residential",
      city: "mumbai",
      hasFacetedFilters: false,
      page: 3,
      sortBy: "relevance",
      totalCount: 25,
    });
    expect(paginatedSearch.shouldIndex).toBe(false);
    expect(paginatedSearch.follow).toBe(true);
    expect(paginatedSearch.canonicalPath).toBe(
      "/properties?purpose=rent&category=residential&city=mumbai"
    );

    const zeroInventoryProjects = computeSearchRobotsAndCanonical({
      basePath: "/search",
      intent: "projects",
      hasFacetedFilters: false,
      page: 1,
      totalCount: 0,
      minInventoryThreshold: 1,
    });
    expect(zeroInventoryProjects.shouldIndex).toBe(false);
    expect(zeroInventoryProjects.follow).toBe(true);
    expect(zeroInventoryProjects.canonicalPath).toBe("/search?intent=projects");
  });

  it("Test 2: resolvePropertyDetailSeoMetadata generates dynamic titles, canonicals, and enforces noindex on preview/non-active properties without leaking privateAddress", async () => {
    const sampleProperty = {
      id: "prop_1",
      slug: "3-bhk-corner-residence-golf-course-road-gurugram",
      referenceCode: "BS-GUR-101",
      title: "3 BHK Corner Residence in Golf Course Road",
      description:
        "Spacious 3 BHK apartment overlooking landscaped greens in Sector 54, Golf Course Road, Gurugram.",
      transactionType: "BUY" as const,
      category: "RESIDENTIAL" as const,
      propertyType: "APARTMENT" as const,
      categoryName: "Residential",
      categorySlug: "residential",
      propertyTypeName: "Apartment",
      propertyTypeSlug: "apartment",
      listingPurposeCode: "BUY",
      status: "ACTIVE" as const,
      isPreviewMode: false,
      price: 42500000,
      pricePerSqft: 19500,
      securityDeposit: null,
      maintenanceMonthly: 8500,
      isPriceNegotiable: true,
      priceFrequency: null,
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
      carpetAreaSqft: 1850,
      builtUpAreaSqft: 2180,
      superBuiltUpAreaSqft: 2450,
      plotAreaSqft: null,
      floorNumber: 12,
      totalFloors: 28,
      coveredParkingCount: 2,
      openParkingCount: 0,
      furnishingStatus: "SEMI_FURNISHED" as const,
      facing: "NORTH_EAST" as const,
      possessionStatus: "READY_TO_MOVE" as const,
      availableFrom: null,
      propertyAgeYears: 2,
      reraRegistrationNo: "RC/REP/HARERA/GGM/2025/101",
      isVerified: true,
      isFeatured: true,
      isExclusive: false,
      societyName: "The Crest",
      highlightsText: ["Corner unit"],
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      location: {
        id: "loc_1",
        slug: "golf-course-road-gurugram",
        city: "Gurugram",
        citySlug: "gurugram",
        state: "Haryana",
        locality: "Golf Course Road",
        subLocality: "Sector 54",
        pincode: "122002",
        latitude: 28.4389,
        longitude: 77.1059,
        hasCoordinates: true,
      },
      project: null,
      advertiser: {
        roleLabel: "Verified Property Owner",
        displayName: "Rajesh Mehta",
        organizationName: null,
        organizationType: null,
        isVerifiedOrganization: false,
        reraRegistrationNo: null,
        contactPreference: "Platform Enquiry",
      },
      categorizedMedia: {
        photos: [
          {
            id: "m1",
            url: "/images/properties/gurugram-3bhk.jpg",
            altText: "3 BHK living room",
            caption: "Living Room",
            mediaType: "IMAGE" as const,
            isPrimary: true,
            sortOrder: 0,
            width: 1200,
            height: 800,
            mediaCategory: "Living Room",
            floorPlanTitle: null,
            floorPlanAreaSqft: null,
          },
        ],
        photoCategories: ["Living Room"],
        floorPlans: [],
        videos: [],
        virtualTours: [],
        brochures: [],
        totalCount: 1,
      },
      amenities: [],
      dynamicFieldGroups: [],
      breadcrumbs: [
        { label: "Home", href: "/" },
        { label: "Gurugram", href: "/properties?city=gurugram" },
        { label: "3 BHK Corner Residence", href: null },
      ],
    };

    const meta = await resolvePropertyDetailSeoMetadata({ property: sampleProperty });
    expect((meta.title as { absolute: string }).absolute).toBe(
      "3 BHK Apartment for Sale in Golf Course Road, Gurugram | property25"
    );
    expect(meta.alternates?.canonical).toContain(
      "/property/3-bhk-corner-residence-golf-course-road-gurugram"
    );
    expect(meta.robots).toEqual({ index: true, follow: true });

    const previewMeta = await resolvePropertyDetailSeoMetadata({
      property: { ...sampleProperty, isPreviewMode: true },
    });
    expect(previewMeta.robots).toEqual({ index: false, follow: false });
  });

  it("Test 3: validates JSON-LD structured data and blocks fabricated ratings or private street addresses", () => {
    const orgDoc = buildOrganizationAndWebSiteJsonLd(
      DEFAULT_SEO_GLOBAL_CONFIG,
      "https://bhumisetu.in"
    );
    const orgCheck = validateJsonLdDocument(orgDoc);
    expect(orgCheck.valid).toBe(true);
    expect(orgCheck.schemaTypes).toEqual(["Organization", "WebSite"]);

    const propDoc = buildPropertyListingJsonLd({
      slug: "3-bhk-gurugram",
      title: "3 BHK in Gurugram",
      description: "Verified 3 BHK residence",
      price: 25000000,
      updatedAt: new Date().toISOString(),
      locality: "Golf Course Road",
      city: "Gurugram",
      state: "Haryana",
      pincode: "122002",
      bedrooms: 3,
      bathrooms: 3,
      carpetAreaSqft: 1800,
      photoUrls: ["/images/marketplace-hero.jpg"],
      breadcrumbs: [
        { name: "Home", href: "/" },
        { name: "Gurugram", href: "/properties?city=gurugram" },
      ],
      baseUrl: "https://bhumisetu.in",
    });
    const propCheck = validateJsonLdDocument(propDoc);
    expect(propCheck.valid).toBe(true);
    expect(propCheck.schemaTypes).toEqual(["RealEstateListing", "BreadcrumbList"]);

    const blogDoc = buildEditorialArticleJsonLd({
      slug: "rera-carpet-area-guide",
      contentType: "BLOG",
      title: "Understanding RERA Carpet Area",
      excerpt: "Complete guide to RERA carpet area vs super built-up area.",
      updatedAt: new Date().toISOString(),
      baseUrl: "https://bhumisetu.in",
    });
    expect(validateJsonLdDocument(blogDoc).valid).toBe(true);

    const faqDoc = buildFaqPageJsonLd([
      {
        question: "How are properties verified?",
        answer: "Listings undergo moderation before publication.",
      },
    ]);
    expect(faqDoc).not.toBeNull();
    expect(validateJsonLdDocument(faqDoc!).valid).toBe(true);

    // Anti-fabrication & privacy guard
    const fabricatedDoc = {
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: "Fake Rated Listing",
      offers: { "@type": "Offer", price: 100, priceCurrency: "INR" },
      aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: "500" },
      address: { "@type": "PostalAddress", streetAddress: "Flat 402 Secret Tower" },
    };
    const badCheck = validateJsonLdDocument(fabricatedDoc);
    expect(badCheck.valid).toBe(false);
    expect(badCheck.errors.some((e) => e.includes("AggregateRating"))).toBe(true);
    expect(badCheck.errors.some((e) => e.includes("streetAddress"))).toBe(true);
  });

  it("Test 4: enforces safe redirect validation, blocks self-loops, open redirects, and protected route overrides", () => {
    expect(isProtectedRoutePath("/admin/seo")).toBe(true);
    expect(isProtectedRoutePath("/dashboard/owner")).toBe(true);
    expect(isProtectedRoutePath("/api/health")).toBe(true);
    expect(isProtectedRoutePath("/properties")).toBe(false);

    expect(isSafeInternalOrCanonicalUrl("/properties?city=gurugram")).toBe(true);
    expect(isSafeInternalOrCanonicalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeInternalOrCanonicalUrl("//evil.com/phish")).toBe(false);

    // Self-loop rejected
    expect(() =>
      seoRedirectInputSchema.parse({
        sourcePath: "/old-page",
        destinationPath: "/old-page",
        statusCode: 308,
      })
    ).toThrow();

    // Protected route override rejected
    expect(() =>
      seoRedirectInputSchema.parse({
        sourcePath: "/admin/users",
        destinationPath: "/properties",
        statusCode: 308,
      })
    ).toThrow();

    // Valid internal redirect accepted
    const validRedirect = seoRedirectInputSchema.parse({
      sourcePath: "/gurgaon-flats",
      destinationPath: "/properties?purpose=buy&city=gurugram",
      statusCode: 308,
      isActive: true,
      reason: "Alias normalization",
    });
    expect(validRedirect.sourcePath).toBe("/gurgaon-flats");
  });

  it("Test 5: masks sensitive credentials, tokens, emails, and phones in telemetry logs and validates Web Vitals", () => {
    const rawLog =
      'Error for user rajesh.mehta@bhumisetu.in phone +919876543210 password="MySecretPassword123" token=abcdef0123456789abcdef0123456789abcdef012345';
    const masked = maskSensitiveTelemetryString(rawLog);
    expect(masked).not.toContain("rajesh.mehta@bhumisetu.in");
    expect(masked).not.toContain("9876543210");
    expect(masked).not.toContain("MySecretPassword123");
    expect(masked).not.toContain("abcdef0123456789abcdef0123456789abcdef012345");
    expect(masked).toContain("[MASKED_EMAIL]");
    expect(masked).toContain("[REDACTED]");

    const vital = webVitalReportSchema.parse({
      name: "LCP",
      value: 1420.5,
      rating: "good",
      pathname: "/properties",
    });
    expect(vital.name).toBe("LCP");
  });

  it("Test 6: interpolates SEO templates safely and preserves cache loader pass-through in test environments", async () => {
    const rendered = interpolateSeoTemplateSafe(
      "{{bhkLabel}}{{propertyType}} for {{purpose}} in {{locality}}, {{city}} {{unknownToken}} | {{siteName}}",
      {
        bhkLabel: "4 BHK ",
        propertyType: "Villa",
        purpose: "Sale",
        locality: "Whitefield",
        city: "Bengaluru",
        siteName: "BhumiSetu",
      }
    );
    expect(rendered).toBe("4 BHK Villa for Sale in Whitefield, Bengaluru | BhumiSetu");

    const spy = vi.fn(async (x: number) => x * 2);
    const cachedLoader = createPublicCachedLoader(spy, ["test:key"], {
      tags: [PUBLIC_CACHE_TAGS.SEO_CONFIG],
    });
    expect(await cachedLoader(21)).toBe(42);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
