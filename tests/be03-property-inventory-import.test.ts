import { describe, expect, it, vi } from "vitest";
import {
  buildPropertyImportCsvTemplate,
  containsFormulaInjection,
  parsePropertyImportCsv,
  validateApprovedMediaUrl,
  validatePropertyImportRows,
  type PropertyImportCatalogContext,
  type RawPropertyImportRow,
} from "@/lib/properties/inventory-import";
import { FEATURE_REGISTRY_MAP } from "@/modules/features/registry";
import { runAuthorizedPropertyInventoryImport } from "@/modules/properties/inventory-import-service";
import type { AuthorizationActor } from "@/lib/auth/session";
import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";

const PLOT_ROAD_WIDTH_FIELD: ResolvedPropertyField = {
  id: "bind_road_width",
  fieldDefinitionId: "fd_road_width",
  key: "road_width_ft",
  label: "Facing Road Width (ft)",
  description: null,
  groupKey: "SPECIFICATIONS",
  sectionName: "Plot Specifications",
  dataType: "NUMBER",
  controlType: "NUMBER",
  validationSchema: { min: 10, max: 300 },
  unitType: "FT",
  placeholder: null,
  helpText: null,
  isRequired: true,
  isVisible: true,
  currentlyVisible: true,
  isSearchable: true,
  isFilterable: true,
  displayOrder: 1,
  defaultValue: null,
  applicablePurposeCodes: ["BUY"],
  visibilityCondition: null,
  options: [],
  schemaVersion: 1,
};

const TEST_CATALOG: PropertyImportCatalogContext = {
  categories: [
    { id: "cat_res", code: "RESIDENTIAL", slug: "residential", name: "Residential", status: "ACTIVE" },
    { id: "cat_com", code: "COMMERCIAL", slug: "commercial", name: "Commercial", status: "ACTIVE" },
    { id: "cat_plot", code: "LAND_PLOTS", slug: "land-plots", name: "Land & Plots", status: "ACTIVE" },
  ],
  propertyTypes: [
    {
      id: "pt_apt",
      categoryId: "cat_res",
      code: "APARTMENT",
      slug: "apartment",
      name: "Apartment / Flat",
      status: "ACTIVE",
      allowedPurposes: ["BUY", "RENT"],
      requiredFields: [],
    },
    {
      id: "pt_villa",
      categoryId: "cat_res",
      code: "VILLA",
      slug: "villa",
      name: "Independent Villa",
      status: "ACTIVE",
      allowedPurposes: ["BUY", "RENT"],
      requiredFields: [],
    },
    {
      id: "pt_office",
      categoryId: "cat_com",
      code: "COMMERCIAL_OFFICE",
      slug: "commercial-office",
      name: "Commercial Office",
      status: "ACTIVE",
      allowedPurposes: ["BUY", "RENT", "LEASE"],
      requiredFields: [],
    },
    {
      id: "pt_plot",
      categoryId: "cat_plot",
      code: "RESIDENTIAL_PLOT",
      slug: "residential-plot",
      name: "Residential Plot",
      status: "ACTIVE",
      allowedPurposes: ["BUY"],
      requiredFields: [PLOT_ROAD_WIDTH_FIELD],
    },
  ],
  cities: [
    {
      id: "city_blr",
      name: "Bengaluru",
      slug: "bengaluru",
      stateName: "Karnataka",
      stateCode: "KA",
      isActive: true,
    },
    {
      id: "city_ggn",
      name: "Gurugram",
      slug: "gurugram",
      stateName: "Haryana",
      stateCode: "HR",
      isActive: true,
    },
  ],
  localities: [
    {
      id: "loc_whitefield",
      cityId: "city_blr",
      name: "Whitefield",
      slug: "whitefield-bengaluru",
      isActive: true,
    },
    {
      id: "loc_cyber_city",
      cityId: "city_ggn",
      name: "DLF Cyber City",
      slug: "dlf-cyber-city-gurugram",
      isActive: true,
    },
  ],
  localityAliases: [
    {
      localityId: "loc_cyber_city",
      alias: "Cyber City",
      normalizedAlias: "cyber city",
    },
  ],
  existingProperties: [
    {
      id: "prop_existing_1",
      title: "Existing Verified 3 BHK Apartment in Whitefield",
      cityId: "city_blr",
      city: "Bengaluru",
      localityId: "loc_whitefield",
      locality: "Whitefield",
      propertyTypeSlug: "apartment",
      price: 15000000,
      externalSourceId: "PARTNER-EXT-EXISTING-001",
    },
  ],
};

