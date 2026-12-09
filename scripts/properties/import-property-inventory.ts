import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { prisma } from "@/lib/db/client";
import type { AuthorizationActor } from "@/lib/auth/session";
import { runAuthorizedPropertyInventoryImport } from "@/modules/properties/inventory-import-service";

/**
 * BE-03 Property Inventory Onboarding & Data Quality CLI (Phases 24–30, 36, 38–39, 48).
 *
 * SAFETY DEFAULTS:
 * - Always defaults to DRY RUN (`mode: "PREVIEW"` — ZERO database writes).
 * - Requires explicit `--apply --confirm-apply` flags AND an existing active SUPER_ADMIN actor to create DRAFT records.
 * - NEVER auto-publishes imported rows to ACTIVE.
 * - Supports `--scorecard` to output a read-only Phase 24 & Phase 36 Location + Property Data Quality Scorecard.
 *
 * Usage:
 *   npm run data:scorecard
 *   tsx scripts/properties/import-property-inventory.ts --input=path/to/inventory.csv
 *   tsx scripts/properties/import-property-inventory.ts --input=path/to/inventory.csv --apply --confirm-apply
 */

function loadLocalEnv(): void {
  for (const envFile of [".env.local", ".env"]) {
    const full = path.resolve(process.cwd(), envFile);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]!]) {
        process.env[match[1]!] = match[2]!.replace(/^["']|["']$/g, "");
      }
    }
  }
}

function getArgValue(argv: string[], prefix: string): string | null {
  const found = argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

async function generateLiveDataQualityScorecard(reportPath: string | null) {
  await connectToMongoDB();
  const db = mongoose.connection.db!;

  const [
    statesCount,
    districtsCount,
    citiesCount,
    localities,
    subLocalitiesCount,
    aliasesCount,
    properties,
    locations,
    mediaRefCount,
    propertyMediaCount,
    categoriesCount,
    typesCount,
    fieldDefsCount,
    typeFieldBindingsCount,
    filterConfigsCount,
  ] = await Promise.all([
    db.collection("states").countDocuments({ isActive: true }),
    db.collection("districts").countDocuments({ isActive: true }),
    db.collection("cities").countDocuments({ isActive: true }),
    db.collection("localities").find({}).toArray(),
    db.collection("sub_localities").countDocuments({ isActive: true }),
    db.collection("location_alias").countDocuments({ isActive: true }),
    db.collection("properties").find({ deletedAt: null }).toArray(),
    db.collection("locations").find({}).toArray(),
    db.collection("media_references").countDocuments().catch(() => 0),
    db.collection("property_media").countDocuments().catch(() => 0),
    db.collection("property_category_definitions").countDocuments(),
    db.collection("property_type_definitions").countDocuments(),
    db.collection("property_field_definitions").countDocuments(),
    db.collection("property_type_fields").countDocuments(),
    db.collection("search_filter_configurations").countDocuments(),
  ]);

  const cityIds = Array.from(new Set(localities.map((l) => String(l.cityId))));
  const cityDocs = await db
    .collection("cities")
    .find({ id: { $in: cityIds } })
    .project({ id: 1, name: 1 })
    .toArray();
  const cityNameById = new Map(cityDocs.map((c) => [String(c.id), String(c.name)]));
  const locationById = new Map(locations.map((l) => [String(l.id), l]));

  const localitiesByCity: Record<string, number> = {};
  let validParentMappings = 0;
  let localitiesWithCoords = 0;
  let localitiesWithPincode = 0;
  let localitiesWithSource = 0;
  let localitiesNeedsReview = 0;

  for (const loc of localities) {
    const cName = cityNameById.get(String(loc.cityId));
    if (cName) {
      validParentMappings += 1;
      localitiesByCity[cName] = (localitiesByCity[cName] ?? 0) + 1;
    }
    if (typeof loc.latitude === "number" && typeof loc.longitude === "number") {
      localitiesWithCoords += 1;
    }
    if (loc.pincode || (Array.isArray(loc.pincodes) && loc.pincodes.length > 0)) {
      localitiesWithPincode += 1;
    }
    if (loc.sourceName) localitiesWithSource += 1;
    if (loc.verificationStatus === "NEEDS_REVIEW") localitiesNeedsReview += 1;
  }

  const propertiesByStatus: Record<string, number> = {};
  const propertiesByCity: Record<string, number> = {};
  const propertiesByCategory: Record<string, number> = {};
  const propertiesByPurpose: Record<string, number> = {};
  let missingRequiredCoreFields = 0;
  let missingPropertyMediaRows = 0;
  const locationMismatches: Array<{ propertyId: string; slug: string; issue: string }> = [];

  const propMediaAgg = await db
    .collection("property_media")
    .aggregate([{ $group: { _id: "$propertyId", count: { $sum: 1 } } }])
    .toArray();
  const propMediaMap = new Map(propMediaAgg.map((r) => [String(r._id), Number(r.count)]));

  for (const prop of properties) {
    const st = String(prop.status ?? "UNKNOWN");
    propertiesByStatus[st] = (propertiesByStatus[st] ?? 0) + 1;
    const cat = String(prop.category ?? "UNKNOWN");
    propertiesByCategory[cat] = (propertiesByCategory[cat] ?? 0) + 1;
    const purp = String(prop.listingPurposeCode ?? prop.transactionType ?? "UNKNOWN");
    propertiesByPurpose[purp] = (propertiesByPurpose[purp] ?? 0) + 1;

    const loc = locationById.get(String(prop.locationId));
    const cityLabel = loc?.city ? String(loc.city) : "UNRESOLVED";
    propertiesByCity[cityLabel] = (propertiesByCity[cityLabel] ?? 0) + 1;

    if (!prop.title || Number(prop.price ?? 0) <= 0 || !prop.description || !loc) {
      missingRequiredCoreFields += 1;
    }
    if ((propMediaMap.get(String(prop.id)) ?? 0) === 0) {
      missingPropertyMediaRows += 1;
    }
    if (loc && prop.slug && loc.locality) {
      const slugNorm = String(prop.slug).toLowerCase();
      const locSlugNorm = String(loc.slug ?? "").toLowerCase();
      if (
        locSlugNorm.includes("greater-kailash") &&
        String(loc.locality).toLowerCase() === "dwarka"
      ) {
        locationMismatches.push({
          propertyId: String(prop.id),
          slug: String(prop.slug),
          issue: `Bridge location slug "${loc.slug}" displays locality "${loc.locality}" (data audit notice — untouched).`,
        });
      }
      void slugNorm;
    }
  }

  const scorecard = {
    generatedAt: new Date().toISOString(),
    mode: "READ_ONLY_AUDIT",
    databaseCounts: {
      statesAndUts: statesCount,
      districts: districtsCount,
      citiesAndTowns: citiesCount,
      localities: localities.length,
      subLocalities: subLocalitiesCount,
      locationAliases: aliasesCount,
      propertyCategories: categoriesCount,
      propertyTypes: typesCount,
      dynamicFieldDefinitions: fieldDefsCount,
      propertyTypeFieldBindings: typeFieldBindingsCount,
      searchFilterConfigurations: filterConfigsCount,
    },
    locationScorecard: {
      totalLocalities: localities.length,
      validParentMappings,
      orphanLocalities: localities.length - validParentMappings,
      localitiesByCity,
      coordinateCoverage: `${localitiesWithCoords}/${localities.length}`,
      pincodeCoverage: `${localitiesWithPincode}/${localities.length}`,
      sourceCoverage: `${localitiesWithSource}/${localities.length}`,
      needsReviewRecords: localitiesNeedsReview,
    },
    propertyScorecard: {
      totalActiveNonDeleted: properties.length,
      publishedActiveCount: propertiesByStatus.ACTIVE ?? 0,
      pendingModerationCount: propertiesByStatus.PENDING_MODERATION ?? 0,
      draftCount: propertiesByStatus.DRAFT ?? 0,
      byStatus: propertiesByStatus,
      byCity: propertiesByCity,
      byCategory: propertiesByCategory,
      byPurpose: propertiesByPurpose,
      missingRequiredCoreFields,
      propertyMediaCollectionRows: propertyMediaCount,
      mediaReferenceLinks: mediaRefCount,
      listingsWithoutPropertyMediaRows: missingPropertyMediaRows,
      locationAuditNotices: locationMismatches,
    },
  };

  if (reportPath) {
    const out = path.resolve(process.cwd(), reportPath);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(scorecard, null, 2), "utf8");
  }

  console.log("\n=== LAND SPACE FINDER DATA QUALITY SCORECARD ===");
  console.log(JSON.stringify(scorecard, null, 2));
}

