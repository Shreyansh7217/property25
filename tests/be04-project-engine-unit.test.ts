import { describe, expect, it } from "vitest";
import {
  constructionUpdateCreateSchema,
  detectDeveloperDuplicates,
  developerCreateSchema,
  projectCreateSchema,
  projectMediaCreateSchema,
  projectPhaseCreateSchema,
  projectReraRecordSchema,
  projectTowerCreateSchema,
  projectTypeSupportsTowers,
  unitConfigurationCreateSchema,
  validateProjectForPublication,
  validatePropertyProjectLink,
} from "@/lib/projects/domain-validation";
import {
  assertAdminProjectManagementAccess,
  ProjectRolloutLockedError,
} from "@/lib/projects/rollout-gate";
import type { AuthorizationActor } from "@/lib/auth/session";

const SUPER_ADMIN_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "admin_1",
  roles: ["SUPER_ADMIN"],
  organizations: [],
  activeRole: "SUPER_ADMIN",
};

const BUILDER_ACTOR: AuthorizationActor = {
  isAuthenticated: true,
  userId: "builder_1",
  roles: ["BUILDER"],
  organizations: [{ organizationId: "org_1", role: "OWNER", isActive: true }],
  activeRole: "BUILDER",
};

const GUEST_ACTOR: AuthorizationActor = {
  isAuthenticated: false,
  userId: null,
  roles: ["GUEST"],
  organizations: [],
  activeRole: null,
};

