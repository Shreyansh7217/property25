vi.mock("@/modules/accounts/phone", () => ({canReadRestrictedProperty:vi.fn(async(actor)=>Boolean(actor?.isAuthenticated)),assertRestrictedPropertyAccess:vi.fn(async()=>{})}));
vi.mock("@/modules/accounts/leads", () => ({capturePotentialLead:vi.fn(async()=>{}),recordUserInterest:vi.fn(async()=>{})}));
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockedPrisma,
  databaseConfigured,
  mockedGetCurrentActor,
} = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    property: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    organizationMembership: {
      findFirst: vi.fn(),
    },
    savedProperty: {
      findUnique: vi.fn(),
    },
    propertyTypeDefinition: {
      findFirst: vi.fn(),
    },
    cmsPage: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
    auditLog: {
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
  databaseConfigured: vi.fn(),
  mockedGetCurrentActor: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getCurrentActor: mockedGetCurrentActor,
  };
});

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { GET as getPublicDetailRoute } from "@/app/api/properties/[slug]/route";
import { GET as getRelatedRoute } from "@/app/api/properties/[slug]/related/route";
import {
  GET as adminGetPropertyRoute,
  PATCH as adminPatchPropertyRoute,
} from "@/app/api/admin/properties/[id]/route";
import {
  buildAreaBreakdown,
  buildDynamicAttributeSections,
  buildPropertyHighlights,
  categorizePropertyMedia,
  sanitizePublicAdvertiser,
} from "@/lib/property/detail-helpers";
import {
  getDemoPropertyDetailBySlug,
  listAllDemoPropertyDetails,
} from "@/lib/property/demo-details";
import { getPublishedPropertyDetailCmsConfig } from "@/modules/cms/service";
import {
  DETAIL_PROPERTY_INCLUDE,
  getPublicPropertyDetailBySlug,
  getRelatedPropertiesForDetail,
} from "@/modules/properties/detail-service";
import { resolvePropertyFieldRecords } from "@/modules/taxonomy/field-engine";
import { cmsPageInputSchema, cmsSectionSchema } from "@/validations/cms";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

