import { describe, expect, it, vi } from "vitest";
import {
  executeCuratedLocalityImport,
  planCuratedLocalityImport,
  type CanonicalCityRef,
  type CuratedLocalitySourceRecord,
  type ExistingLocalityWithMeta,
  type LocalityImportWriteAdapter,
} from "@/lib/locations/locality-importer";
import {
  normalizeLocalityMatchKey,
  validateIndiaCoordinates,
  normalizeIndianPincodes,
} from "@/lib/locations/normalization";

const SAMPLE_CITIES: CanonicalCityRef[] = [
  {
    id: "city_gurugram",
    name: "Gurugram",
    slug: "gurugram",
    stateId: "st_hr",
    stateName: "Haryana",
    stateCode: "HR",
    districtName: "Gurugram",
    lgdCode: "248576",
    isActive: true,
  },
  {
    id: "city_noida",
    name: "Noida",
    slug: "noida",
    stateId: "st_up",
    stateName: "Uttar Pradesh",
    stateCode: "UP",
    districtName: "Gautam Buddha Nagar",
    lgdCode: "301210",
    isActive: true,
  },
  {
    id: "city_mumbai",
    name: "Mumbai",
    slug: "mumbai",
    stateId: "st_mh",
    stateName: "Maharashtra",
    stateCode: "MH",
    districtName: "Mumbai Suburban",
    lgdCode: "251488",
    isActive: true,
  },
  // Two legitimate cities named "Aurangabad" in different states to test ambiguous parent detection
  {
    id: "city_aurangabad_mh",
    name: "Aurangabad",
    slug: "aurangabad-mh",
    stateId: "st_mh",
    stateName: "Maharashtra",
    stateCode: "MH",
    districtName: "Aurangabad",
    lgdCode: "251510",
    isActive: true,
  },
  {
    id: "city_aurangabad_br",
    name: "Aurangabad",
    slug: "aurangabad-br",
    stateId: "st_br",
    stateName: "Bihar",
    stateCode: "BR",
    districtName: "Aurangabad",
    lgdCode: "249701",
    isActive: true,
  },
];

const EXISTING_LOCALITIES: ExistingLocalityWithMeta[] = [
  {
    id: "loc_existing_sec62_noida",
    cityId: "city_noida",
    name: "Sector 62",
    slug: "sector-62-noida",
    sourceRecordId: "AUTH_NOIDA_SEC62",
    classification: "SECTOR_COLONY",
    verificationStatus: "VERIFIED",
    pincode: null,
    pincodes: [],
    latitude: null,
    longitude: null,
    isActive: true,
  },
  {
    id: "loc_existing_bandra_mumbai",
    cityId: "city_mumbai",
    name: "Bandra",
    slug: "bandra-mumbai",
    sourceRecordId: "LGD_ULB_251488_VILLAGE_943429",
    classification: "OFFICIAL_ADMIN_UNIT",
    verificationStatus: "VERIFIED",
    pincode: "400050",
    pincodes: ["400050"],
    latitude: 19.0596,
    longitude: 72.8295,
    sourceName: "LGD_INDIA_MINISTRY_OF_PANCHAYATI_RAJ",
    sourceUrl: "https://github.com/ramSeraph/opendata/releases/tag/lgd-latest",
    manuallyVerified: true,
    isActive: true,
  },
];

const EXISTING_ALIASES = [
  {
    id: "alias_bandra_west",
    localityId: "loc_existing_bandra_mumbai",
    alias: "Bandra West",
    normalizedAlias: "bandra west",
  },
];

function makeBaseRecord(
  overrides: Partial<CuratedLocalitySourceRecord>
): CuratedLocalitySourceRecord {
  return {
    sourceRecordId: "LGD_TEST_001",
    name: "Andheri",
    originalDisplayName: "Andheri",
    citySlug: "mumbai",
    cityLgdCode: "251488",
    stateCode: "MH",
    districtName: "Mumbai Suburban",
    classification: "OFFICIAL_ADMIN_UNIT",
    aliases: ["Andheri East"],
    pincodes: ["400053"],
    latitude: 19.1136,
    longitude: 72.8697,
    coordinateType: "APPROXIMATE_CENTER",
    coordinateSource: "Official Geo Reference",
    sourceName: "LGD_INDIA_MINISTRY_OF_PANCHAYATI_RAJ",
    sourceUrl: "https://github.com/ramSeraph/opendata/releases/tag/lgd-latest",
    sourceVersion: "24Nov2026",
    license: "Government Open Data",
    verificationStatus: "VERIFIED",
    ...overrides,
  };
}