describe("BE-04 Phase 47 — Projects, Developers, Towers, Configs, Media & RERA Unit Tests", () => {
  it("1. validates creating a valid Developer with legal vs display name", () => {
    const parsed = developerCreateSchema.parse({
      name: "Prestige Horizon Estates",
      legalName: "Prestige Horizon Infrastructure Pvt. Ltd.",
      headquartersCity: "Bengaluru",
      establishedYear: 2005,
      websiteUrl: "https://prestigehorizon.example.in",
      operatingCities: ["Bengaluru", "Hyderabad"],
      status: "VERIFIED",
    });

    expect(parsed.name).toBe("Prestige Horizon Estates");
    expect(parsed.legalName).toBe("Prestige Horizon Infrastructure Pvt. Ltd.");
    expect(parsed.operatingCities).toEqual(["Bengaluru", "Hyderabad"]);
  });

  it("2. detects exact duplicate Developer conflicts and flags similar review candidates without auto-merging", () => {
    const existing = [
      {
        id: "dev_1",
        name: "Singhania Skyline Developers",
        legalName: "Singhania Skyline Developers Pvt. Ltd.",
        slug: "singhania-skyline-developers",
        websiteUrl: "https://singhaniaskyline.example.in",
        aliases: ["Skyline Group"],
      },
    ];

    const exact = detectDeveloperDuplicates(
      { name: "Singhania Skyline Developers" },
      existing
    );
    expect(exact.exactConflict?.id).toBe("dev_1");

    const similarByDomain = detectDeveloperDuplicates(
      {
        name: "Singhania Urban Homes",
        websiteUrl: "https://www.singhaniaskyline.example.in/urban",
      },
      existing
    );
    expect(similarByDomain.exactConflict).toBeNull();
    expect(similarByDomain.similarCandidates).toHaveLength(1);
    expect(similarByDomain.similarCandidates[0]?.reason).toContain("Shares official website domain");

    const similarByAlias = detectDeveloperDuplicates(
      { name: "Skyline Group" },
      existing
    );
    expect(similarByAlias.similarCandidates).toHaveLength(1);
  });

  it("3–6. validates Project creation, rejects missing developer/city IDs, invalid coordinates, and enforces pricing", () => {
    const valid = projectCreateSchema.parse({
      name: "Horizon Greens Enclave",
      slug: "horizon-greens-enclave-whitefield",
      organizationId: "dev_valid_1",
      projectType: "VILLA_COMMUNITY",
      propertyCategories: ["RESIDENTIAL"],
      cityId: "city_blr",
      localityId: "loc_whitefield",
      description:
        "Low-density residential community featuring green courtyards and documented specifications.",
      possessionStatus: "UNDER_CONSTRUCTION",
      pricingMode: "RANGE",
      priceRangeMin: 18500000,
      priceRangeMax: 34000000,
      latitude: 12.9698,
      longitude: 77.75,
    });
    expect(valid.slug).toBe("horizon-greens-enclave-whitefield");

    // 4. Invalid Developer ID
    expect(() =>
      projectCreateSchema.parse({
        ...valid,
        organizationId: "",
      })
    ).toThrow();

    // 5. Invalid City ID & reversed coordinates
    expect(() =>
      projectCreateSchema.parse({
        ...valid,
        cityId: "",
      })
    ).toThrow();

    expect(() =>
      projectCreateSchema.parse({
        ...valid,
        latitude: 77.75, // reversed!
        longitude: 12.9698,
      })
    ).toThrow(/reversed/i);

    // 6. Invalid slug format rejected
    expect(() =>
      projectCreateSchema.parse({
        ...valid,
        slug: "Invalid Slug With Spaces!",
      })
    ).toThrow();
  });

  it("7 & 8. validates Project Phase (separate RERA vs marketing) and Tower rules (blocks towers on plotted developments)", () => {
    const phase = projectPhaseCreateSchema.parse({
      phaseName: "Phase 1 — East Wing",
      phaseNumber: 1,
      phaseStatus: "ACTIVE",
      isReraRegisteredSeparately: true,
      reraRegistrationNo: "PRM/KA/RERA/TEST/001",
      reraVerificationStatus: "NOT_CHECKED",
    });
    expect(phase.isReraRegisteredSeparately).toBe(true);

    // Cannot mark phase RERA VERIFIED without registration number
    expect(() =>
      projectPhaseCreateSchema.parse({
        phaseName: "Phase 2",
        phaseNumber: 2,
        reraVerificationStatus: "VERIFIED",
      })
    ).toThrow();

    const tower = projectTowerCreateSchema.parse({
      name: "Tower A",
      totalFloors: 18,
      totalUnits: 144,
      towerType: "HIGH_RISE",
      possessionStatus: "UNDER_CONSTRUCTION",
    });
    expect(tower.totalFloors).toBe(18);

    // Plotted & industrial developments do not force apartment tower hierarchy
    expect(projectTypeSupportsTowers("RESIDENTIAL_APARTMENT")).toBe(true);
    expect(projectTypeSupportsTowers("PLOTTED_DEVELOPMENT")).toBe(false);
    expect(projectTypeSupportsTowers("INDUSTRIAL_PARK")).toBe(false);
  });

  it("9–11. validates Unit Configurations (residential & plotted/commercial) and rejects invalid area or ₹0 price", () => {
    const resConfig = unitConfigurationCreateSchema.parse({
      configurationLabel: "3 BHK Corner Classic",
      propertyCategory: "RESIDENTIAL",
      propertyType: "APARTMENT",
      bhkConfig: 3,
      carpetAreaSqft: 1480,
      builtUpAreaSqft: 1720,
      pricingMode: "RANGE",
      priceMin: 16500000,
      priceMax: 19200000,
    });
    expect(resConfig.carpetAreaSqft).toBe(1480);

    const plotConfig = unitConfigurationCreateSchema.parse({
      configurationLabel: "40x60 Corner Residential Plot",
      propertyCategory: "LAND_PLOTS",
      propertyType: "RESIDENTIAL_PLOT",
      bhkConfig: null,
      plotAreaSqft: 2400,
      areaUnit: "SQFT",
      pricingMode: "PRICE_ON_REQUEST",
    });
    expect(plotConfig.plotAreaSqft).toBe(2400);

    // 10. Invalid area: missing area OR built-up < carpet OR negative area
    expect(() =>
      unitConfigurationCreateSchema.parse({
        configurationLabel: "Missing Area",
        propertyType: "APARTMENT",
        pricingMode: "PRICE_ON_REQUEST",
      })
    ).toThrow(/area/i);

    expect(() =>
      unitConfigurationCreateSchema.parse({
        configurationLabel: "Impossible Area",
        propertyType: "APARTMENT",
        carpetAreaSqft: 1500,
        builtUpAreaSqft: 1200,
        pricingMode: "PRICE_ON_REQUEST",
      })
    ).toThrow(/smaller than carpet area/i);

    // 11. Invalid price: ₹0, max < min, or RANGE missing max
    expect(() =>
      unitConfigurationCreateSchema.parse({
        configurationLabel: "Zero Price",
        propertyType: "APARTMENT",
        carpetAreaSqft: 1200,
        pricingMode: "EXACT",
        priceMin: 0,
      })
    ).toThrow();

    expect(() =>
      unitConfigurationCreateSchema.parse({
        configurationLabel: "Inverted Price Range",
        propertyType: "APARTMENT",
        carpetAreaSqft: 1200,
        pricingMode: "RANGE",
        priceMin: 20000000,
        priceMax: 15000000,
      })
    ).toThrow(/lower than min price/i);
  });

  it("12–14. validates Floor Plans, Brochures, Gallery authenticity, and rejects unsafe or competitor media URLs", () => {
    const floorPlan = projectMediaCreateSchema.parse({
      title: "3 BHK Typical Floor Plan",
      url: "https://res.cloudinary.com/demo/image/upload/v1/plan-3bhk.png",
      mediaKind: "FLOOR_PLAN",
      mediaAuthenticity: "SANCTIONED_DRAWING",
      visibility: "PUBLIC_APPROVED",
      configurationId: "cfg_1",
    });
    expect(floorPlan.mediaKind).toBe("FLOOR_PLAN");

    const brochure = projectMediaCreateSchema.parse({
      title: "Official Project Brochure (EN)",
      url: "https://res.cloudinary.com/demo/raw/upload/v1/brochure.pdf",
      mediaKind: "BROCHURE",
      mediaAuthenticity: "OFFICIAL_DOCUMENT",
      language: "English",
      documentVersion: "v1.0",
      visibility: "PUBLIC_APPROVED",
    });
    expect(brochure.visibility).toBe("PUBLIC_APPROVED");

    // 14. Invalid media references rejected
    expect(() =>
      projectMediaCreateSchema.parse({
        title: "XSS URL",
        url: "javascript:alert(1)",
        mediaKind: "GALLERY",
      })
    ).toThrow();

    expect(() =>
      projectMediaCreateSchema.parse({
        title: "Scraped Competitor Photo",
        url: "https://static.99acres.com/scraped/img.jpg",
        mediaKind: "GALLERY",
      })
    ).toThrow(/restricted external marketplace/i);

    // Architectural rendering CANNOT be mislabeled as an actual construction photo
    expect(() =>
      projectMediaCreateSchema.parse({
        title: "Fake Construction Photo",
        url: "https://res.cloudinary.com/demo/image/upload/v1/render.jpg",
        mediaKind: "CONSTRUCTION_PHOTO",
        mediaAuthenticity: "ARCHITECTURAL_RENDERING",
      })
    ).toThrow(/ACTUAL_PHOTOGRAPH/i);

    // Construction update requires factual source attribution
    const update = constructionUpdateCreateSchema.parse({
      observationDate: "2026-11-20T00:00:00.000Z",
      title: "Tower A 10th Slab Completed",
      statusDescription: "Concrete pouring for the 10th floor slab completed per site inspection.",
      milestoneStage: "SUPERSTRUCTURE",
      informationKind: "OBSERVED_SITE_FACT",
      source: "Site Engineering Inspection Log #42",
      publicationStatus: "DRAFT",
    });
    expect(update.informationKind).toBe("OBSERVED_SITE_FACT");
  });

  it("15. enforces genuine RERA governance — blocks fabricated VERIFIED status without source and timestamp", () => {
    expect(() =>
      projectReraRecordSchema.parse({
        registrationNumber: "PRM/KA/RERA/TEST/999",
        registrationState: "Karnataka",
        reraAuthority: "Karnataka Real Estate Regulatory Authority (K-RERA)",
        verificationStatus: "VERIFIED",
        // Missing verificationSource & lastCheckedAt -> MUST REJECT!
      })
    ).toThrow(/verificationSource/i);

    const validNotChecked = projectReraRecordSchema.parse({
      registrationNumber: "PRM/KA/RERA/TEST/999",
      registrationState: "Karnataka",
      reraAuthority: "Karnataka Real Estate Regulatory Authority (K-RERA)",
      verificationStatus: "NOT_CHECKED",
    });
    expect(validNotChecked.verificationStatus).toBe("NOT_CHECKED");

    const validVerified = projectReraRecordSchema.parse({
      registrationNumber: "PRM/KA/RERA/1251/446/PR/240115/006512",
      registrationState: "Karnataka",
      reraAuthority: "Karnataka Real Estate Regulatory Authority (K-RERA)",
      verificationStatus: "VERIFIED",
      verificationSource: "Verified directly on rera.karnataka.gov.in registry lookup",
      lastCheckedAt: "2026-11-25T09:00:00.000Z",
    });
    expect(validVerified.verificationStatus).toBe("VERIFIED");
  });

  it("16. validates Project Publication Eligibility strictly before publishing", () => {
    const incomplete = validateProjectForPublication({
      name: "Test Project",
      slug: "test-project",
      description: "Too short",
      developerStatus: "PENDING_VERIFICATION",
      hasValidLocation: false,
      coverImageUrl: null,
      publicMediaCount: 0,
      reraRecords: [{ registrationNumber: "BAD-01", verificationStatus: "NOT_FOUND" }],
    });
    expect(incomplete.eligible).toBe(false);
    expect(incomplete.errors.length).toBeGreaterThanOrEqual(4);

    const ready = validateProjectForPublication({
      name: "Horizon Greens Phase 1",
      slug: "horizon-greens-phase-1-bengaluru",
      description:
        "Verified residential enclave in Whitefield with documented RERA disclosure and transparent configurations.",
      developerStatus: "VERIFIED",
      hasValidLocation: true,
      coverImageUrl: "/images/categories/independent-villas.jpg",
      priceRangeMin: 16500000,
      priceRangeMax: 48000000,
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/240115/006512",
    });
    expect(ready.eligible).toBe(true);
    expect(ready.errors).toEqual([]);
  });

  it("17. blocks unauthorized actors (Guest 401, Builder 403) and enforces default-deny rollout gate for Super Admin", () => {
    expect(() => assertAdminProjectManagementAccess(GUEST_ACTOR)).toThrow(
      /authentication is required/i
    );
    // Builder accounts MUST NOT be auto-authorized for Super Admin Project Management
    expect(() => assertAdminProjectManagementAccess(BUILDER_ACTOR)).toThrow(
      /Builder Dashboard remains locked/i
    );
    // Super Admin is blocked by default-deny rollout gate when ENABLE_ADMIN_PROJECT_MANAGEMENT is unset
    const prev = process.env.ENABLE_ADMIN_PROJECT_MANAGEMENT;
    delete process.env.ENABLE_ADMIN_PROJECT_MANAGEMENT;
    try {
      expect(() => assertAdminProjectManagementAccess(SUPER_ADMIN_ACTOR)).toThrow(
        ProjectRolloutLockedError
      );
    } finally {
      if (prev !== undefined) process.env.ENABLE_ADMIN_PROJECT_MANAGEMENT = prev;
    }
  });

  it("18 & 19. validates Property-to-Project compatibility and prevents incompatible city/category/tower links", () => {
    const validLink = validatePropertyProjectLink({
      propertyCity: "Bengaluru",
      propertyCategory: "RESIDENTIAL",
      project: {
        id: "proj_1",
        organizationId: "dev_1",
        status: "ACTIVE",
        deletedAt: null,
        city: "Bengaluru",
        propertyCategories: ["RESIDENTIAL"],
      },
      towerProjectId: "proj_1",
      configurationProjectId: "proj_1",
    });
    expect(validLink.valid).toBe(true);

    const mismatchLink = validatePropertyProjectLink({
      propertyCity: "Mumbai",
      propertyCategory: "COMMERCIAL",
      project: {
        id: "proj_1",
        organizationId: "dev_1",
        status: "ACTIVE",
        deletedAt: null,
        city: "Bengaluru",
        propertyCategories: ["RESIDENTIAL"],
      },
      towerProjectId: "proj_other",
    });
    expect(mismatchLink.valid).toBe(false);
    expect(mismatchLink.errors).toHaveLength(3);
  });
});
