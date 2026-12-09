import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    propertyCategoryDefinition: { findMany: vi.fn(), findFirst: vi.fn() },
    propertyTypeDefinition: { findMany: vi.fn(), findFirst: vi.fn() },
    listingPurpose: { findMany: vi.fn() },
  },
  databaseConfigured: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

import { AuthorizationError, GUEST_ACTOR } from "@/lib/auth/session";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import {
  detectFieldConditionCycle,
  evaluateVisibilityCondition,
  resolvePropertyFieldRecords,
  validateDynamicFieldValues,
  type PropertyTypeFieldSourceRecord,
} from "@/modules/taxonomy/field-engine";
import {
  archiveOrDeleteAdminCategory,
  createAdminCategory,
  getActiveCategories,
  getPropertyFieldSchema,
  saveAdminPropertyTypeFieldConfig,
  TaxonomyConflictError,
  TaxonomyValidationError,
} from "@/modules/taxonomy/service";
import {
  FIELD_TEMPLATE_MAP,
  SEED_FIELD_DEFINITIONS,
  SEED_PROPERTY_TYPES,
} from "@/modules/taxonomy/seed-data";
import {
  categoryInputSchema,
  propertyFieldDefinitionInputSchema,
  taxonomySlugSchema,
} from "@/validations/taxonomy";

const adminActor: AuthorizationActor = {
  userId: "admin-1",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
};

function buildMockFieldRecords(
  templateKey: keyof typeof FIELD_TEMPLATE_MAP
): PropertyTypeFieldSourceRecord[] {
  const defByKey = new Map(SEED_FIELD_DEFINITIONS.map((d) => [d.key, d]));
  const blueprint = FIELD_TEMPLATE_MAP[templateKey];

  return blueprint.map((item, idx) => {
    const def = defByKey.get(item.key)!;
    return {
      id: `ptf-${item.key}`,
      fieldDefinitionId: `fd-${item.key}`,
      applicablePurposeCodes: item.applicablePurposes ? [...item.applicablePurposes] : [],
      labelOverride: null,
      sectionName: null,
      isRequired: item.isRequired,
      isVisible: true,
      isSearchable: true,
      isFilterable: def.isFilterable,
      displayOrder: idx,
      defaultValue: null,
      allowedOptionValues: item.allowedOptionValues ? [...item.allowedOptionValues] : [],
      visibilityCondition: item.visibilityCondition ?? null,
      schemaVersion: 1,
      fieldDefinition: {
        id: `fd-${item.key}`,
        key: def.key,
        label: def.label,
        description: def.description,
        groupKey: def.groupKey,
        dataType: def.dataType,
        controlType: def.controlType,
        validationSchema: def.validationSchema ?? null,
        unitType: def.unitType ?? null,
        placeholder: def.placeholder ?? null,
        helpText: def.helpText ?? null,
        status: "ACTIVE",
        options: (def.options ?? []).map((opt, optIdx) => ({
          value: opt.value,
          label: opt.label,
          displayOrder: optIdx,
          enabled: true,
        })),
      },
    };
  });
}

