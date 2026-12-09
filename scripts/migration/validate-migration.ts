import fs from "node:fs";
import path from "node:path";
import { connectToMongoDB } from "../../src/lib/db/mongodb";
import { SCHEMA_MODELS } from "../../src/lib/db/schema-metadata";
import { getMongooseModel } from "../../src/models/registry";

const BACKUP_DIR = path.join(process.cwd(), "storage", "migration-backups");
const BACKUP_FILE = path.join(BACKUP_DIR, "postgres-backup.json");
const VALIDATION_REPORT_FILE = path.join(BACKUP_DIR, "validation-report.json");

export async function validateMongoMigration() {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is required to validate records in MongoDB Atlas."
    );
  }
  if (!process.env.MONGODB_DB_NAME) {
    process.env.MONGODB_DB_NAME = "landspacefinder";
  }

  await connectToMongoDB();

  const backup = JSON.parse(fs.readFileSync(BACKUP_FILE, "utf8")) as {
    counts: Record<string, number>;
    tables: Record<string, Array<Record<string, unknown>>>;
  };

  const countComparisons: Array<{
    model: string;
    postgresCount: number;
    mongoCount: number;
    match: boolean;
  }> = [];

  let countMismatches = 0;
  let totalPostgres = 0;
  let totalMongo = 0;

  for (const meta of Object.values(SCHEMA_MODELS)) {
    const Model = getMongooseModel(meta.name);
    const pgCount = backup.counts[meta.name] ?? 0;
    const mongoCount = await Model.countDocuments({});
    const match = pgCount === mongoCount;
    if (!match) countMismatches++;
    totalPostgres += pgCount;
    totalMongo += mongoCount;
    countComparisons.push({
      model: meta.name,
      postgresCount: pgCount,
      mongoCount,
      match,
    });
  }

  // Deep field & relationship parity checks
  const PropertyModel = getMongooseModel("Property");
  const UserModel = getMongooseModel("User");
  const CmsPageModel = getMongooseModel("CmsPage");
  const EnquiryModel = getMongooseModel("Enquiry");
  const CmsAssetModel = getMongooseModel("CmsAsset");

  const pgProperties = backup.tables.Property ?? [];
  const mongoProperties = await PropertyModel.find({}).lean();
  const mongoPropById = new Map(mongoProperties.map((p) => [String(p.id), p]));

  let slugParityPass = true;
  let priceParityPass = true;
  let geoJsonCount = 0;

  for (const pgProp of pgProperties) {
    const mp = mongoPropById.get(String(pgProp.id));
    if (!mp || mp.slug !== pgProp.slug) {
      slugParityPass = false;
    }
    if (!mp || Number(mp.price) !== Number(pgProp.price)) {
      priceParityPass = false;
    }
    if (mp && mp.locationPoint) {
      geoJsonCount++;
    }
  }

  const superAdminUser = await UserModel.findOne({
    email: "admin@bhumisetu.in",
  }).lean();

  const report = {
    validatedAt: new Date().toISOString(),
    totalModelsChecked: Object.keys(SCHEMA_MODELS).length,
    totalPostgresRecords: totalPostgres,
    totalMongoDocuments: totalMongo,
    countMismatches,
    allCountsMatched: countMismatches === 0,
    slugParityPass,
    priceParityPass,
    propertiesWithGeoJsonPoints: geoJsonCount,
    superAdminPreserved: Boolean(
      superAdminUser &&
        Array.isArray(superAdminUser.roles) &&
        superAdminUser.roles.includes("SUPER_ADMIN")
    ),
    cmsPagesCount: await CmsPageModel.countDocuments({}),
    enquiriesCount: await EnquiryModel.countDocuments({}),
    mediaAssetsCount: await CmsAssetModel.countDocuments({}),
    nonEmptyComparisons: countComparisons.filter(
      (c) => c.postgresCount > 0 || c.mongoCount > 0
    ),
  };

  fs.writeFileSync(VALIDATION_REPORT_FILE, JSON.stringify(report, null, 2));
  console.log(
    `Migration validation complete: ${totalMongo}/${totalPostgres} documents matched (${countMismatches} mismatches).`
  );
  if (countMismatches > 0 || !slugParityPass || !priceParityPass) {
    throw new Error("Migration validation detected data parity mismatches!");
  }
  return report;
}

if (require.main === module) {
  validateMongoMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Validation failed:", err);
      process.exit(1);
    });
}