describe("BE-03 Phase 43 — Curated Pan-India Locality Importer & Normalization", () => {
  it("1. validates a valid source record with GeoJSON [longitude, latitude] ordering", () => {
    const report = planCuratedLocalityImport({
      records: [makeBaseRecord({})],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      existingAliases: EXISTING_ALIASES,
      importBatchId: "batch_test_1",
    });

    expect(report.summary.sourceRecordCount).toBe(1);
    expect(report.summary.validatedRecords).toBe(1);
    expect(report.summary.proposedNewRecords).toBe(1);
    expect(report.summary.rejectedRecords).toBe(0);
    const insert = report.plannedInserts[0]!;
    expect(insert.cityId).toBe("city_mumbai");
    expect(insert.slug).toBe("andheri-mumbai");
    // GeoJSON Point MUST strictly be [longitude, latitude]
    expect(insert.locationPoint).toEqual({
      type: "Point",
      coordinates: [72.8697, 19.1136],
    });
    expect(insert.classification).toBe("OFFICIAL_ADMIN_UNIT");
    expect(report.sourceAttribution).toHaveLength(1);
  });

  it("2. rejects a record whose parent city does not exist in canonical directory", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "MISSING_CITY_01",
          citySlug: "atlantis-india",
          cityLgdCode: "999999",
          cityName: "Atlantis",
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_2",
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.rejectedRecords).toBe(1);
    expect(report.rejectedItems[0]?.category).toBe("MISSING_PARENT_CITY");
  });

  it("3. rejects duplicate sourceRecordId within the same import batch", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({ sourceRecordId: "DUP_SRC_1", name: "Powai" }),
        makeBaseRecord({ sourceRecordId: "DUP_SRC_1", name: "Juhu" }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_3",
    });

    expect(report.summary.proposedNewRecords).toBe(1);
    expect(report.summary.duplicateCandidates).toBe(1);
    expect(report.summary.rejectedRecords).toBe(1);
    expect(report.rejectedItems[0]?.category).toBe("DUPLICATE_SOURCE_ID");
  });

  it("4. detects duplicate locality names & normalized sector variants inside the same city", () => {
    expect(normalizeLocalityMatchKey("Sec-62")).toBe("sector 62");
    expect(normalizeLocalityMatchKey("Sec 62")).toBe("sector 62");
    expect(normalizeLocalityMatchKey("Sector  62")).toBe("sector 62");

    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "NEW_DUP_IN_BATCH_1",
          name: "Sector 18",
          citySlug: "noida",
          cityLgdCode: "301210",
          classification: "SECTOR_COLONY",
          latitude: null,
          longitude: null,
        }),
        makeBaseRecord({
          sourceRecordId: "NEW_DUP_IN_BATCH_2",
          name: "Sec-18",
          citySlug: "noida",
          cityLgdCode: "301210",
          classification: "SECTOR_COLONY",
          latitude: null,
          longitude: null,
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_4",
    });

    expect(report.summary.proposedNewRecords).toBe(1);
    expect(report.summary.duplicateCandidates).toBe(1);
    expect(report.reviewQueue[0]?.category).toBe("DUPLICATE_LOCALITY_NAME");
  });

  it("5. permits the same locality name in different cities (e.g. Sector 15 in Gurugram vs Noida)", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "SEC15_GGN",
          name: "Sector 15",
          citySlug: "gurugram",
          cityLgdCode: "248576",
          classification: "SECTOR_COLONY",
          latitude: null,
          longitude: null,
          pincodes: [],
        }),
        makeBaseRecord({
          sourceRecordId: "SEC15_NOIDA",
          name: "Sector 15",
          citySlug: "noida",
          cityLgdCode: "301210",
          classification: "SECTOR_COLONY",
          latitude: null,
          longitude: null,
          pincodes: [],
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_5",
    });

    expect(report.summary.proposedNewRecords).toBe(2);
    expect(report.summary.duplicateCandidates).toBe(0);
    expect(report.plannedInserts.map((p) => p.slug)).toEqual([
      "sector-15-gurugram",
      "sector-15-noida",
    ]);
  });

  it("6. detects approved alias collisions instead of creating duplicate localities", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "ALIAS_COLLIDE_01",
          name: "Bandra West",
          citySlug: "mumbai",
          cityLgdCode: "251488",
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      existingAliases: EXISTING_ALIASES,
      importBatchId: "batch_test_6",
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.duplicateCandidates).toBe(1);
    expect(report.reviewQueue[0]?.category).toBe("ALIAS_COLLISION");
  });

  it("7. rejects invalid coordinates including (0,0) and out-of-India points", () => {
    expect(validateIndiaCoordinates(0, 0).valid).toBe(false);
    expect(validateIndiaCoordinates(51.5074, -0.1278).status).toBe("OUT_OF_INDIA_BOUNDS");
    expect(validateIndiaCoordinates(28.45, null).valid).toBe(false);

    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({ sourceRecordId: "ZERO_COORDS", name: "Colaba", latitude: 0, longitude: 0 }),
        makeBaseRecord({
          sourceRecordId: "FOREIGN_COORDS",
          name: "Dadar",
          latitude: 40.7128,
          longitude: -74.006,
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_7",
    });

    expect(report.summary.invalidCoordinates).toBe(2);
    expect(report.summary.rejectedRecords).toBe(2);
    expect(report.rejectedItems.every((r) => r.category === "INVALID_COORDINATES")).toBe(true);
  });

  it("8. detects reversed longitude/latitude pairs for India and suggests correction", () => {
    const reversedCheck = validateIndiaCoordinates(72.8697, 19.1136);
    expect(reversedCheck.valid).toBe(false);
    expect(reversedCheck.status).toBe("REVERSED");
    expect(reversedCheck.isReversed).toBe(true);

    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "REVERSED_01",
          name: "Malad",
          latitude: 72.8489,
          longitude: 19.1874,
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_8",
    });

    expect(report.summary.reversedCoordinates).toBe(1);
    expect(report.summary.rejectedRecords).toBe(1);
    expect(report.rejectedItems[0]?.category).toBe("REVERSED_COORDINATES");
    expect(report.rejectedItems[0]?.suggestedCorrection).toContain("Swap to latitude=19.1874");
  });

  it("9. allows missing optional PIN code without inventing one", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "NO_PIN_01",
          name: "Badshahpur",
          citySlug: "gurugram",
          cityLgdCode: "248576",
          pincodes: [],
          latitude: null,
          longitude: null,
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_9",
    });

    expect(report.summary.proposedNewRecords).toBe(1);
    expect(report.summary.missingCoordinates).toBe(1);
    expect(report.plannedInserts[0]?.pincode).toBeNull();
    expect(report.plannedInserts[0]?.pincodes).toEqual([]);
  });

  it("10. supports multiple PIN codes per locality without forcing 1:1 mapping", () => {
    const pinCheck = normalizeIndianPincodes(["400053", "400058", "400059", "INVALID"]);
    expect(pinCheck.validPincodes).toEqual(["400053", "400058", "400059"]);
    expect(pinCheck.invalidPincodes).toEqual(["INVALID"]);

    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "MULTI_PIN_01",
          name: "Andheri",
          pincodes: ["400053", "400058", "400059"],
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_10",
    });

    expect(report.summary.proposedNewRecords).toBe(1);
    expect(report.plannedInserts[0]?.pincodes).toEqual(["400053", "400058", "400059"]);
    expect(report.plannedInserts[0]?.pincode).toBe("400053");
  });

  it("11. flags ambiguous parent city without state disambiguation for manual review", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({
          sourceRecordId: "AMBIGUOUS_CITY_01",
          name: "CIDCO",
          citySlug: null,
          cityLgdCode: null,
          cityName: "Aurangabad",
          stateCode: null,
          stateName: null,
          latitude: null,
          longitude: null,
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_11",
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.ambiguousParentLocations).toBe(1);
    expect(report.reviewQueue[0]?.category).toBe("AMBIGUOUS_PARENT");
  });

  it("12. ensures idempotent re-import creates zero duplicates on repeated runs", () => {
    const firstRecord = makeBaseRecord({
      sourceRecordId: "LGD_ULB_251488_VILLAGE_943429",
      name: "Bandra",
      citySlug: "mumbai",
      cityLgdCode: "251488",
      aliases: ["Bandra West"],
      pincodes: ["400050"],
      latitude: 19.0596,
      longitude: 72.8295,
    });

    const report = planCuratedLocalityImport({
      records: [firstRecord],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      existingAliases: EXISTING_ALIASES,
      importBatchId: "batch_test_12",
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.proposedUpdates).toBe(0);
    expect(report.summary.existingMatches).toBe(1);
  });

  it("13. supports controlled non-destructive enrichment updates while protecting manuallyVerified records", () => {
    const report = planCuratedLocalityImport({
      records: [
        // Sector 62 Noida is NOT manuallyVerified and is missing coordinates & PIN -> should propose controlled update
        makeBaseRecord({
          sourceRecordId: "AUTH_NOIDA_SEC62",
          name: "Sector 62",
          citySlug: "noida",
          cityLgdCode: "301210",
          classification: "SECTOR_COLONY",
          pincodes: ["201309"],
          latitude: 28.6279,
          longitude: 77.3649,
          aliases: ["Sec 62 Noida"],
        }),
        // Bandra Mumbai IS manuallyVerified -> metadata MUST NOT be overwritten blindly
        makeBaseRecord({
          sourceRecordId: "LGD_ULB_251488_VILLAGE_943429",
          name: "Bandra",
          citySlug: "mumbai",
          cityLgdCode: "251488",
          pincodes: ["400051"],
          latitude: 19.06,
          longitude: 72.83,
          aliases: [],
        }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      existingAliases: EXISTING_ALIASES,
      importBatchId: "batch_test_13",
      allowControlledUpdates: true,
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.proposedUpdates).toBe(1);
    expect(report.summary.existingMatches).toBe(1);
    expect(report.plannedUpdates[0]?.existingLocalityId).toBe("loc_existing_sec62_noida");
    expect(report.plannedUpdates[0]?.changes).toMatchObject({
      latitude: 28.6279,
      longitude: 77.3649,
      pincode: "201309",
      pincodes: ["201309"],
    });
    expect(report.plannedUpdates[0]?.aliasesToAdd).toEqual(["Sec 62 Noida"]);
  });

  it("14. rejects records with missing provenance or invalid locality names", () => {
    const report = planCuratedLocalityImport({
      records: [
        makeBaseRecord({ sourceRecordId: "BAD_PROV", sourceUrl: "" }),
        makeBaseRecord({ sourceRecordId: "BAD_NAME", name: "A" }),
      ],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_14",
    });

    expect(report.summary.proposedNewRecords).toBe(0);
    expect(report.summary.rejectedRecords).toBe(2);
    expect(report.rejectedItems.map((r) => r.category)).toEqual([
      "INVALID_PROVENANCE",
      "INVALID_NAME",
    ]);
  });

  it("15. guarantees DRY RUN performs ZERO database write calls", async () => {
    const plan = planCuratedLocalityImport({
      records: [makeBaseRecord({ sourceRecordId: "DRY_RUN_TEST_1", name: "Goregaon" })],
      cities: SAMPLE_CITIES,
      existingLocalities: EXISTING_LOCALITIES,
      importBatchId: "batch_test_15",
    });

    const adapter: LocalityImportWriteAdapter = {
      insertLocalitiesBatch: vi.fn(),
      applyLocalityUpdate: vi.fn(),
      upsertLocalityAliases: vi.fn(),
      recordImportRun: vi.fn(),
      invalidateCaches: vi.fn(),
    };

    const result = await executeCuratedLocalityImport(plan, adapter, { dryRun: true });

    expect(result.mode).toBe("DRY_RUN");
    expect(result.wroteToDatabase).toBe(false);
    expect(result.insertedCount).toBe(0);
    expect(adapter.insertLocalitiesBatch).not.toHaveBeenCalled();
    expect(adapter.applyLocalityUpdate).not.toHaveBeenCalled();
    expect(adapter.upsertLocalityAliases).not.toHaveBeenCalled();
    expect(adapter.recordImportRun).not.toHaveBeenCalled();
  });
});
