import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  CountryModel,
  StateModel,
  DistrictModel,
  CityModel,
  LocalityModel,
  LocationAliasModel,
  LocationModel,
  SearchRegionModel,
  SearchRegionCityModel,
  LocationImportRunModel,
} from "@/models/Location";
import { PropertyModel } from "@/models/Property";
import {
  parseIndiaLgdDataset,
  LGD_SOURCE_NAME,
  LGD_SOURCE_VERSION,
  LGD_SOURCE_URL,
} from "@/modules/locations/india-lgd-dataset";
import { normalizeLocationAliasText } from "@/validations/locations";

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

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex").slice(0, 12);
  return `cm${ts}${rand}`;
}

async function runBatchedBulkWrite<T extends mongoose.AnyBulkWriteOperation>(
  collection: {
    bulkWrite: (
      operations: never,
      options?: { ordered?: boolean }
    ) => Promise<{ upsertedCount: number; modifiedCount: number; matchedCount: number }>;
  },
  ops: T[],
  batchSize = 500
): Promise<{ upsertedCount: number; modifiedCount: number; matchedCount: number }> {
  let upsertedCount = 0;
  let modifiedCount = 0;
  let matchedCount = 0;
  for (let i = 0; i < ops.length; i += batchSize) {
    const chunk = ops.slice(i, i + batchSize);
    if (chunk.length === 0) continue;
    const res = await collection.bulkWrite(chunk as never, { ordered: false });
    upsertedCount += res.upsertedCount;
    modifiedCount += res.modifiedCount;
    matchedCount += res.matchedCount;
  }
  return { upsertedCount, modifiedCount, matchedCount };
}

