import fs from "node:fs";
import path from "node:path";
import { connectToMongoDB } from "../../src/lib/db/mongodb";
import { SCHEMA_MODELS } from "../../src/lib/db/schema-metadata";
import { getMongooseModel } from "../../src/models/registry";

const BACKUP_DIR = path.join(process.cwd(), "storage", "migration-backups");
const RECONCILIATION_FILE = path.join(
  BACKUP_DIR,
  "reference-reconciliation.json"
);

export async function reconcileMongoReferences() {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is required to reconcile references in MongoDB Atlas."
    );
  }
  if (!process.env.MONGODB_DB_NAME) {
    process.env.MONGODB_DB_NAME = "landspacefinder";
  }

  await connectToMongoDB();

  const idSets = new Map<string, Set<string>>();
  for (const meta of Object.values(SCHEMA_MODELS)) {
    const Model = getMongooseModel(meta.name);
    const docs = await Model.find({}, { id: 1, _id: 1 }).lean();
    idSets.set(
      meta.name,
      new Set(docs.map((d) => String(d.id ?? d._id)))
    );
  }

  const brokenReferences: Array<{
    sourceModel: string;
    sourceId: string;
    field: string;
    targetModel: string;
    targetId: string;
  }> = [];
  let checkedRelations = 0;

  for (const meta of Object.values(SCHEMA_MODELS)) {
    const owningRelations = Object.values(meta.fields).filter(
      (f) => f.isModelRelation && f.relationMeta?.side === "owning"
    );
    if (owningRelations.length === 0) continue;

    const Model = getMongooseModel(meta.name);
    const docs = await Model.find({}).lean();
    for (const doc of docs) {
      for (const rel of owningRelations) {
        const rm = rel.relationMeta!;
        const localKey = rm.localFields[0];
        if (!localKey) continue;
        const val = doc[localKey];
        if (val === null || val === undefined) continue;
        checkedRelations++;
        const targetSet = idSets.get(rm.targetModel);
        if (targetSet && !targetSet.has(String(val))) {
          brokenReferences.push({
            sourceModel: meta.name,
            sourceId: String(doc.id ?? doc._id),
            field: localKey,
            targetModel: rm.targetModel,
            targetId: String(val),
          });
        }
      }
    }
  }

  const report = {
    reconciledAt: new Date().toISOString(),
    checkedRelations,
    brokenReferenceCount: brokenReferences.length,
    brokenReferences,
  };

  fs.writeFileSync(RECONCILIATION_FILE, JSON.stringify(report, null, 2));
  console.log(
    `Reference reconciliation complete: ${checkedRelations} foreign references verified, ${brokenReferences.length} broken references.`
  );
  return report;
}

if (require.main === module) {
  reconcileMongoReferences()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Reconciliation failed:", err);
      process.exit(1);
    });
}