async function main() {
  loadLocalEnv();
  const argv = process.argv.slice(2);
  const args = new Set(argv);
  const reportArg = getArgValue(argv, "--report=");

  if (args.has("--scorecard") || !getArgValue(argv, "--input=")) {
    await generateLiveDataQualityScorecard(
      reportArg ?? "data/locations/data-quality-scorecard.json"
    );
    return;
  }

  const inputPath = path.resolve(process.cwd(), getArgValue(argv, "--input=")!);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  const isApply = args.has("--apply");
  const isConfirmed = args.has("--confirm-apply");
  const mode = isApply && isConfirmed ? "IMPORT_DRAFTS" : "PREVIEW";

  if (isApply && !isConfirmed) {
    throw new Error(
      "Safety abort: --apply requires explicit --confirm-apply flag. Imported records always enter as DRAFT."
    );
  }

  await connectToMongoDB();
  const adminUser = await prisma.user.findFirst({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      roles: { has: "SUPER_ADMIN" },
    },
    select: { id: true, email: true, fullName: true, roles: true },
  });

  if (!adminUser) {
    throw new Error("No active SUPER_ADMIN account found to authorize property inventory import.");
  }

  const actor: AuthorizationActor = {
    isAuthenticated: true,
    userId: adminUser.id,
    roles: ["SUPER_ADMIN"],
    organizations: [],
    activeRole: "SUPER_ADMIN",
  };

  const rawContent = fs.readFileSync(inputPath, "utf8");
  const isJson = inputPath.toLowerCase().endsWith(".json");
  const result = await runAuthorizedPropertyInventoryImport(actor, {
    mode,
    ...(isJson ? { rows: JSON.parse(rawContent) } : { csvText: rawContent }),
  });

  if (reportArg) {
    const out = path.resolve(process.cwd(), reportArg);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(result, null, 2), "utf8");
  }

  console.log("\n=== PROPERTY INVENTORY IMPORT SUMMARY ===");
  console.log(
    JSON.stringify(
      {
        mode: result.mode,
        wroteToDatabase: result.wroteToDatabase,
        importBatchId: result.importBatchId,
        totalRows: result.validation.totalRows,
        validRowsCount: result.validation.validRowsCount,
        invalidRowsCount: result.validation.invalidRowsCount,
        duplicateExternalIdCount: result.validation.duplicateExternalIdCount,
        similarReviewFlagsCount: result.validation.similarReviewFlagsCount,
        createdDraftsCount: result.createdDrafts.length,
        errors: result.validation.errors.slice(0, 25),
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error("[Property Inventory CLI Error]", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
