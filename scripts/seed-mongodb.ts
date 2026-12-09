import { connectToMongoDB, getMongoDbName } from "../src/lib/db/mongodb";
import { importToMongoDB } from "./migration/import-mongodb";

async function seedMongoDatabase() {
  const dbName = getMongoDbName();
  const appEnv = (
    process.env.APP_ENV ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    process.env.NODE_ENV ||
    "development"
  )
    .trim()
    .toLowerCase();

  if (
    appEnv === "production" ||
    dbName === "bhumisetu_production" ||
    dbName === "landspacefinder_production"
  ) {
    throw new Error(
      `SECURITY BLOCK: Refusing to run demonstration seed against production database "${dbName}".`
    );
  }

  if (process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error(
      'Set ALLOW_DEV_SEED="true" explicitly to run the idempotent MongoDB seed.'
    );
  }

  await connectToMongoDB();
  console.log(`Seeding MongoDB database "${dbName}" idempotently...`);
  const result = await importToMongoDB({ dryRun: false });
  console.log(
    `MongoDB seed complete for "${dbName}": ${result.totalImported} documents upserted.`
  );
}

seedMongoDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("MongoDB seed failed:", err);
    process.exit(1);
  });
