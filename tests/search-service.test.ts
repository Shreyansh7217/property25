import { describe, expect, it } from "vitest";
import {
  buildPublicActivePropertyWhere,
  isPubliclyVisibleProperty,
  mapPropertyToSummary,
  PUBLIC_PROPERTY_INCLUDE,
  type PublicPropertyRow,
} from "@/modules/properties/service";
import { buildPublicActiveProjectWhere } from "@/modules/projects/service";
import { filterStaticLocationTaxonomy } from "@/modules/locations/service";
import { Prisma } from "@/lib/db/types";

describe("Database Query Sanitization, Publication Rules & Search Service Tests", () => {
  it("excludes private seller credentials, email, and phone from PUBLIC_PROPERTY_INCLUDE", () => {
    const ownerSelect = PUBLIC_PROPERTY_INCLUDE.owner.select as Record<
      string,
      boolean
    >;
    expect(ownerSelect.id).toBeUndefined();
    expect(ownerSelect.fullName).toBeUndefined();
    expect(ownerSelect.roles).toBe(true);
    expect(PUBLIC_PROPERTY_INCLUDE.media.where).toEqual({
      mediaType: "IMAGE",
      moderationStatus: "APPROVED",
    });
    expect(ownerSelect.email).toBeUndefined();
    expect(ownerSelect.phone).toBeUndefined();
    expect(ownerSelect.passwordHash).toBeUndefined();
  });

  it("maps a database Property row to a typed PropertySummary without leaking private fields", () => {
    const mockDbRow: PublicPropertyRow = {
      id: "prop_db_101",
      slug: "grade-a-office-cybercity-gurugram",
      referenceCode: "BHM-2001",
      title: "Grade-A Fitted Office Suite in Cyber City",
      description: "Corner office floor plate with 45 workstations and 2 conference rooms.",
      transactionType: "COMMERCIAL",
      category: "COMMERCIAL",
      propertyType: "COMMERCIAL_OFFICE",
      status: "ACTIVE",
      ownerId: "user_owner_1",
      listedById: "user_owner_1",
      organizationId: "org_agency_1",
      projectId: null,
      locationId: "loc_ggn_1",
      categoryDefinitionId: null,
      propertyTypeDefinitionId: null,
      listingPurposeCode: null,
      fieldSchemaVersion: null,
      dynamicAttributes: null,
      price: new Prisma.Decimal(45_000_000),
      pricePerSqft: new Prisma.Decimal(18_000),
      securityDeposit: null,
      maintenanceMonthly: new Prisma.Decimal(25_000),
      isPriceNegotiable: true,
      bedrooms: null,
      bathrooms: 2,
      balconies: null,
      carpetAreaSqft: new Prisma.Decimal(2500),
      builtUpAreaSqft: new Prisma.Decimal(3100),
      superBuiltUpAreaSqft: new Prisma.Decimal(3400),
      plotAreaSqft: null,
      floorNumber: 8,
      totalFloors: 16,
      coveredParkingCount: 4,
      openParkingCount: 0,
      furnishingStatus: "FULLY_FURNISHED",
      facing: "NORTH_EAST",
      possessionStatus: "READY_TO_MOVE",
      availableFrom: null,
      propertyAgeYears: 3,
      reraRegistrationNo: "HRERA-PKL-2025-009",
      isVerified: true,
      isFeatured: true,
      isExclusive: false,
      publishedAt: new Date("2026-11-01T10:00:00Z"),
      expiresAt: null,
      createdAt: new Date("2026-11-01T09:00:00Z"),
      updatedAt: new Date("2026-11-01T10:00:00Z"),
      deletedAt: null,
      moderationReason: null,
      moderatedAt: null,
      societyName: null,
      privateAddress: null,
      publicLocationSummary: null,
      priceFrequency: null,
      contactPreference: null,
      advertiserDisplayName: null,
      highlightsText: [],
      version: 1,
      submittedAt: null,
      pausedAt: null,
      pendingRevision: null,
      pendingRevisionSubmittedAt: null,
      pendingRevisionNote: null,
      viewsTotal: 0,
      uniqueViewsTotal: 0,
      location: {
        id: "loc_ggn_1",
        slug: "dlf-cyber-city-gurugram",
        state: "Haryana",
        city: "Gurugram",
        locality: "DLF Cyber City",
        subLocality: "Phase 2",
        pincode: "122002",
        latitude: new Prisma.Decimal(28.495),
        longitude: new Prisma.Decimal(77.089),
      },
      categoryDefinition: null,
      propertyTypeDefinition: null,
      project: null,
      amenities: [],
      media: [
        {
          id: "med_1",
          url: "https://images.unsplash.com/photo-1497366216548-37526070297c",
          altText: "Office reception",
          caption: "Main workspace",
          isPrimary: true,
        },
      ],
      owner: {
        roles: ["BROKER"],
        status: "ACTIVE",
      },
      organization: {
        name: "Crest Commercial Advisory",
        type: "BROKER_AGENCY",
        status: "VERIFIED",
      },
    };

    const summary = mapPropertyToSummary(mockDbRow);

    expect(summary.id).toBe("prop_db_101");
    expect(summary.price).toBe(45_000_000);
    expect(summary.carpetAreaSqft).toBe(2500);
    expect(summary.listerType).toBe("BROKER");
    expect(summary.listerName).toBe("Crest Commercial Advisory");
    expect("ownerId" in summary).toBe(false);
    expect("deletedAt" in summary).toBe(false);
  });

  it("filters static location taxonomy accurately by query and city and returns empty array for unmatched queries", () => {
    const blrMatches = filterStaticLocationTaxonomy("White", "Bengaluru");
    expect(blrMatches.length).toBe(1);
    expect(blrMatches[0]?.locality).toBe("Whitefield");
    expect(blrMatches[0]?.source).toBe("taxonomy");

    const emptyMatches = filterStaticLocationTaxonomy(
      "NonExistentLocalityXYZ",
      "Bengaluru"
    );
    expect(emptyMatches).toEqual([]);
  });

  it("enforces active publication filters on Prisma WhereInput", () => {
    const now = new Date("2026-11-09T00:00:00Z");
    const whereClause = buildPublicActivePropertyWhere(
      { transactionType: "BUY", isFeatured: true },
      now
    );

    expect(whereClause.status).toBe("ACTIVE");
    expect(whereClause.deletedAt).toBeNull();
    expect(whereClause.AND).toContainEqual({
      transactionType: "BUY",
      isFeatured: true,
    });
    expect(whereClause.AND).toContainEqual({
      OR: [
        { organizationId: null },
        { organization: { is: { status: "VERIFIED", deletedAt: null } } },
      ],
    });
    expect(isPubliclyVisibleProperty({ status: "PENDING_MODERATION" }, now)).toBe(
      false
    );
    expect(
      isPubliclyVisibleProperty({
        status: "ACTIVE",
        organizationStatus: "PENDING_VERIFICATION",
      }, now)
    ).toBe(false);
    expect(
      isPubliclyVisibleProperty({
        status: "ACTIVE",
        ownerStatus: "ACTIVE",
        ownerDeletedAt: new Date("2026-11-01T00:00:00Z"),
      }, now)
    ).toBe(false);
  });

  it("builds project queries from the selected city, project text, price, type and bedroom filters", () => {
    const where = buildPublicActiveProjectWhere({
      city: "Bengaluru",
      localityQuery: "Whitefield",
      minBudget: 5_000_000,
      maxBudget: 25_000_000,
      propertyTypes: ["APARTMENT"],
      bedrooms: [2, 3],
    });
    const clauses = where.AND as Record<string, unknown>[];

    expect(clauses).toContainEqual({ status: { in: ["ACTIVE", "UPCOMING"] } });
    expect(clauses).toContainEqual({ deletedAt: null });
    expect(clauses).toContainEqual({
      organization: { status: "VERIFIED", deletedAt: null },
    });
    expect(clauses).toContainEqual({
      location: { city: { equals: "Bengaluru", mode: "insensitive" } },
    });
    expect(JSON.stringify(where)).toContain('"name":{"contains":"Whitefield"');
    expect(JSON.stringify(where)).toContain(
      '"price":{"gte":5000000,"lte":25000000}'
    );
    expect(JSON.stringify(where)).toContain('"propertyType":{"in":["APARTMENT"]}');
    expect(JSON.stringify(where)).toContain('"bedrooms":{"in":[2,3]}');
  });
});