const buyerActor: AuthorizationActor = {
  userId: "buyer-user-1",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const ownerActor: AuthorizationActor = {
  userId: "owner-user-1",
  roles: ["OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

const adminActor: AuthorizationActor = {
  userId: "admin-user-1",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "ADMIN",
};

function makeFakeDbPropertyRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "prop-db-100",
    slug: "luxury-3-bhk-indiranagar-bengaluru",
    referenceCode: "BHM-10099",
    title: "3 BHK Corner Sky Apartment in Indiranagar",
    description:
      "Spacious cross-ventilated 3 BHK residence overlooking landscaped gardens with dedicated EV car parking.",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    status: "ACTIVE",
    ownerId: "owner-user-1",
    listedById: "owner-user-1",
    organizationId: "org-1",
    projectId: null,
    locationId: "loc-1",
    categoryDefinitionId: "cat-res",
    propertyTypeDefinitionId: "pt-apt",
    listingPurposeCode: "BUY",
    fieldSchemaVersion: 2,
    dynamicAttributes: {
      lift_count: 2,
      corner_unit: true,
      internalNotes: "SHOULD_NEVER_APPEAR_PUBLICLY",
    },
    price: 28_500_000,
    pricePerSqft: 14_250,
    securityDeposit: null,
    maintenanceMonthly: 6500,
    isPriceNegotiable: true,
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    carpetAreaSqft: 1580,
    builtUpAreaSqft: 1850,
    superBuiltUpAreaSqft: 2000,
    plotAreaSqft: null,
    floorNumber: 9,
    totalFloors: 18,
    coveredParkingCount: 2,
    openParkingCount: 0,
    furnishingStatus: "SEMI_FURNISHED",
    facing: "EAST",
    possessionStatus: "READY_TO_MOVE",
    availableFrom: null,
    propertyAgeYears: 1,
    reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/210912",
    isVerified: true,
    isFeatured: true,
    isExclusive: false,
    publishedAt: new Date("2026-10-01T10:00:00.000Z"),
    expiresAt: null,
    deletedAt: null,
    moderationReason: null,
    moderatedAt: null,
    createdAt: new Date("2026-09-28T10:00:00.000Z"),
    updatedAt: new Date("2026-10-02T10:00:00.000Z"),
    location: {
      id: "loc-1",
      country: "India",
      state: "Karnataka",
      city: "Bengaluru",
      locality: "Indiranagar",
      subLocality: "100 Feet Road",
      pincode: "560038",
      latitude: 12.9784,
      longitude: 77.6408,
      cityRef: { slug: "bengaluru", name: "Bengaluru" },
      localityRef: { slug: "indiranagar", name: "Indiranagar" },
      subLocalityRef: null,
    },
    categoryDefinition: { code: "RESIDENTIAL", name: "Residential", slug: "residential" },
    propertyTypeDefinition: { id: "pt-apt", code: "APARTMENT", name: "Apartment", slug: "apartment" },
    project: null,
    owner: {
      id: "owner-user-1",
      fullName: "Rohan Mehta",
      roles: ["BROKER"],
      status: "ACTIVE",
      deletedAt: null,
      businessVerification: [{ type: "BROKER", status: "VERIFIED" }],
    },
    listedBy: {
      id: "owner-user-1",
      fullName: "Rohan Mehta",
      roles: ["BROKER"],
      businessVerification: [{ type: "BROKER", status: "VERIFIED" }],
    },
    organization: {
      id: "org-1",
      name: "Mehta Skyline Estates",
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      deletedAt: null,
      reraRegistrationNo: "KA-AG-0091",
      headquartersCity: "Bengaluru",
      establishedYear: 2014,
      logoUrl: null,
    },
    media: [
      {
        id: "m-2",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Living room",
        caption: "Living area",
        mediaType: "IMAGE",
        sortOrder: 1,
        isPrimary: false,
        width: 1200,
        height: 800,
        mediaCategory: "Living Room",
        floorPlanTitle: null,
        floorPlanAreaSqft: null,
      },
      {
        id: "m-1",
        url: "/images/categories/residential-apartments.jpg",
        altText: "Building facade",
        caption: "Tower facade",
        mediaType: "IMAGE",
        sortOrder: 0,
        isPrimary: true,
        width: 1200,
        height: 800,
        mediaCategory: "Exterior",
        floorPlanTitle: null,
        floorPlanAreaSqft: null,
      },
      {
        id: "m-fp-1",
        url: "/images/categories/builder-floors.jpg",
        altText: "3 BHK floor plan",
        caption: "East facing corner layout",
        mediaType: "FLOOR_PLAN",
        sortOrder: 2,
        isPrimary: false,
        width: 1000,
        height: 750,
        mediaCategory: "Floor Plans",
        floorPlanTitle: "3 BHK East Facing Plan",
        floorPlanAreaSqft: 1580,
      },
    ],
    amenities: [
      { id: "am-1", code: "POWER_BACKUP", name: "Power Backup", category: "Utilities", iconName: "zap" },
      { id: "am-2", code: "CLUBHOUSE", name: "Clubhouse", category: "Leisure", iconName: "building" },
    ],
    ...overrides,
  };
}

describe("Prompt 08 Tests A-H: Property Detail Architecture, Privacy, Auth, Specs & CMS", () => {
  const originalEnv = process.env.NODE_ENV;
  const originalDemoFlag = process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW;

  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    mockedPrisma.propertyTypeDefinition.findFirst.mockResolvedValue(null);
    mockedPrisma.property.count.mockResolvedValue(2);
    mockedPrisma.savedProperty.findUnique.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalEnv ?? "test");
    if (originalDemoFlag === undefined) {
      delete process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW;
    } else {
      process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW = originalDemoFlag;
    }
  });

  it("Test A: excludes private owner/org PII from DETAIL_PROPERTY_INCLUDE and public DTO", async () => {
    const ownerSelect = DETAIL_PROPERTY_INCLUDE.owner.select as Record<string, unknown>;
    const listerSelect = DETAIL_PROPERTY_INCLUDE.listedBy.select as Record<string, unknown>;
    const orgSelect = DETAIL_PROPERTY_INCLUDE.organization.select as Record<string, unknown>;

    expect(ownerSelect.email).toBeUndefined();
    expect(ownerSelect.phone).toBeUndefined();
    expect(ownerSelect.passwordHash).toBeUndefined();
    expect(listerSelect.email).toBeUndefined();
    expect(orgSelect.contactEmail).toBeUndefined();
    expect(orgSelect.contactPhone).toBeUndefined();
    expect(orgSelect.panNumber).toBeUndefined();
    expect(orgSelect.gstin).toBeUndefined();

    mockedPrisma.property.findUnique.mockResolvedValue(makeFakeDbPropertyRow());

    const res = await getPublicDetailRoute(
      new Request("http://localhost:3000/api/properties/luxury-3-bhk-indiranagar-bengaluru"),
      { params: Promise.resolve({ slug: "luxury-3-bhk-indiranagar-bengaluru" }) }
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    const serialized = JSON.stringify(body);

    expect(serialized).not.toContain("SHOULD_NEVER_APPEAR_PUBLICLY");
    expect(body.property.advertiser.displayName).toBe("Mehta Skyline Estates");
    expect(body.property.advertiser.isBusinessVerified).toBe(true);
    expect(body.property.advertiser.activeListingsCount).toBe(2);
    expect(body.property.advertiser.email).toBeUndefined();
    expect(body.property.advertiser.phone).toBeUndefined();
    expect(body.property.categorizedMedia.photos).toHaveLength(0);
    expect(body.property.requiresPhoneVerification).toBe(true);
    expect(body.property.categorizedMedia.floorPlans).toHaveLength(0);
    expect(body.property.categorizedMedia.videos).toHaveLength(0);
    expect(body.property.categorizedMedia.virtualTours).toHaveLength(0);
  });

  it("Test B: hides DRAFT/REJECTED/deleted properties with 404 for guests & unrelated users, allows owner preview", async () => {
    const draftRow = makeFakeDbPropertyRow({ status: "DRAFT", publishedAt: null });
    mockedPrisma.property.findUnique.mockResolvedValue(draftRow);

    // 1. Guest blocked with 404 even with ?preview=true
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const guestRes = await getPublicDetailRoute(
      new Request("http://localhost:3000/api/properties/luxury-3-bhk-indiranagar-bengaluru?preview=true"),
      { params: Promise.resolve({ slug: "luxury-3-bhk-indiranagar-bengaluru" }) }
    );
    expect(guestRes.status).toBe(404);

    // 2. Unrelated buyer blocked with 404
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    mockedPrisma.organizationMembership.findFirst.mockResolvedValue(null);
    const otherRes = await getPublicDetailRoute(
      new Request("http://localhost:3000/api/properties/luxury-3-bhk-indiranagar-bengaluru?preview=true"),
      { params: Promise.resolve({ slug: "luxury-3-bhk-indiranagar-bengaluru" }) }
    );
    expect(otherRes.status).toBe(404);

    // 3. Listing owner gets 200 preview=true with Cache-Control: no-store
    mockedGetCurrentActor.mockResolvedValue(ownerActor);
    const ownerRes = await getPublicDetailRoute(
      new Request("http://localhost:3000/api/properties/luxury-3-bhk-indiranagar-bengaluru?preview=true"),
      { params: Promise.resolve({ slug: "luxury-3-bhk-indiranagar-bengaluru" }) }
    );
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.headers.get("Cache-Control")).toBe("private, no-store");
    const ownerBody = await ownerRes.json();
    expect(ownerBody.property.isPreviewMode).toBe(true);

    // 4. Soft-deleted records always return 404 even with moderator role
    mockedPrisma.property.findUnique.mockResolvedValue(
      makeFakeDbPropertyRow({ deletedAt: new Date() })
    );
    await expect(
      getPublicPropertyDetailBySlug("luxury-3-bhk-indiranagar-bengaluru", {
        actor: adminActor,
        allowDraftPreview: true,
      })
    ).rejects.toThrow(/not found/i);
  });

  it("Test C & D: adapts highlights, multi-unit breakdown, dynamic attributes & media cleanly by property category", () => {
    // 1. Residential Plot (must omit bedrooms/furnishing, include plot units & road width)
    const plotHighlights = buildPropertyHighlights({
      transactionType: "PLOT",
      category: "PLOT_LAND",
      propertyType: "RESIDENTIAL_PLOT",
      bedrooms: 0,
      plotAreaSqft: 2700,
      facing: "NORTH_EAST",
      possessionStatus: "READY_TO_MOVE",
      publicSpecs: { roadWidthFt: 60, ownershipType: "FREEHOLD" },
    });
    expect(plotHighlights.some((h) => h.key === "configuration")).toBe(false);
    expect(plotHighlights.some((h) => h.key === "furnishing")).toBe(false);
    expect(plotHighlights.find((h) => h.key === "plot-area")?.value).toContain("300 sq.yd.");

    // 2. Commercial Office (shows workstations/cabins & carpet area, omits BHK)
    const officeHighlights = buildPropertyHighlights({
      transactionType: "COMMERCIAL",
      category: "COMMERCIAL",
      propertyType: "COMMERCIAL_OFFICE",
      carpetAreaSqft: 3200,
      floorNumber: 7,
      totalFloors: 14,
      furnishingStatus: "FULLY_FURNISHED",
      possessionStatus: "READY_TO_MOVE",
      publicSpecs: { workstations: 45, cabins: 3 },
    });
    expect(officeHighlights.some((h) => h.key === "configuration")).toBe(false);
    expect(officeHighlights.find((h) => h.key === "workstations")?.value).toBe("45 Seats");

    // 3. Area Breakdown calculation
    const breakdown = buildAreaBreakdown({
      price: 20_000_000,
      pricePerSqft: 10_000,
      transactionType: "BUY",
      carpetAreaSqft: 1500,
      superBuiltUpAreaSqft: 2000,
    });
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0]?.sqYd).toBe(167);
    // The stored ₹10,000 rate is ₹2 Cr / 2,000 sq.ft. super built-up, so carpet is ₹13,333.
    expect(breakdown[0]?.rateLabel).toContain("13,333");
    expect(breakdown[1]?.rateLabel).toContain("10,000");

    // 4. Taxonomy dynamic field resolution + grouping
    const resolved = resolvePropertyFieldRecords(
      [
        {
          id: "ptf-1",
          fieldDefinitionId: "fd-1",
          applicablePurposeCodes: ["BUY"],
          labelOverride: null,
          sectionName: "commercial",
          isRequired: false,
          isVisible: true,
          isSearchable: true,
          isFilterable: true,
          displayOrder: 1,
          defaultValue: null,
          allowedOptionValues: [],
          visibilityCondition: null,
          schemaVersion: 1,
          fieldDefinition: {
            id: "fd-1",
            key: "workstations",
            label: "Workstation Capacity",
            description: null,
            groupKey: "commercial",
            dataType: "NUMBER",
            controlType: "NUMBER",
            validationSchema: null,
            unitType: "Seats",
            placeholder: null,
            helpText: null,
            status: "ACTIVE",
            options: [],
          },
        },
      ],
      { purpose: "BUY", values: { workstations: 48 } }
    );
    const sections = buildDynamicAttributeSections(resolved, {
      workstations: 48,
      pantry: "WET_PANTRY",
      internalNotes: "SECRET",
    });
    expect(sections.find((s) => s.sectionName === "Commercial Readiness")?.fields[0]?.displayValue).toBe("48 Seats");
    expect(JSON.stringify(sections)).not.toContain("SECRET");

    // 5. Categorize Media: handles photos, PDF vs image floor plans, omits unprovided streams
    const categorized = categorizePropertyMedia([
      {
        id: "p1",
        url: "/images/categories/residential-apartments.jpg",
        altText: "Front",
        mediaType: "IMAGE",
        mediaCategory: "Exterior",
        isPrimary: true,
        sortOrder: 0,
      },
      {
        id: "fp1",
        url: "https://cdn.example.com/layout.pdf",
        altText: "PDF plan",
        mediaType: "FLOOR_PLAN",
        isPrimary: false,
        sortOrder: 1,
      },
    ]);
    expect(categorized.photos).toHaveLength(1);
    expect(categorized.photoCategories).toEqual(["Exterior"]);
    expect(categorized.floorPlans).toHaveLength(1);
    expect(categorized.videos).toHaveLength(0);
    expect(categorized.virtualTours).toHaveLength(0);
  });

  it("Test E: fetches related active properties with tiered fallback and excludes current listing", async () => {
    const activeDetailRow = makeFakeDbPropertyRow();
    mockedPrisma.property.findUnique.mockResolvedValue(activeDetailRow);
    const relatedRow = makeFakeDbPropertyRow({
      id: "prop-db-202",
      slug: "2-bhk-hal-indiranagar",
      title: "2 BHK Adjacent Residence",
      bedrooms: 2,
      price: 18_500_000,
    });
    mockedPrisma.property.findMany.mockResolvedValueOnce([relatedRow]);

    const res = await getRelatedRoute(
      new Request("http://localhost:3000/api/properties/luxury-3-bhk-indiranagar-bengaluru/related?limit=4"),
      { params: Promise.resolve({ slug: "luxury-3-bhk-indiranagar-bengaluru" }) }
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe("prop-db-202");

    // Direct helper verification
    const detailDto = await getPublicPropertyDetailBySlug("luxury-3-bhk-indiranagar-bengaluru");
    mockedPrisma.property.findMany.mockResolvedValueOnce([relatedRow]);
    const list = await getRelatedPropertiesForDetail(detailDto, 3);
    expect(list).toHaveLength(1);
    expect(mockedPrisma.property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "ACTIVE",
          deletedAt: null,
          AND: expect.arrayContaining([
            expect.objectContaining({
              id: { not: detailDto.id },
              category: detailDto.category,
              transactionType: detailDto.transactionType,
            }),
          ]),
        }),
      })
    );
  });

  it("Test F: enforces admin RBAC/CSRF on PATCH /api/admin/properties/[id] and creates AuditLog", async () => {
    // 1. Unauthenticated / Buyer blocked
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const forbiddenRes = await adminPatchPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({ title: "Updated Title" }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(forbiddenRes.status).toBe(403);

    // 2. Authorized Admin update recalculates rate, persists moderationReason, writes AuditLog
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    mockedPrisma.$transaction.mockImplementation(async (callback) => {
      const tx = {
        property: {
          findUnique: vi.fn().mockResolvedValue({
            id: "prop-1",
            slug: "3-bhk-sample",
            title: "Old Title",
            description: "Old full property description text.",
            price: 20_000_000,
            isPriceNegotiable: false,
            isVerified: false,
            isFeatured: false,
            reraRegistrationNo: null,
            carpetAreaSqft: 1000,
            builtUpAreaSqft: null,
            superBuiltUpAreaSqft: null,
            plotAreaSqft: null,
            transactionType: "BUY",
            deletedAt: null,
          }),
          update: vi.fn().mockResolvedValue({
            id: "prop-1",
            slug: "3-bhk-sample",
            title: "Updated Verified Sky Residence",
            description: "Old full property description text.",
            price: 25_000_000,
            pricePerSqft: 25_000,
            isPriceNegotiable: true,
            isVerified: true,
            isFeatured: false,
            reraRegistrationNo: "PRM/GGM/2026/001",
            moderationReason: "Verified RERA docs",
            moderatedAt: new Date("2026-11-16T10:00:00Z"),
            updatedAt: new Date("2026-11-16T10:00:00Z"),
          }),
        },
        auditLog: {
          create: vi.fn().mockResolvedValue({ id: "audit-1" }),
        },
      };
      const result = await callback(tx);
      expect(tx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: "PROPERTY_ADMIN_METADATA_UPDATED",
            entityType: "Property",
            entityId: "prop-1",
            actorId: "admin-user-1",
          }),
        })
      );
      return result;
    });

    const okRes = await adminPatchPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          title: "Updated Verified Sky Residence",
          price: 25_000_000,
          isVerified: true,
          isPriceNegotiable: true,
          reraRegistrationNo: "PRM/GGM/2026/001",
          reason: "Verified RERA docs",
        }),
      }),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(okRes.status).toBe(200);
    const updatedBody = await okRes.json();
    expect(updatedBody.property.pricePerSqft).toBe(25_000);
    expect(updatedBody.property.isVerified).toBe(true);

    // 3. Also test GET /api/admin/properties/[id] preserves existing status guard for non-admin
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const adminGetForbidden = await adminGetPropertyRoute(
      new Request("http://localhost:3000/api/admin/properties/prop-1"),
      { params: Promise.resolve({ id: "prop-1" }) }
    );
    expect(adminGetForbidden.status).toBe(403);
  });

  it("Test G & H: validates PROPERTY_DETAIL_CONFIG CMS contract & keeps Demo Detail isolated cleanly", async () => {
    const validSection = cmsSectionSchema.safeParse({
      key: "property-detail-config",
      type: "PROPERTY_DETAIL_CONFIG",
      heading: "Property Detail Config",
      sortOrder: 0,
      isEnabled: true,
      assetId: null,
      payload: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
    });
    expect(validSection.success).toBe(true);

    const reservedSlugCheck = cmsPageInputSchema.safeParse({
      slug: "property",
      title: "Should Fail",
      sections: [],
    });
    expect(reservedSlugCheck.success).toBe(false);

    mockedPrisma.cmsPage.findFirst.mockResolvedValue({
      id: "cms-pd-1",
      slug: "property-details",
      publishedSlug: "property-details",
      publishedVersion: 1,
      publishedAt: new Date("2026-11-16T08:00:00Z"),
      status: "PUBLISHED",
      deletedAt: null,
      publishedContent: {
        slug: "property-details",
        title: "Property Details Config",
        summary: "Custom summary",
        seoTitle: null,
        seoDescription: null,
        canonicalUrl: null,
        noIndex: true,
        sections: [
          {
            key: "property-detail-config",
            type: "PROPERTY_DETAIL_CONFIG",
            heading: "Config",
            sortOrder: 0,
            isEnabled: true,
            assetId: null,
            payload: {
              ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
              headings: {
                ...DEFAULT_PROPERTY_DETAIL_CMS_CONFIG.headings,
                relatedHeading: "Custom Nearby Picks",
              },
            },
          },
          {
            key: "pd-faq",
            type: "FAQ",
            heading: "FAQs",
            sortOrder: 1,
            isEnabled: true,
            assetId: null,
            payload: {
              items: [{ question: "Q1?", answer: "A1." }],
            },
          },
        ],
      },
    });

    const cmsBundle = await getPublishedPropertyDetailCmsConfig();
    expect(cmsBundle.config.headings.relatedHeading).toBe("Custom Nearby Picks");
    expect(cmsBundle.faqs).toHaveLength(1);

    // Demo detail inspection
    const allDemos = listAllDemoPropertyDetails();
    expect(allDemos.length).toBeGreaterThanOrEqual(5);
    const plotDemo = getDemoPropertyDetailBySlug("sample-residential-plot-noida-preview");
    expect(plotDemo).not.toBeNull();
    expect(plotDemo?.isDemoPreview).toBe(true);
    expect(plotDemo?.isVerified).toBe(false);
    expect(plotDemo?.reraRegistrationNo).toBeNull();
    expect(plotDemo?.location.hasCoordinates).toBe(false);
    expect(sanitizePublicAdvertiser({ activeListingsCount: 0 }).isBusinessVerified).toBe(false);

    // Strictly disabled in production when NEXT_PUBLIC_ENABLE_DEMO_PREVIEW != "true"
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW;
    expect(getDemoPropertyDetailBySlug("sample-residential-plot-noida-preview")).toBeNull();
  });
});
