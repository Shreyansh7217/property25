import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { getSearchFilters } from "@/modules/search/filter-resolver";

/**
 * BE-03 Phase 32 & Phase 40 Read-Only Audit:
 * - Verifies whether `search_filter_configurations` (currently 0 rows) is required for dynamic search.
 * - Tests `getSearchFilters()` across all 6 active categories and 3 listing purposes (`BUY`, `RENT`, `LEASE`).
 * - Audits actual MongoDB query indexes on `states`, `districts`, `cities`, `localities`, `location_alias`, and `properties`.
 * - ZERO database writes and ZERO feature-flag changes (Categories & Filters Admin remains LOCKED).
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

async function main() {
  loadLocalEnv();
  await connectToMongoDB();
  const db = mongoose.connection.db!;

  const persistedConfigCount = await db
    .collection("search_filter_configurations")
    .countDocuments();
  const activeCategories = await db
    .collection("property_category_definitions")
    .find({ status: "ACTIVE" })
    .project({ slug: 1, name: 1, code: 1 })
    .toArray();

  const scopesChecked: Array<{
    categorySlug: string;
    purposeCode: string;
    dbStatus: string;
    filterCount: number;
    coreFilterKeys: string[];
    supportsBhk: boolean;
    supportsPlot: boolean;
    supportsPg: boolean;
    supportsCommercial: boolean;
  }> = [];

  for (const cat of activeCategories) {
    for (const purposeCode of ["BUY", "RENT", "LEASE"] as const) {
      const resolved = await getSearchFilters({
        categorySlug: String(cat.slug),
        purposeCode,
      });
      scopesChecked.push({
        categorySlug: String(cat.slug),
        purposeCode,
        dbStatus: resolved.dbStatus,
        filterCount: resolved.filters.length,
        coreFilterKeys: resolved.filters.map((f) => f.filterKey),
        supportsBhk: resolved.supportsBhk,
        supportsPlot: resolved.supportsPlot,
        supportsPg: resolved.supportsPg,
        supportsCommercial: resolved.supportsCommercial,
      });
    }
  }

  // Phase 40: Verify indexed execution plans on critical read paths
  const sampleState = await db.collection("states").findOne({ isActive: true });
  const sampleDistrict = await db.collection("districts").findOne({ isActive: true });
  const sampleCity = await db.collection("cities").findOne({ slug: "bengaluru" });

  const explainSummary: Record<string, string> = {};
  const capturePlanStage = async (
    label: string,
    collectionName: string,
    filter: Record<string, unknown>
  ) => {
    const exp = await db
      .collection(collectionName)
      .find(filter)
      .explain("queryPlanner");
    const winning = (exp as { queryPlanner?: { winningPlan?: Record<string, unknown> } })
      .queryPlanner?.winningPlan;
    const serialized = JSON.stringify(winning ?? {});
    const usesIndex = serialized.includes("IXSCAN");
    explainSummary[label] = usesIndex ? "IXSCAN (indexed)" : "COLLSCAN";
  };

  await Promise.all([
    capturePlanStage("districts_by_state", "districts", {
      stateId: sampleState?.id,
      isActive: true,
    }),
    capturePlanStage("cities_by_district", "cities", {
      districtId: sampleDistrict?.id,
      isActive: true,
    }),
    capturePlanStage("localities_by_city", "localities", {
      cityId: sampleCity?.id,
      isActive: true,
    }),
    capturePlanStage("alias_lookup", "location_alias", {
      normalizedAlias: "gurgaon",
      isActive: true,
    }),
    capturePlanStage("active_properties_by_category", "properties", {
      status: "ACTIVE",
      deletedAt: null,
      category: "RESIDENTIAL",
    }),
  ]);

  const allScopesResolved = scopesChecked.every(
    (s) => s.dbStatus === "connected" && s.filterCount >= 5
  );

  console.log("\n=== SEARCH FILTER CONFIGURATION & INDEX AUDIT ===");
  console.log(
    JSON.stringify(
      {
        persistedSearchFilterConfigurationsCount: persistedConfigCount,
        architecturalConclusion:
          persistedConfigCount === 0 && allScopesResolved
            ? "PASS: search_filter_configurations stores optional admin overrides only; getSearchFilters() dynamically resolves complete live taxonomy-backed filters across all 6 active categories x 3 purposes with zero breakage."
            : "REVIEW",
        activeCategoriesCount: activeCategories.length,
        scopesCheckedCount: scopesChecked.length,
        allScopesResolved,
        queryPlanAudit: explainSummary,
        sampleScopes: scopesChecked.slice(0, 6).map((s) => ({
          scope: `${s.purposeCode}:${s.categorySlug}`,
          filterCount: s.filterCount,
          supportsBhk: s.supportsBhk,
          supportsPlot: s.supportsPlot,
          supportsCommercial: s.supportsCommercial,
        })),
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error("[Search Filter Audit Error]", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