describe("Property Taxonomy & Dynamic Property Field Engine (Prompt 05)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
  });

  it("validates category input and rejects unsafe HTML/script tags and reserved slugs", () => {
    expect(
      categoryInputSchema.safeParse({
        code: "WATERFRONT",
        name: "Waterfront Homes",
        slug: "waterfront-homes",
        allowedPurposeCodes: ["BUY", "RENT"],
      }).success
    ).toBe(true);

    expect(
      categoryInputSchema.safeParse({
        code: "BAD_CAT",
        name: "<script>alert(1)</script>",
        slug: "bad-cat",
        allowedPurposeCodes: ["BUY"],
      }).success
    ).toBe(false);

    expect(taxonomySlugSchema.safeParse("admin").success).toBe(false);
    expect(taxonomySlugSchema.safeParse("UPPERCASE").success).toBe(false);
  });

  it("Test A: creates a category with audit logging, rejects duplicates, and filters inactive categories publicly", async () => {
    await expect(createAdminCategory(GUEST_ACTOR, {})).rejects.toBeInstanceOf(
      AuthorizationError
    );

    const tx = {
      propertyCategoryDefinition: {
        findFirst: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ code: "COASTAL", slug: "coastal" }),
        create: vi.fn().mockResolvedValue({
          id: "cat-1",
          code: "COASTAL",
          name: "Coastal Villas",
          slug: "coastal",
          status: "ACTIVE",
          allowedPurposes: [],
          _count: { propertyTypes: 0, properties: 0 },
        }),
      },
      listingPurpose: {
        findMany: vi.fn().mockResolvedValue([{ id: "purp-buy", code: "BUY" }]),
      },
      auditLog: { create: vi.fn() },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof tx) => unknown) =>
      cb(tx)) as never);

    const created = await createAdminCategory(adminActor, {
      code: "COASTAL",
      name: "Coastal Villas",
      slug: "coastal",
      allowedPurposeCodes: ["BUY"],
    });
    expect(created.code).toBe("COASTAL");
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "taxonomy.category.create" }),
      })
    );

    await expect(
      createAdminCategory(adminActor, {
        code: "COASTAL",
        name: "Coastal Villas",
        slug: "coastal",
        allowedPurposeCodes: ["BUY"],
      })
    ).rejects.toBeInstanceOf(TaxonomyConflictError);

    // Public read filters strictly for status = ACTIVE and isVisible = true
    mockedPrisma.propertyCategoryDefinition.findMany.mockResolvedValue([]);
    await getActiveCategories();
    expect(mockedPrisma.propertyCategoryDefinition.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "ACTIVE", isVisible: true }),
      })
    );
  });

  it("blocks destructive deletion of referenced categories while permitting safe archival", async () => {
    const tx = {
      propertyCategoryDefinition: {
        findUnique: vi.fn().mockResolvedValue({
          id: "cat-res",
          code: "RESIDENTIAL",
          slug: "residential",
          status: "ACTIVE",
          isVisible: true,
          _count: { propertyTypes: 11, properties: 0, contextTypes: 1 },
        }),
        delete: vi.fn(),
        update: vi.fn().mockResolvedValue({ id: "cat-res", status: "ARCHIVED", isVisible: false }),
      },
      auditLog: { create: vi.fn() },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof tx) => unknown) =>
      cb(tx)) as never);

    await expect(
      archiveOrDeleteAdminCategory(adminActor, "cat-res", "DELETE")
    ).rejects.toBeInstanceOf(TaxonomyConflictError);
    expect(tx.propertyCategoryDefinition.delete).not.toHaveBeenCalled();

    const archived = await archiveOrDeleteAdminCategory(adminActor, "cat-res", "ARCHIVE");
    expect(archived).toMatchObject({ status: "ARCHIVED", isVisible: false });
  });

  it("Test B: resolves distinct dynamic field schemas for Apartment, Residential Plot, PG, Commercial Office, and Warehouse", () => {
    const apartmentBuyFields = resolvePropertyFieldRecords(
      buildMockFieldRecords("APARTMENT"),
      { purpose: "BUY" }
    );
    const aptKeysBuy = apartmentBuyFields.map((f) => f.key);
    expect(aptKeysBuy).toContain("bhk_config");
    expect(aptKeysBuy).toContain("bedrooms");
    expect(aptKeysBuy).toContain("carpet_area");
    expect(aptKeysBuy).toContain("furnishing_status");
    expect(aptKeysBuy).toContain("possession_status");
    expect(aptKeysBuy).toContain("ownership_type");
    expect(aptKeysBuy).not.toContain("security_deposit");

    const apartmentRentFields = resolvePropertyFieldRecords(
      buildMockFieldRecords("APARTMENT"),
      { purpose: "RENT" }
    );
    const aptKeysRent = apartmentRentFields.map((f) => f.key);
    expect(aptKeysRent).toContain("security_deposit");
    expect(aptKeysRent).toContain("monthly_rent");
    expect(aptKeysRent).not.toContain("ownership_type");

    // Residential Plot omits bedrooms & furnishing completely
    const plotFields = resolvePropertyFieldRecords(
      buildMockFieldRecords("PLOT_RESIDENTIAL"),
      { purpose: "BUY" }
    );
    const plotKeys = plotFields.map((f) => f.key);
    expect(plotKeys).toContain("plot_area");
    expect(plotKeys).toContain("plot_dimensions");
    expect(plotKeys).toContain("road_width");
    expect(plotKeys).toContain("boundary_status");
    expect(plotKeys).not.toContain("bedrooms");
    expect(plotKeys).not.toContain("bhk_config");
    expect(plotKeys).not.toContain("furnishing_status");

    // PG exposes occupancy, gender eligibility, sharing, food, AC, Wi-Fi
    const pgFields = resolvePropertyFieldRecords(buildMockFieldRecords("PG"), {
      purpose: "RENT",
    });
    const pgKeys = pgFields.map((f) => f.key);
    expect(pgKeys).toEqual(
      expect.arrayContaining([
        "occupancy_type",
        "gender_eligibility",
        "sharing_type",
        "monthly_rent",
        "security_deposit",
        "food_availability",
        "ac_availability",
        "wifi_availability",
      ])
    );

    // Warehouse / Industrial exposes ceiling height, power, loading area, road access
    const industrialFields = resolvePropertyFieldRecords(
      buildMockFieldRecords("INDUSTRIAL"),
      { purpose: "LEASE" }
    );
    const indKeys = industrialFields.map((f) => f.key);
    expect(indKeys).toEqual(
      expect.arrayContaining([
        "built_up_area",
        "ceiling_height",
        "power_availability",
        "loading_unloading_area",
        "road_access",
        "lease_terms",
      ])
    );
  });

  it("evaluates declarative conditional fields and validates values strictly with Zod", () => {
    const officeRecords = buildMockFieldRecords("COMMERCIAL_OFFICE");

    // Unfurnished office hides workstations
    const unfurnishedResolved = resolvePropertyFieldRecords(officeRecords, {
      purpose: "LEASE",
      values: { furnishing_status: "UNFURNISHED" },
    });
    const workstationsUnfurnished = unfurnishedResolved.find(
      (f) => f.key === "workstations"
    );
    expect(workstationsUnfurnished?.currentlyVisible).toBe(false);

    // Fully furnished office shows workstations
    const furnishedResolved = resolvePropertyFieldRecords(officeRecords, {
      purpose: "LEASE",
      values: { furnishing_status: "FULLY_FURNISHED" },
    });
    const workstationsFurnished = furnishedResolved.find(
      (f) => f.key === "workstations"
    );
    expect(workstationsFurnished?.currentlyVisible).toBe(true);

    // Plot validation rejects invalid option and missing required area
    const plotFields = resolvePropertyFieldRecords(
      buildMockFieldRecords("PLOT_RESIDENTIAL"),
      { purpose: "BUY" }
    );
    const badPlot = validateDynamicFieldValues(plotFields, "BUY", {
      boundary_status: "CONSTRUCTED",
      land_use: "INDUSTRIAL", // not in Plot Residential allowedOptionValues
      ownership_type: "FREEHOLD",
      sale_price: 5_000_000,
    });
    expect(badPlot.valid).toBe(false);
    expect(badPlot.fieldErrors.plot_area).toBeDefined();
    expect(badPlot.fieldErrors.land_use).toBeDefined();

    const goodPlot = validateDynamicFieldValues(plotFields, "BUY", {
      plot_area: { value: 240, unit: "SQYD" },
      boundary_status: "CONSTRUCTED",
      land_use: "RESIDENTIAL",
      ownership_type: "FREEHOLD",
      sale_price: 12_000_000,
    });
    expect(goodPlot.valid).toBe(true);
  });

  it("rejects circular field dependencies, incompatible control types, and unauthorized config saves", async () => {
    expect(
      propertyFieldDefinitionInputSchema.safeParse({
        key: "bad_combo",
        label: "Bad Combo",
        dataType: "NUMBER",
        controlType: "SELECT",
      }).success
    ).toBe(false);

    const cycleErr = detectFieldConditionCycle([
      {
        fieldKey: "field_a",
        visibilityCondition: {
          match: "ALL",
          rules: [{ source: "field", key: "field_b", operator: "exists" }],
        },
      },
      {
        fieldKey: "field_b",
        visibilityCondition: {
          match: "ALL",
          rules: [{ source: "field", key: "field_a", operator: "exists" }],
        },
      },
    ]);
    expect(cycleErr).toMatch(/Circular conditional visibility dependency/i);

    await expect(
      saveAdminPropertyTypeFieldConfig(GUEST_ACTOR, "type-1", { fields: [] })
    ).rejects.toBeInstanceOf(AuthorizationError);

    expect(
      evaluateVisibilityCondition(
        {
          match: "ALL",
          rules: [{ source: "purpose", key: "listing_purpose", operator: "eq", value: "RENT" }],
        },
        { purpose: "BUY" }
      )
    ).toBe(false);

    // Ensure Residential Plot exists once canonically with cross-category display context
    const resPlotDefs = SEED_PROPERTY_TYPES.filter((t) => t.code === "RESIDENTIAL_PLOT");
    expect(resPlotDefs).toHaveLength(1);
    expect(resPlotDefs[0]?.contextCategoryCodes).toContain("RESIDENTIAL");
  });

  it("rejects disallowed purpose in getPropertyFieldSchema", async () => {
    mockedPrisma.propertyTypeDefinition.findFirst.mockResolvedValue({
      id: "pt-pg",
      categoryId: "cat-pg",
      code: "BOYS_PG",
      name: "Boys PG",
      slug: "boys-pg",
      description: null,
      icon: "Users",
      imageAsset: null,
      imageUrl: null,
      legacyPropertyType: "PG_ACCOMMODATION",
      supportsNewProjects: false,
      schemaVersion: 1,
      displayOrder: 1,
      category: { id: "cat-pg", code: "PG_COLIVING", slug: "pg-coliving", name: "PG / Co-living" },
      displayContexts: [],
      purposes: [
        {
          isDefault: true,
          purpose: { id: "p-rent", code: "RENT", name: "Rent", slug: "rent", description: null, displayOrder: 2 },
        },
      ],
      fields: [],
    });

    const schema = await getPropertyFieldSchema("boys-pg", "BUY");
    expect(schema.isPurposeAllowed).toBe(false);
    expect(schema.fields).toEqual([]);
  });

  it("throws TaxonomyValidationError when saving invalid purpose code on a field config", async () => {
    const tx = {
      propertyTypeDefinition: {
        findUnique: vi.fn().mockResolvedValue({
          id: "pt-pg",
          name: "Boys PG",
          schemaVersion: 1,
          purposes: [{ purpose: { code: "RENT" } }],
          fields: [],
        }),
      },
      propertyFieldDefinition: {
        findMany: vi.fn().mockResolvedValue([
          { id: "cly1234567890abcdefghijk1", key: "monthly_rent", label: "Monthly Rent", status: "ACTIVE", options: [] },
        ]),
      },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof tx) => unknown) =>
      cb(tx)) as never);

    await expect(
      saveAdminPropertyTypeFieldConfig(adminActor, "pt-pg", {
        expectedSchemaVersion: 1,
        fields: [
          {
            fieldDefinitionId: "cly1234567890abcdefghijk1",
            applicablePurposeCodes: ["BUY"],
            isRequired: true,
            isVisible: true,
            isSearchable: true,
            isFilterable: true,
            displayOrder: 0,
            allowedOptionValues: [],
          },
        ],
      })
    ).rejects.toBeInstanceOf(TaxonomyValidationError);
  });
});
