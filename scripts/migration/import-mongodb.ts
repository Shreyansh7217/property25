import fs from "node:fs";
import path from "node:path";
import { connectToMongoDB } from "../../src/lib/db/mongodb";
import { SCHEMA_MODELS } from "../../src/lib/db/schema-metadata";
import { getMongooseModel } from "../../src/models/registry";
import { transformAllBackupData } from "./transform-data";

const BACKUP_DIR = path.join(process.cwd(), "storage", "migration-backups");
const TRANSFORMED_FILE = path.join(BACKUP_DIR, "mongodb-transformed.json");
const CHECKPOINT_FILE = path.join(BACKUP_DIR, "import-checkpoint.json");

const BATCH_SIZE = 250;

export async function importToMongoDB(options?: { dryRun?: boolean }) {
  const dryRun =
    options?.dryRun ?? process.argv.includes("--dry-run");

  if (!fs.existsSync(TRANSFORMED_FILE)) {
    transformAllBackupData();
  }

  const data = JSON.parse(fs.readFileSync(TRANSFORMED_FILE, "utf8")) as {
    collections: Record<string, Array<Record<string, unknown>>>;
  };

  if (!dryRun) {
    if (!process.env.MONGODB_URI) {
      throw new Error(
        "MONGODB_URI is required to import documents into MongoDB Atlas."
      );
    }
    if (!process.env.MONGODB_DB_NAME) {
      process.env.MONGODB_DB_NAME = "landspacefinder";
    }
    await connectToMongoDB();
  }

  const importedCounts: Record<string, number> = {};
  const failedRecords: Array<{
    model: string;
    id: string;
    error: string;
  }> = [];
  let totalImported = 0;

  for (const meta of Object.values(SCHEMA_MODELS)) {
    const docs = data.collections[meta.name] ?? [];
    const Model = getMongooseModel(meta.name);

    if (!dryRun) {
      try {
        await Model.syncIndexes();
      } catch {
        try {
          await Model.createIndexes();
        } catch {
          // Index sync best-effort during import
        }
      }
    }

    if (docs.length === 0) {
      importedCounts[meta.name] = 0;
      continue;
    }

    if (dryRun) {
      importedCounts[meta.name] = docs.length;
      totalImported += docs.length;
      console.log(
        `  [Dry-Run] ${meta.name.padEnd(34)} -> ${docs.length} documents validated`
      );
      continue;
    }

    let modelImported = 0;
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      const batch = docs.slice(i, i + BATCH_SIZE);
      try {
        const ops = batch.map((doc) => {
          const hydrated: Record<string, unknown> = { ...doc };
          for (const [k, field] of Object.entries(meta.fields)) {
            if (
              field.type === "DateTime" &&
              typeof hydrated[k] === "string"
            ) {
              hydrated[k] = new Date(hydrated[k] as string);
            }
          }
          return {
            replaceOne: {
              filter: { _id: String(doc._id) },
              replacement: hydrated as never,
              upsert: true,
            },
          };
        });
        await Model.bulkWrite(ops, { ordered: false });
        modelImported += batch.length;
      } catch (err) {
        for (const doc of batch) {
          failedRecords.push({
            model: meta.name,
            id: String(doc.id ?? doc._id),
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    importedCounts[meta.name] = modelImported;
    totalImported += modelImported;
    console.log(
      `  [Imported] ${meta.name.padEnd(34)} -> ${modelImported} documents`
    );
  }

  const checkpoint = {
    completedAt: new Date().toISOString(),
    dryRun,
    totalImported,
    failedCount: failedRecords.length,
    failedRecords,
    importedCounts,
  };

  fs.writeFileSync(CHECKPOINT_FILE, JSON.stringify(checkpoint, null, 2));
  console.log(
    `\nMongoDB ${dryRun ? "dry-run" : "import"} complete: ${totalImported} documents processed (${failedRecords.length} failed).`
  );
  return checkpoint;
}

if (require.main === module) {
  importToMongoDB()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Import failed:", err);
      process.exit(1);
    });
}
