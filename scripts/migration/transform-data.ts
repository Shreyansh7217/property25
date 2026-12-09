import fs from "node:fs";
import path from "node:path";
import { SCHEMA_MODELS, type ModelMeta } from "../../src/lib/db/schema-metadata";
import { buildGeoJsonPoint } from "../../src/models/registry";

const BACKUP_DIR = path.join(process.cwd(), "storage", "migration-backups");
const BACKUP_FILE = path.join(BACKUP_DIR, "postgres-backup.json");
const TRANSFORMED_FILE = path.join(BACKUP_DIR, "mongodb-transformed.json");

export function resolveDocumentPrimaryKey(
  meta: ModelMeta,
  rawRow: Record<string, unknown>
): string {
  if (rawRow.id !== undefined && rawRow.id !== null && String(rawRow.id) !== "") {
    return String(rawRow.id);
  }
  if (rawRow._id !== undefined && rawRow._id !== null && String(rawRow._id) !== "") {
    return String(rawRow._id);
  }
  // Check single @id field (e.g. AuthRateLimitBucket.key)
  const idField = Object.values(meta.fields).find((f) => f.isId);
  if (idField && rawRow[idField.name] !== undefined) {
    return String(rawRow[idField.name]);
  }
  // Check composite primary keys (e.g. MediaAssetTag [assetId, tagId], EditorialArticleTag [articleId, tagId])
  if (rawRow.assetId && rawRow.tagId) {
    return `${rawRow.assetId}:${rawRow.tagId}`;
  }
  if (rawRow.articleId && rawRow.tagId) {
    return `${rawRow.articleId}:${rawRow.tagId}`;
  }
  if (meta.uniques.length > 0) {
    return meta.uniques[0]!.map((col) => String(rawRow[col] ?? "")).join(":");
  }
  return Object.values(rawRow)
    .map((v) => String(v ?? ""))
    .join(":");
}

export function transformRowForMongo(
  meta: ModelMeta,
  rawRow: Record<string, unknown>
): Record<string, unknown> {
  const doc: Record<string, unknown> = {};
  const idVal = resolveDocumentPrimaryKey(meta, rawRow);
  doc._id = idVal;
  doc.id = idVal;

  for (const [key, field] of Object.entries(meta.fields)) {
    if (field.isModelRelation) continue;
    const rawVal = rawRow[key];
    if (rawVal === undefined) {
      if (field.isList) doc[key] = [];
      else if (field.isOptional) doc[key] = null;
      continue;
    }
    if (rawVal === null) {
      doc[key] = null;
      continue;
    }

    if (
      field.type === "Decimal" ||
      field.type === "Float" ||
      field.type === "Int"
    ) {
      if (field.isList && Array.isArray(rawVal)) {
        doc[key] = rawVal.map((v) => Number(v));
      } else {
        const num = Number(rawVal);
        doc[key] = Number.isFinite(num) ? num : rawVal;
      }
    } else if (field.type === "DateTime") {
      doc[key] =
        rawVal instanceof Date ? rawVal.toISOString() : String(rawVal);
    } else {
      doc[key] = rawVal;
    }
  }

  // Enrich GeoJSON locationPoint ([longitude, latitude]) where coordinates exist (Phase 10)
  if ("longitude" in doc && "latitude" in doc) {
    const geo = buildGeoJsonPoint(doc.longitude, doc.latitude);
    if (geo) {
      doc.locationPoint = geo;
    }
  }

  return doc;
}

export function transformAllBackupData() {
  if (!fs.existsSync(BACKUP_FILE)) {
    throw new Error(
      `Backup file not found at ${BACKUP_FILE}. Run export-postgres.ts first.`
    );
  }

  const backup = JSON.parse(fs.readFileSync(BACKUP_FILE, "utf8")) as {
    exportedAt: string;
    tables: Record<string, Array<Record<string, unknown>>>;
  };

  const transformedCollections: Record<string, Array<Record<string, unknown>>> =
    {};
  const counts: Record<string, number> = {};
  let totalDocuments = 0;

  for (const meta of Object.values(SCHEMA_MODELS)) {
    const rows = backup.tables[meta.name] ?? [];
    const docs = rows.map((row) => transformRowForMongo(meta, row));
    transformedCollections[meta.name] = docs;
    counts[meta.name] = docs.length;
    totalDocuments += docs.length;
  }

  const output = {
    transformedAt: new Date().toISOString(),
    sourceExportedAt: backup.exportedAt,
    totalModels: Object.keys(SCHEMA_MODELS).length,
    totalDocuments,
    counts,
    collections: transformedCollections,
  };

  fs.writeFileSync(TRANSFORMED_FILE, JSON.stringify(output, null, 2));
  console.log(
    `Transformed ${totalDocuments} PostgreSQL records into MongoDB documents (with GeoJSON Points) -> ${TRANSFORMED_FILE}`
  );
  return output;
}

if (require.main === module) {
  transformAllBackupData();
}