async function validateLiveDatabase(): Promise<void> {
  await connectToMongoDB();
  const [
    states,
    districts,
    citiesCount,
    citiesMissingState,
    citiesDuplicateSlugs,
    citiesDuplicateLgd,
    aliasesCount,
    properties,
    locations,
    regions,
    regionLinks,
    latestRun,
  ] = await Promise.all([
    StateModel.find({ isActive: true }).lean(),
    DistrictModel.find({ isActive: true }).lean(),
    CityModel.countDocuments({ isActive: true }),
    CityModel.aggregate([
      {
        $lookup: {
          from: "states",
          localField: "stateId",
          foreignField: "id",
          as: "st",
        },
      },
      { $match: { st: { $size: 0 } } },
      { $count: "count" },
    ]),
    CityModel.aggregate([
      { $group: { _id: "$slug", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]),
    CityModel.aggregate([
      { $match: { lgdCode: { $type: "string" } } },
      { $group: { _id: "$lgdCode", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]),
    LocationAliasModel.countDocuments({ isActive: true }),
    PropertyModel.find({ deletedAt: null }).select("id slug title locationId").lean(),
    LocationModel.find({}).select("id city state locality cityRefId localityRefId").lean(),
    SearchRegionModel.find({ isActive: true }).lean(),
    SearchRegionCityModel.find({}).lean(),
    LocationImportRunModel.findOne({ mode: "LIVE" }).sort({ startedAt: -1 }).lean(),
  ]);

  const activeStates = states.filter((s) => s.type === "STATE");
  const activeUts = states.filter((s) => s.type === "UNION_TERRITORY");

  const expectedUtCodes = new Set(["AN", "CH", "DH", "DL", "JK", "LA", "LD", "PY"]);
  const actualUtCodes = new Set(activeUts.map((s) => String(s.code)));
  const missingUtCodes = [...expectedUtCodes].filter((c) => !actualUtCodes.has(c));
  const extraUtCodes = [...actualUtCodes].filter((c) => !expectedUtCodes.has(c));

  const stateIdSet = new Set(states.map((s) => String(s.id)));
  const orphanDistricts = districts.filter((d) => !stateIdSet.has(String(d.stateId)));

  const locById = new Map(locations.map((l) => [String(l.id), l]));
  const cityRefIds = new Set(
    (await CityModel.find({ id: { $in: locations.map((l) => l.cityRefId).filter(Boolean) } }).select("id").lean()).map(
      (c) => String(c.id)
    )
  );
  const brokenProperties = properties.filter((p) => {
    const loc = locById.get(String(p.locationId));
    if (!loc) return true;
    if (loc.cityRefId && !cityRefIds.has(String(loc.cityRefId))) return true;
    return false;
  });

  // Check city counts per state/UT (every single one of 36 States/UTs MUST have >= 1 city/town!)
  const cityCountsByStateId = new Map<string, number>();
  const aggByState = await CityModel.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$stateId", count: { $sum: 1 } } },
  ]);
  for (const row of aggByState) {
    cityCountsByStateId.set(String(row._id), Number(row.count));
  }
  const statesWithZeroCities = states.filter((s) => (cityCountsByStateId.get(String(s.id)) ?? 0) === 0);

  const errors: string[] = [];
  if (activeStates.length !== 28) errors.push(`Expected 28 active States, found ${activeStates.length}`);
  if (activeUts.length !== 8) errors.push(`Expected 8 active Union Territories, found ${activeUts.length}`);
  if (missingUtCodes.length > 0 || extraUtCodes.length > 0) {
    errors.push(`UT classification mismatch: missing=${missingUtCodes.join(",")}, extra=${extraUtCodes.join(",")}`);
  }
  if (districts.length < 700) errors.push(`Expected full India districts (~790), found ${districts.length}`);
  if (orphanDistricts.length > 0) errors.push(`Found ${orphanDistricts.length} orphan districts`);
  if (citiesCount < 5000) errors.push(`Expected 5,000+ cities/towns, found ${citiesCount}`);
  if ((citiesMissingState[0]?.count ?? 0) > 0) errors.push(`Found orphan cities with missing stateId`);
  if (citiesDuplicateSlugs.length > 0) errors.push(`Found ${citiesDuplicateSlugs.length} duplicate city slugs`);
  if (citiesDuplicateLgd.length > 0) errors.push(`Found ${citiesDuplicateLgd.length} duplicate city lgdCodes`);
  if (statesWithZeroCities.length > 0) {
    errors.push(`States/UTs with 0 cities: ${statesWithZeroCities.map((s) => s.name).join(", ")}`);
  }
  if (brokenProperties.length > 0) {
    errors.push(`Broken property location references: ${brokenProperties.map((p) => p.slug).join(", ")}`);
  }

  console.log("\n=== PAN-INDIA LOCATION DATABASE VALIDATION ===");
  console.log(
    JSON.stringify(
      {
        statesCount: activeStates.length,
        unionTerritoriesCount: activeUts.length,
        totalStatesAndUts: states.length,
        districtsCount: districts.length,
        citiesAndTownsCount: citiesCount,
        aliasesCount,
        searchRegionsCount: regions.length,
        searchRegionCityLinksCount: regionLinks.length,
        propertiesVerified: properties.length,
        brokenPropertiesCount: brokenProperties.length,
        orphanDistrictsCount: orphanDistricts.length,
        duplicateCitySlugsCount: citiesDuplicateSlugs.length,
        duplicateCityLgdCodesCount: citiesDuplicateLgd.length,
        statesWithZeroCities: statesWithZeroCities.map((s) => s.name),
        latestImportRunId: latestRun?.id ?? null,
        status: errors.length === 0 ? "PASS" : "FAIL",
        errors,
      },
      null,
      2
    )
  );

  if (errors.length > 0) {
    process.exitCode = 1;
  }
}

async function runImport(dryRun: boolean): Promise<void> {
  const startedAt = new Date();
  console.log(`\n[Pan-India Location Import] Mode: ${dryRun ? "DRY_RUN" : "LIVE"} | Source: ${LGD_SOURCE_NAME} (${LGD_SOURCE_VERSION})`);

  const parsed = parseIndiaLgdDataset();
  console.log(
    `[Dataset Parsed] ${parsed.stats.statesCount} States + ${parsed.stats.unionTerritoriesCount} UTs | ${parsed.stats.districtsCount} Districts | ${parsed.stats.citiesAndTownsCount} Cities/Towns (${parsed.stats.citiesWithPincodeCount} with PIN codes, ${parsed.stats.lakshadweepCensusTownsCount} Lakshadweep Census Towns, ${parsed.stats.mergedDuplicatesCount} LGD administrative duplicates merged)`
  );

  await connectToMongoDB();
  const db = mongoose.connection.db!;

  // 1. Resolve or create India Country (preserving existing ID)
  const existingCountry = await CountryModel.findOne({ code: "IN" }).lean();
  const indiaId = existingCountry ? String(existingCountry.id) : generateCuid();
  const now = new Date();

  if (!existingCountry && !dryRun) {
    await db.collection("countries").insertOne({
      _id: indiaId,
      id: indiaId,
      code: "IN",
      name: "India",
      slug: "india",
      phoneCode: "+91",
      currencyCode: "INR",
      isActive: true,
      displayOrder: 1,
      createdAt: now,
      updatedAt: now,
    } as never);
  }

  // 2. Load existing States, Districts, Cities, Aliases for idempotent ID-preserving reconciliation
  const [existingStates, existingDistricts, existingCities, existingAliases, existingProperties, existingLocations] =
    await Promise.all([
      StateModel.find({}).lean(),
      DistrictModel.find({}).lean(),
      CityModel.find({}).lean(),
      LocationAliasModel.find({}).lean(),
      PropertyModel.find({ deletedAt: null }).select("id slug locationId").lean(),
      LocationModel.find({}).select("id city state locality cityRefId").lean(),
    ]);

  const existingStateByCode = new Map(existingStates.map((s) => [String(s.code).toUpperCase(), s]));
  const existingStateBySlug = new Map(existingStates.map((s) => [String(s.slug), s]));
  const existingStateByLgd = new Map(
    existingStates.filter((s) => s.lgdCode).map((s) => [String(s.lgdCode), s])
  );

  // Prepare State upserts
  const stateIdByLgd = new Map<string, string>();
  const stateIdByIso = new Map<string, string>();
  const stateOps: mongoose.AnyBulkWriteOperation[] = [];
  let statesInserted = 0;
  let statesPreserved = 0;

  for (const s of parsed.states) {
    const existing =
      existingStateByLgd.get(s.lgdCode) ??
      existingStateByCode.get(s.isoCode) ??
      existingStateBySlug.get(s.slug);

    const id = existing ? String(existing.id) : generateCuid();
    stateIdByLgd.set(s.lgdCode, id);
    stateIdByIso.set(s.isoCode, id);
    if (existing) statesPreserved += 1;
    else statesInserted += 1;

    stateOps.push({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            id,
            countryId: indiaId,
            code: s.isoCode,
            name: s.name,
            slug: s.slug,
            type: s.type,
            lgdCode: s.lgdCode,
            census2011Code: s.census2011Code,
            normalizedName: s.normalizedName,
            sourceName: parsed.sourceName,
            sourceVersion: parsed.sourceVersion,
            lastVerifiedAt: now,
            isActive: existing ? Boolean(existing.isActive) : true,
            displayOrder: s.displayOrder,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        upsert: true,
      },
    } as mongoose.AnyBulkWriteOperation);
  }

  // Prepare District upserts
  const existingDistrictByLgd = new Map(
    existingDistricts.filter((d) => d.lgdCode).map((d) => [String(d.lgdCode), d])
  );
  const existingDistrictBySlug = new Map(existingDistricts.map((d) => [String(d.slug), d]));
  const districtIdByLgd = new Map<string, string>();
  const districtOps: mongoose.AnyBulkWriteOperation[] = [];
  let districtsInserted = 0;
  let districtsPreserved = 0;

  for (const d of parsed.districts) {
    const stateId = stateIdByLgd.get(d.stateLgdCode)!;
    const existing = existingDistrictByLgd.get(d.lgdCode) ?? existingDistrictBySlug.get(d.slug);
    const id = existing ? String(existing.id) : generateCuid();
    districtIdByLgd.set(d.lgdCode, id);
    if (existing) districtsPreserved += 1;
    else districtsInserted += 1;

    districtOps.push({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            id,
            stateId,
            name: d.name,
            slug: d.slug,
            normalizedName: d.normalizedName,
            lgdCode: d.lgdCode,
            census2011Code: d.census2011Code,
            isActive: existing ? Boolean(existing.isActive) : true,
            displayOrder: d.displayOrder,
            sourceName: parsed.sourceName,
            sourceVersion: parsed.sourceVersion,
            lastVerifiedAt: now,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        upsert: true,
      },
    } as mongoose.AnyBulkWriteOperation);
  }

  // Prepare City upserts (preserving ALL 12 existing canonical city IDs, coordinates, and SEO copy!)
  const existingCityByLgd = new Map(
    existingCities.filter((c) => c.lgdCode).map((c) => [String(c.lgdCode), c])
  );
  const existingCityBySlug = new Map(existingCities.map((c) => [String(c.slug), c]));
  const cityIdBySlug = new Map<string, string>();
  const cityOps: mongoose.AnyBulkWriteOperation[] = [];
  let citiesInserted = 0;
  let citiesPreserved = 0;

  for (const c of parsed.cities) {
    const stateId = stateIdByLgd.get(c.stateLgdCode)!;
    const districtId = c.districtLgdCode ? districtIdByLgd.get(c.districtLgdCode) ?? null : null;

    const existing =
      (c.lgdCode ? existingCityByLgd.get(c.lgdCode) : undefined) ??
      existingCityBySlug.get(c.slug);

    const id = existing ? String(existing.id) : generateCuid();
    cityIdBySlug.set(c.slug, id);
    if (existing) citiesPreserved += 1;
    else citiesInserted += 1;

    const existingOrder = Number(existing?.displayOrder ?? 0);
    const updateSet: Record<string, unknown> = {
      id,
      stateId,
      districtId,
      name: c.name,
      slug: c.slug,
      administrativeDistrict: c.districtName ?? (existing?.administrativeDistrict ?? null),
      alternateLgdCodes: c.alternateLgdCodes,
      census2011Code: c.census2011Code,
      settlementType: c.settlementType,
      normalizedName: c.normalizedName,
      pincodes: c.pincodes,
      sourceName: c.sourceName,
      sourceVersion: c.sourceVersion,
      lastVerifiedAt: now,
      isActive: existing ? Boolean(existing.isActive) : true,
      isPopular: existing?.isPopular ? true : c.isPopular,
      displayOrder: existingOrder > 0 && existingOrder <= 12 ? existingOrder : c.displayOrder,
      updatedAt: now,
    };

    // Only set lgdCode when non-null so partial unique index `{ lgdCode: { $type: "string" } }` never collides on null
    if (c.lgdCode) {
      updateSet.lgdCode = c.lgdCode;
    }

    cityOps.push({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: updateSet,
          $setOnInsert: {
            latitude: null,
            longitude: null,
            seoTitle: null,
            seoDescription: null,
            createdAt: now,
          },
        },
        upsert: true,
      },
    } as mongoose.AnyBulkWriteOperation);
  }

  // Prepare Aliases upserts (State aliases + City aliases) idempotently by (targetType, targetId, normalizedAlias)
  const existingAliasKeySet = new Set(
    existingAliases.map(
      (a) => `${String(a.targetType)}::${String(a.targetId)}::${String(a.normalizedAlias)}`
    )
  );
  const aliasOps: mongoose.AnyBulkWriteOperation[] = [];
  const plannedAliasKeys = new Set<string>();
  let aliasesInserted = 0;
  let aliasesPreserved = 0;

  const enqueueAlias = (
    targetType: "STATE" | "CITY",
    targetId: string,
    aliasText: string
  ) => {
    const normalizedAlias = normalizeLocationAliasText(aliasText);
    if (normalizedAlias.length < 2) return;
    const key = `${targetType}::${targetId}::${normalizedAlias}`;
    if (plannedAliasKeys.has(key)) return;
    plannedAliasKeys.add(key);

    if (existingAliasKeySet.has(key)) {
      aliasesPreserved += 1;
      return;
    }
    aliasesInserted += 1;
    const id = generateCuid();
    aliasOps.push({
      updateOne: {
        filter: { targetType, targetId, normalizedAlias },
        update: {
          $setOnInsert: {
            _id: id,
            id,
            targetType,
            targetId,
            alias: aliasText.trim(),
            normalizedAlias,
            countryId: null,
            stateId: targetType === "STATE" ? targetId : null,
            districtId: null,
            cityId: targetType === "CITY" ? targetId : null,
            localityId: null,
            subLocalityId: null,
            searchRegionId: null,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
        },
        upsert: true,
      },
    } as mongoose.AnyBulkWriteOperation);
  };

  for (const s of parsed.states) {
    const stateId = stateIdByLgd.get(s.lgdCode)!;
    for (const a of s.aliases) enqueueAlias("STATE", stateId, a);
  }
  for (const c of parsed.cities) {
    const cityId = cityIdBySlug.get(c.slug)!;
    for (const a of c.aliases) enqueueAlias("CITY", cityId, a);
  }

  // Verify existing properties' cityRefId will remain untouched
  const finalCityIdSet = new Set(cityIdBySlug.values());
  const untouchedExtraExistingCities = existingCities.filter(
    (ec) => !finalCityIdSet.has(String(ec.id))
  );
  for (const ec of untouchedExtraExistingCities) finalCityIdSet.add(String(ec.id));

  const locById = new Map(existingLocations.map((l) => [String(l.id), l]));
  const brokenPropertyRefs = existingProperties.filter((p) => {
    const loc = locById.get(String(p.locationId));
    if (!loc) return true;
    if (loc.cityRefId && !finalCityIdSet.has(String(loc.cityRefId))) return true;
    return false;
  });

  if (brokenPropertyRefs.length > 0) {
    throw new Error(
      `Safety abort: ${brokenPropertyRefs.length} existing properties would have unresolved city references.`
    );
  }

  let writeStats = {
    states: { upsertedCount: statesInserted, modifiedCount: 0, matchedCount: statesPreserved },
    districts: { upsertedCount: districtsInserted, modifiedCount: 0, matchedCount: districtsPreserved },
    cities: { upsertedCount: citiesInserted, modifiedCount: 0, matchedCount: citiesPreserved },
    aliases: { upsertedCount: aliasesInserted, modifiedCount: 0, matchedCount: aliasesPreserved },
  };

  if (!dryRun) {
    // Drop legacy stateId_1_name_1 unique index on cities if present (distinct towns in different districts can share a name!)
    const cityIndexes = await db.collection("cities").indexes().catch(() => []);
    if (cityIndexes.some((idx) => idx.name === "stateId_1_name_1" && idx.unique)) {
      console.log("[Index Migration] Dropping legacy unique index cities.stateId_1_name_1 to support multi-district homonym towns...");
      await db.collection("cities").dropIndex("stateId_1_name_1");
    }

    const statesRes = await runBatchedBulkWrite(db.collection("states"), stateOps, 500);
    const districtsRes = await runBatchedBulkWrite(db.collection("districts"), districtOps, 500);
    const citiesRes = await runBatchedBulkWrite(db.collection("cities"), cityOps, 500);
    const aliasesRes = await runBatchedBulkWrite(db.collection("location_alias"), aliasOps, 500);

    writeStats = {
      states: statesRes,
      districts: districtsRes,
      cities: citiesRes,
      aliases: aliasesRes,
    };

    // Ensure optimal indexes across all location collections (idempotent against Mongoose auto-indexes)
    console.log("[Indexes] Creating & verifying pan-India search indexes...");
    const ensureIndex = async (
      colName: string,
      spec: Record<string, 1 | -1>,
      options?: Record<string, unknown>
    ) => {
      try {
        await db.collection(colName).createIndex(spec as never, options as never);
      } catch (err: unknown) {
        const code = (err as { code?: number })?.code;
        if (code === 85 || code === 86) {
          // Index already exists under Mongoose schema metadata options; keep existing
          return;
        }
        throw err;
      }
    };

    await Promise.all([
      ensureIndex("states", { lgdCode: 1 }),
      ensureIndex("states", { normalizedName: 1 }),
      ensureIndex("states", { type: 1, isActive: 1, name: 1 }),
      ensureIndex("districts", { id: 1 }),
      ensureIndex("districts", { slug: 1 }, { unique: true }),
      ensureIndex(
        "districts",
        { lgdCode: 1 },
        { unique: true, partialFilterExpression: { lgdCode: { $type: "string" } } }
      ),
      ensureIndex("districts", { stateId: 1, isActive: 1, name: 1 }),
      ensureIndex("districts", { normalizedName: 1, isActive: 1 }),
      ensureIndex(
        "cities",
        { lgdCode: 1 },
        { unique: true, partialFilterExpression: { lgdCode: { $type: "string" } } }
      ),
      ensureIndex("cities", { stateId: 1, isActive: 1, name: 1 }),
      ensureIndex("cities", { districtId: 1, isActive: 1, name: 1 }),
      ensureIndex("cities", { stateId: 1, districtId: 1, name: 1 }),
      ensureIndex("cities", { normalizedName: 1, isActive: 1 }),
      ensureIndex("cities", { pincodes: 1 }),
      ensureIndex("location_alias", { districtId: 1 }),
      ensureIndex("location_import_runs", { startedAt: -1 }),
    ]);
  }

  const completedAt = new Date();
  const totalInserted =
    writeStats.states.upsertedCount +
    writeStats.districts.upsertedCount +
    writeStats.cities.upsertedCount +
    writeStats.aliases.upsertedCount;
  const totalUpdated =
    writeStats.states.modifiedCount +
    writeStats.districts.modifiedCount +
    writeStats.cities.modifiedCount +
    writeStats.aliases.modifiedCount;
  const totalPreserved = statesPreserved + districtsPreserved + citiesPreserved + aliasesPreserved;

  const [finalStatesCount, finalUtsCount, finalDistrictsCount, finalCitiesCount, finalAliasesCount, finalLocalitiesCount] =
    dryRun
      ? [
          parsed.stats.statesCount,
          parsed.stats.unionTerritoriesCount,
          parsed.stats.districtsCount,
          parsed.stats.citiesAndTownsCount + untouchedExtraExistingCities.length,
          existingAliases.length + aliasesInserted,
          await LocalityModel.countDocuments({ isActive: true }),
        ]
      : await Promise.all([
          StateModel.countDocuments({ isActive: true, type: "STATE" }),
          StateModel.countDocuments({ isActive: true, type: "UNION_TERRITORY" }),
          DistrictModel.countDocuments({ isActive: true }),
          CityModel.countDocuments({ isActive: true }),
          LocationAliasModel.countDocuments({ isActive: true }),
          LocalityModel.countDocuments({ isActive: true }),
        ]);

  const reportPayload = {
    mode: dryRun ? "DRY_RUN" : "LIVE",
    datasetName: LGD_SOURCE_NAME,
    sourceVersion: LGD_SOURCE_VERSION,
    sourceUrl: LGD_SOURCE_URL,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    durationMs: completedAt.getTime() - startedAt.getTime(),
    totals: {
      states: finalStatesCount,
      unionTerritories: finalUtsCount,
      totalStatesAndUts: finalStatesCount + finalUtsCount,
      districts: finalDistrictsCount,
      citiesAndTowns: finalCitiesCount,
      localities: finalLocalitiesCount,
      aliases: finalAliasesCount,
      propertiesVerified: existingProperties.length,
      brokenPropertyRefs: brokenPropertyRefs.length,
    },
    operations: {
      inserted: totalInserted,
      updated: totalUpdated,
      preserved: totalPreserved,
      mergedDuplicates: parsed.mergedDuplicates.length,
      breakdown: writeStats,
    },
    mergedDuplicates: parsed.mergedDuplicates,
    byState: parsed.stats.byState,
  };

  if (!dryRun) {
    const runId = generateCuid();
    await db.collection("location_import_runs").insertOne({
      _id: runId,
      id: runId,
      datasetName: LGD_SOURCE_NAME,
      sourceUrl: LGD_SOURCE_URL,
      sourceVersion: LGD_SOURCE_VERSION,
      mode: "LIVE",
      status: "COMPLETED",
      statesCount: finalStatesCount,
      unionTerritoriesCount: finalUtsCount,
      districtsCount: finalDistrictsCount,
      citiesCount: finalCitiesCount,
      aliasesCount: finalAliasesCount,
      insertedCount: totalInserted,
      updatedCount: totalUpdated,
      preservedCount: totalPreserved,
      mergedDuplicatesCount: parsed.mergedDuplicates.length,
      errorCount: 0,
      summaryJson: {
        durationMs: reportPayload.durationMs,
        breakdown: writeStats,
        mergedDuplicates: parsed.mergedDuplicates,
        citiesWithDistrictCount: parsed.stats.citiesWithDistrictCount,
        citiesWithPincodeCount: parsed.stats.citiesWithPincodeCount,
        lakshadweepCensusTownsCount: parsed.stats.lakshadweepCensusTownsCount,
        propertiesVerified: existingProperties.length,
      },
      startedAt,
      completedAt,
      createdAt: completedAt,
      updatedAt: completedAt,
    } as never);

    fs.writeFileSync(
      path.resolve(process.cwd(), "data/india-lgd/import-report.json"),
      JSON.stringify(reportPayload, null, 2),
      "utf8"
    );
  }

  console.log("\n=== IMPORT SUMMARY ===");
  console.log(
    JSON.stringify(
      {
        mode: reportPayload.mode,
        durationMs: reportPayload.durationMs,
        totals: reportPayload.totals,
        operations: reportPayload.operations,
        mergedDuplicates: reportPayload.mergedDuplicates,
      },
      null,
      2
    )
  );
}

async function main() {
  loadLocalEnv();
  const args = new Set(process.argv.slice(2));
  try {
    if (args.has("--validate")) {
      await validateLiveDatabase();
    } else {
      await runImport(args.has("--dry-run"));
    }
  } finally {
    await mongoose.disconnect().catch(() => undefined);
  }
}

main().catch((err) => {
  console.error("[Pan-India Location Import Error]", err);
  process.exit(1);
});