function makeValidRow(overrides: Partial<RawPropertyImportRow> = {}): RawPropertyImportRow {
  return {
    rowNumber: 2,
    externalSourceId: "TEST-PARTNER-001",
    title: "3 BHK Corner Apartment near ITPL Whitefield",
    listingPurpose: "BUY",
    category: "residential",
    propertyType: "apartment",
    state: "Karnataka",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 14500000,
    priceFrequency: "ONE_TIME",
    bedrooms: 3,
    bathrooms: 3,
    area: 1650,
    areaType: "CARPET",
    furnishingStatus: "SEMI_FURNISHED",
    possessionStatus: "READY_TO_MOVE",
    description:
      "Authorized partner inventory listing featuring cross ventilation, covered parking, and clear title deed.",
    approvedMediaUrls: "https://res.cloudinary.com/demo/image/upload/v1/sample-living.jpg",
    sourceOrganization: "Authorized Test Developer Pvt Ltd",
    publicationPermissionRef: "MANDATE-2026-KA-0091",
    ...overrides,
  };
}

describe("BE-03 Phase 44 — Property Inventory Import Pipeline & Security", () => {
  it("1–4. validates valid Apartment, Villa, Commercial Office (LEASE), and Plot (with required dynamic field) as DRAFT only", () => {
    const rows: RawPropertyImportRow[] = [
      makeValidRow({ rowNumber: 2, externalSourceId: "INV-APT-1", propertyType: "apartment" }),
      makeValidRow({
        rowNumber: 3,
        externalSourceId: "INV-VILLA-2",
        title: "4 BHK Garden Villa in Whitefield Gated Enclave",
        propertyType: "villa",
        price: 39000000,
        bedrooms: 4,
        area: 2800,
        areaType: "BUILT_UP",
      }),
      makeValidRow({
        rowNumber: 4,
        externalSourceId: "INV-OFFICE-3",
        title: "Grade-A Corporate Office Suite in Cyber City",
        listingPurpose: "LEASE",
        category: "commercial",
        propertyType: "commercial-office",
        state: "Haryana",
        city: "Gurugram",
        locality: "Cyber City", // Resolves via approved alias to DLF Cyber City
        price: 250000,
        priceFrequency: "MONTHLY",
        bedrooms: "",
        area: 3200,
        areaType: "CARPET",
      }),
      makeValidRow({
        rowNumber: 5,
        externalSourceId: "INV-PLOT-4",
        title: "East-Facing Residential Plot in Whitefield Layout",
        listingPurpose: "BUY",
        category: "land-plots",
        propertyType: "residential-plot",
        price: 18500000,
        bedrooms: "",
        area: 2400,
        areaType: "PLOT",
        furnishingStatus: "",
        dynamicAttributesJson: JSON.stringify({ road_width_ft: 40 }),
      }),
    ];

    const report = validatePropertyImportRows(rows, TEST_CATALOG);
    expect(report.totalRows).toBe(4);
    expect(report.validRowsCount).toBe(4);
    expect(report.invalidRowsCount).toBe(0);
    // 14 & 15: Every validated payload strictly targets DRAFT — ZERO accidental ACTIVE publication!
    expect(report.validDrafts.every((d) => d.targetStatus === "DRAFT")).toBe(true);
    expect(report.validDrafts[2]?.localityId).toBe("loc_cyber_city");
    expect(report.validDrafts[3]?.plotAreaSqft).toBe(2400);
    expect(report.validDrafts[3]?.dynamicAttributes.road_width_ft).toBe(40);
  });

  it("5 & 6. rejects invalid property subtype, category mismatch, and unsupported listing purpose", () => {
    const report = validatePropertyImportRows(
      [
        makeValidRow({ rowNumber: 2, externalSourceId: "BAD-SUB-1", propertyType: "castle" }),
        makeValidRow({
          rowNumber: 3,
          externalSourceId: "BAD-MISMATCH-2",
          category: "commercial",
          propertyType: "apartment",
        }),
        makeValidRow({
          rowNumber: 4,
          externalSourceId: "BAD-PURPOSE-3",
          listingPurpose: "AUCTION",
        }),
        makeValidRow({
          rowNumber: 5,
          externalSourceId: "BAD-PLOT-RENT-4",
          category: "land-plots",
          propertyType: "residential-plot",
          listingPurpose: "RENT",
          dynamicAttributesJson: JSON.stringify({ road_width_ft: 30 }),
        }),
      ],
      TEST_CATALOG
    );

    expect(report.validRowsCount).toBe(0);
    expect(report.invalidRowsCount).toBe(4);
    expect(report.errors.some((e) => e.code === "INVALID_SUBTYPE")).toBe(true);
    expect(report.errors.some((e) => e.code === "SUBTYPE_CATEGORY_MISMATCH")).toBe(true);
    expect(report.errors.some((e) => e.code === "INVALID_PURPOSE")).toBe(true);
    expect(report.errors.some((e) => e.code === "PURPOSE_NOT_SUPPORTED_FOR_SUBTYPE")).toBe(true);
  });

  it("7. rejects missing required dynamic field for Residential Plot", () => {
    const report = validatePropertyImportRows(
      [
        makeValidRow({
          rowNumber: 2,
          externalSourceId: "PLOT-MISSING-DYN",
          category: "land-plots",
          propertyType: "residential-plot",
          areaType: "PLOT",
          bedrooms: "",
          dynamicAttributesJson: "{}", // Missing required road_width_ft
        }),
      ],
      TEST_CATALOG
    );

    expect(report.validRowsCount).toBe(0);
    expect(report.errors[0]?.code).toBe("MISSING_OR_INVALID_DYNAMIC_FIELD");
    expect(report.errors[0]?.field).toBe("dynamicAttributes.road_width_ft");
  });

  it("8, 9 & 10. rejects invalid price, invalid area, and unknown locality with row-level errors", () => {
    const report = validatePropertyImportRows(
      [
        makeValidRow({ rowNumber: 2, externalSourceId: "BAD-PRICE", price: -500000 }),
        makeValidRow({ rowNumber: 3, externalSourceId: "BAD-AREA", area: 0 }),
        makeValidRow({
          rowNumber: 4,
          externalSourceId: "BAD-LOC",
          locality: "Fictional Sector 999",
        }),
      ],
      TEST_CATALOG
    );

    expect(report.validRowsCount).toBe(0);
    expect(report.invalidRowsCount).toBe(3);
    expect(report.errors.find((e) => e.rowNumber === 2)?.code).toBe("INVALID_PRICE");
    expect(report.errors.find((e) => e.rowNumber === 3)?.code).toBe("INVALID_AREA");
    expect(report.errors.find((e) => e.rowNumber === 4)?.code).toBe("UNKNOWN_LOCALITY");
    expect(report.errors.every((e) => e.suggestedCorrection.length > 5)).toBe(true);
  });

  it("11 & 17. prevents duplicate externalSourceId on repeated import and flags similar listings without auto-merging", () => {
    const report = validatePropertyImportRows(
      [
        // Exact externalSourceId already in DB -> blocked idempotently
        makeValidRow({
          rowNumber: 2,
          externalSourceId: "PARTNER-EXT-EXISTING-001",
        }),
        // New externalSourceId with similar price/city/locality -> valid DRAFT + flagged for admin review (NOT auto-merged)
        makeValidRow({
          rowNumber: 3,
          externalSourceId: "BROKER-B-NEW-002",
          price: 15200000,
        }),
        // Repeated same externalSourceId inside same CSV -> blocked
        makeValidRow({
          rowNumber: 4,
          externalSourceId: "BROKER-B-NEW-002",
          price: 15200000,
        }),
      ],
      TEST_CATALOG
    );

    expect(report.duplicateExternalIdCount).toBe(2);
    expect(report.similarReviewFlagsCount).toBe(1);
    expect(report.validRowsCount).toBe(1);
    expect(report.validDrafts[0]?.externalSourceId).toBe("BROKER-B-NEW-002");
  });

  it("12. rejects unsupported media URLs (javascript:, plain http://, and competitor scraped hotlinks)", () => {
    expect(validateApprovedMediaUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateApprovedMediaUrl("http://insecure.example.com/photo.jpg").valid).toBe(false);
    expect(validateApprovedMediaUrl("https://static.99acres.com/scraped/img1.jpg").valid).toBe(
      false
    );
    expect(validateApprovedMediaUrl("https://img.staticmb.com/scraped/img2.jpg").valid).toBe(false);
    expect(
      validateApprovedMediaUrl("https://res.cloudinary.com/demo/image/upload/v1/house.jpg").valid
    ).toBe(true);

    const report = validatePropertyImportRows(
      [
        makeValidRow({
          rowNumber: 2,
          externalSourceId: "BAD-MEDIA-1",
          approvedMediaUrls: "https://static.99acres.com/scraped/photo.jpg",
        }),
      ],
      TEST_CATALOG
    );
    expect(report.validRowsCount).toBe(0);
    expect(report.errors[0]?.code).toBe("UNSUPPORTED_MEDIA_URL");
  });

  it("13. blocks unauthorized actors (unauthenticated / non-admin) from invoking property import", async () => {
    const guestActor: AuthorizationActor = {
      isAuthenticated: false,
      userId: null,
      roles: ["GUEST"],
      organizations: [],
      activeRole: null,
    };

    const buyerActor: AuthorizationActor = {
      isAuthenticated: true,
      userId: "user_buyer_1",
      roles: ["BUYER"],
      organizations: [],
      activeRole: "BUYER",
    };

    await expect(
      runAuthorizedPropertyInventoryImport(guestActor, {
        mode: "PREVIEW",
        csvText: buildPropertyImportCsvTemplate(),
      })
    ).rejects.toThrow();

    await expect(
      runAuthorizedPropertyInventoryImport(buyerActor, {
        mode: "IMPORT_DRAFTS",
        csvText: buildPropertyImportCsvTemplate(),
      })
    ).rejects.toThrow();
  });

  it("16 & security: parses RFC-4180 CSV accurately and blocks spreadsheet formula injection", () => {
    expect(containsFormulaInjection("=CMD|' /C calc'!A0")).toBe(true);
    expect(containsFormulaInjection("@SUM(1+1)")).toBe(true);
    expect(containsFormulaInjection("+HYPERLINK(\"http://evil\")")).toBe(true);
    expect(containsFormulaInjection("3 BHK Apartment in Whitefield")).toBe(false);

    const header = buildPropertyImportCsvTemplate().trim();
    const csv = [
      header,
      'CSV-SAFE-1,"3 BHK, East-Facing Apartment in Whitefield",BUY,residential,apartment,Karnataka,Bengaluru Urban,Bengaluru,Whitefield,,14500000,ONE_TIME,3,3,1650,CARPET,SEMI_FURNISHED,READY_TO_MOVE,"Spacious verified apartment with covered parking and clear ownership documents.",/images/sample.jpg,Verified Partner Org,REF-KA-2026-01,',
      'CSV-INJ-2,"=HYPERLINK(""http://evil.example"",""Click"")",BUY,residential,apartment,Karnataka,Bengaluru Urban,Bengaluru,Whitefield,,14500000,ONE_TIME,3,3,1650,CARPET,SEMI_FURNISHED,READY_TO_MOVE,"Spacious verified apartment with covered parking and clear ownership documents.",,Verified Partner Org,REF-KA-2026-02,',
    ].join("\n");

    const parsed = parsePropertyImportCsv(csv);
    expect(parsed.parseError).toBeNull();
    expect(parsed.rows).toHaveLength(2);

    const report = validatePropertyImportRows(parsed.rows, TEST_CATALOG);
    expect(report.validRowsCount).toBe(1);
    expect(report.invalidRowsCount).toBe(1);
    expect(report.errors[0]?.rowNumber).toBe(3);
    expect(report.errors[0]?.code).toBe("FORMULA_INJECTION_BLOCKED");
  });

  it("BE-03 mandatory guardrail: preserves ALL locked feature registry defaults unchanged", () => {
    const mustRemainLocked = [
      "admin_locations",
      "admin_categories_and_fields",
      "admin_enquiries_and_listing_requests",
      "admin_blog_guides_and_faqs",
      "admin_branding_and_seo",
      "admin_contact_and_essential_settings",
      "buyer_dashboard",
      "tenant_dashboard",
      "owner_dashboard",
      "broker_agency_dashboard",
      "builder_dashboard",
      "advanced_crm_modules",
      "public_account_registration",
      "subscriptions_management",
      "payments_and_checkout",
      "advertisement_management",
      "advanced_analytics",
      "ai_property_matching",
      "ai_chatbot",
      "whatsapp_automation",
      "ai_voice_calling",
    ] as const;

    for (const key of mustRemainLocked) {
      const def = FEATURE_REGISTRY_MAP.get(key);
      expect(def, `Missing feature registry key ${key}`).toBeDefined();
      expect(def?.defaultLaunchState).not.toBe("ACTIVE");
    }
    vi.restoreAllMocks();
  });
});
