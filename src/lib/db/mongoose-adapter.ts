import { AsyncLocalStorage } from "node:async_hooks";
import type { ClientSession } from "mongoose";
import { randomBytes } from "node:crypto";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  SCHEMA_MODELS,
  type FieldMeta,
  type ModelMeta,
} from "@/lib/db/schema-metadata";
import {
  Decimal,
  PrismaClientKnownRequestError,
  type LooseRecord,
} from "@/lib/db/types";
import { buildGeoJsonPoint, getMongooseModel } from "@/models/registry";

const COLLECTION_CACHE_TTL_MS = 2_500;
const REFERENCE_COLLECTION_CACHE_TTL_MS = 60_000;
/** An expired reference collection may still answer for this long while one reload runs behind it. */
const REFERENCE_STALE_LIMIT_MS = 5 * 60_000;
/** Above this many single lookups on one model in one query, loading the collection is cheaper. */
const MAX_POINT_READS_PER_QUERY = 8;
/** A lookup that returns more than this is no longer a small read. */
const MAX_POINT_READ_KEYS = 50;
/** The same limit for one read that serves every record of a list, such as the owners of all listings. */
const MAX_BATCH_READ_KEYS = 500;
// Permissions and verification must reflect cross-process approvals/revocations.
// Transaction-local snapshots remain cached within their MongoDB session.
const AUTHORIZATION_MODELS = new Set(["User","UserProfile","AuthenticationSession","RoleAssignment","BusinessVerification","Organization","OrganizationMembership"]);
const REFERENCE_MODELS = new Set([
  "Country",
  "State",
  "District",
  "City",
  "Locality",
  "SubLocality",
  "SearchRegion",
  "SearchRegionCity",
  "LocationAlias",
  "PropertyCategoryDefinition",
  "PropertyTypeDefinition",
  "PropertyFieldDefinition",
  "PropertyTypeFieldConfig",
  "PropertyCategoryFieldConfig",
  "ListingPurpose",
  "PropertyTypePurpose",
  "AmenityDefinition",
  "StampDutyRule",
]);

interface CollectionCacheState {
  loadedAt: number;
  docsById: Map<string, LooseRecord>;
  loadingPromise: Promise<Map<string, LooseRecord>> | null;
  /** Counts local writes, so a reload that overlapped one is not trusted as current. */
  writes: number;
}

interface QuerySnapshot {
  maps: Map<string, Promise<Map<string, LooseRecord>>>;
  /** Set for queries that return one record; see `readDocsByKey`. */
  singleRecord: boolean;
  pointReads: Map<string, number>;
  /** Related records already read for a whole list, by `Model.field`. */
  batches: Map<string, { keys: Set<string>; docs: Map<string, LooseRecord> }>;
}

const globalCollectionCaches = new Map<string, CollectionCacheState>();
const collectionCaches = globalCollectionCaches;
const mongoTransaction = new AsyncLocalStorage<{
  session: ClientSession;
  caches: Map<string, CollectionCacheState>;
  written: Set<string>;
}>();
const queryReadSnapshot = new AsyncLocalStorage<QuerySnapshot>();

function runWithQueryReadSnapshot<T>(work: () => Promise<T>, singleRecord = false): Promise<T> {
  if (queryReadSnapshot.getStore() || getMongoTransactionSession()) {
    return work();
  }
  return queryReadSnapshot.run({ maps: new Map(), singleRecord, pointReads: new Map(), batches: new Map() }, work);
}
export function getMongoTransactionSession() { return mongoTransaction.getStore()?.session; }
export async function withMongoTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (getMongoTransactionSession()) return work();
  const conn = await connectToMongoDB();
  const session = await conn.startSession();
  const written = new Set<string>();
  try {
    return await session.withTransaction(() => mongoTransaction.run({ session, caches: new Map(), written }, work));
  } finally {
    // Only what the transaction touched is out of date. Dropping everything made each recorded
    // property view cost the next visitor a reload of every city, type and listing.
    for (const modelName of written) collectionCaches.delete(modelName);
    await session.endSession();
  }
}
let autoIncrementCounter = 1000;

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex").slice(0, 12);
  return `cm${ts}${rand}`;
}

export function invalidateMongooseAdapterCache(modelName?: string): void {
  if (modelName) {
    collectionCaches.delete(modelName);
  } else {
    collectionCaches.clear();
  }
}

function resolveDocPrimaryKey(meta: ModelMeta, doc: LooseRecord): string {
  if (doc.id !== undefined && doc.id !== null && String(doc.id) !== "") {
    return String(doc.id);
  }
  if (doc._id !== undefined && doc._id !== null && String(doc._id) !== "") {
    return String(doc._id);
  }
  const idField = Object.values(meta.fields).find((f) => f.isId);
  if (idField && doc[idField.name] !== undefined && doc[idField.name] !== null) {
    return String(doc[idField.name]);
  }
  if (doc.assetId && doc.tagId) return `${doc.assetId}:${doc.tagId}`;
  if (doc.articleId && doc.tagId) return `${doc.articleId}:${doc.tagId}`;
  if (meta.uniques.length > 0) {
    return meta.uniques[0]!.map((col) => String(doc[col] ?? "")).join(":");
  }
  return generateCuid();
}

function hydrateDocument(meta: ModelMeta, raw: LooseRecord): LooseRecord {
  const doc: LooseRecord = { ...raw };
  const pk = resolveDocPrimaryKey(meta, doc);
  doc._id = pk;
  if ("id" in meta.fields && (doc.id === undefined || doc.id === null)) {
    doc.id = pk;
  }

  for (const [key, field] of Object.entries(meta.fields)) {
    if (field.isModelRelation) continue;
    const val = doc[key];
    if (val === undefined) {
      if (field.isList) doc[key] = [];
      else if (field.isOptional) doc[key] = null;
      continue;
    }
    if (val === null) continue;
    if (field.type === "DateTime") {
      doc[key] = val instanceof Date ? val : new Date(String(val));
    } else if (
      field.type === "Decimal" ||
      field.type === "Float" ||
      field.type === "Int"
    ) {
      if (val instanceof Decimal) {
        doc[key] = val.toNumber();
      } else if (typeof val === "string" && val.trim() !== "") {
        const n = Number(val);
        doc[key] = Number.isFinite(n) ? n : val;
      }
    }
  }

  if ("longitude" in doc && "latitude" in doc) {
    const geo = buildGeoJsonPoint(doc.longitude, doc.latitude);
    if (geo) doc.locationPoint = geo;
  }

  return doc;
}

function cloneDocForCaller(meta: ModelMeta, doc: LooseRecord): LooseRecord {
  const out: LooseRecord = {};
  for (const [k, v] of Object.entries(doc)) {
    if (k === "_id" && "id" in meta.fields) continue;
    if (v instanceof Date) {
      out[k] = new Date(v.getTime());
    } else if (Array.isArray(v)) {
      out[k] = [...v];
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function getModelDocsMap(
  meta: ModelMeta
): Promise<Map<string, LooseRecord>> {
  const snapshot = queryReadSnapshot.getStore()?.maps;
  if (snapshot) {
    const existing = snapshot.get(meta.name);
    if (existing) return existing;
  }

  const collectionCaches = mongoTransaction.getStore()?.caches ?? globalCollectionCaches;
  const now = Date.now();
  const isTestEnv = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
  const ttlMs = !getMongoTransactionSession() && AUTHORIZATION_MODELS.has(meta.name)
    ? 0
    : REFERENCE_MODELS.has(meta.name)
      ? REFERENCE_COLLECTION_CACHE_TTL_MS
      : COLLECTION_CACHE_TTL_MS;
  let state = collectionCaches.get(meta.name);
  const cacheHit =
    state &&
    (isTestEnv ? state.docsById.size > 0 : state.loadedAt > 0) &&
    now - state.loadedAt < ttlMs;
  if (cacheHit && state) {
    if (snapshot) snapshot.set(meta.name, Promise.resolve(state.docsById));
    return state.docsById;
  }
  // Reference data changes rarely. Once loaded, visitors get the copy in memory while a single
  // reload replaces it, instead of one visitor a minute waiting for every city to be read again.
  const canServeStale =
    !isTestEnv &&
    !getMongoTransactionSession() &&
    REFERENCE_MODELS.has(meta.name) &&
    state !== undefined &&
    state.loadedAt > 0 &&
    now - state.loadedAt < REFERENCE_STALE_LIMIT_MS;
  if (canServeStale && state) {
    if (!state.loadingPromise) {
      void startCollectionLoad(meta, state).catch(() => {
        // The next request retries; past the stale limit the error reaches the caller.
      });
    }
    if (snapshot) snapshot.set(meta.name, Promise.resolve(state.docsById));
    return state.docsById;
  }
  if (state?.loadingPromise) {
    if (snapshot) snapshot.set(meta.name, state.loadingPromise);
    return state.loadingPromise;
  }

  if (!state) {
    state = {
      loadedAt: 0,
      docsById: new Map(),
      loadingPromise: null,
      writes: 0,
    };
    collectionCaches.set(meta.name, state);
  }

  const loadPromise = startCollectionLoad(meta, state);
  if (snapshot) snapshot.set(meta.name, loadPromise);

  return loadPromise;
}

function startCollectionLoad(
  meta: ModelMeta,
  state: CollectionCacheState
): Promise<Map<string, LooseRecord>> {
  const writesAtStart = state.writes;
  const loadPromise = (async () => {
    await connectToMongoDB();
    const Model = getMongooseModel(meta.name);
    const rawDocs = await Model.find({}).session(getMongoTransactionSession() ?? null).lean();
    const map = new Map<string, LooseRecord>();
    for (const raw of rawDocs) {
      const hydrated = hydrateDocument(meta, raw as LooseRecord);
      map.set(String(hydrated._id), hydrated);
    }
    state.docsById = map;
    state.loadedAt = state.writes === writesAtStart ? Date.now() : 0;
    state.loadingPromise = null;
    return map;
  })().catch((err) => {
    state.loadingPromise = null;
    throw err;
  });

  state.loadingPromise = loadPromise;
  return loadPromise;
}

/**
 * Reads only the documents whose `field` holds one of `values`, for the account, session and
 * organisation models. Those are never cached between requests, so without this every signed-in
 * page view downloaded all users, sessions and roles to find one of each.
 *
 * Returns null when the whole collection should be used instead: another model, too many keys, a
 * transaction, or a copy that is already loaded for this query. `batch` marks a read made once on
 * behalf of a whole list, rather than once for each of its records.
 */
async function readDocsByKey(
  meta: ModelMeta,
  field: string,
  values: readonly unknown[],
  batch = false
): Promise<Map<string, LooseRecord> | null> {
  const query = queryReadSnapshot.getStore();
  if (!query || !(batch || query.singleRecord) || !AUTHORIZATION_MODELS.has(meta.name)) return null;
  if (getMongoTransactionSession() || query.maps.has(meta.name)) return null;
  if (process.env.NODE_ENV === "test" && (globalCollectionCaches.get(meta.name)?.docsById.size ?? 0) > 0) return null;
  // Only exact text keys: other stored types are normalised while loading, so a raw match could miss some.
  const type = meta.fields[field]?.type;
  if (type !== "String" || meta.fields[field]?.isList) return null;
  if (values.length > (batch ? MAX_BATCH_READ_KEYS : MAX_POINT_READ_KEYS) || !values.every((value) => typeof value === "string")) return null;
  if (!batch) {
    const reads = query.pointReads.get(meta.name) ?? 0;
    if (reads >= MAX_POINT_READS_PER_QUERY) return null;
    query.pointReads.set(meta.name, reads + 1);
  }

  const docs = new Map<string, LooseRecord>();
  if (values.length === 0) return docs;
  await connectToMongoDB();
  const match = { $in: [...values] };
  const lookup = getMongooseModel(meta.name).find(
    (field === "id" ? { $or: [{ _id: match }, { id: match }] } : { [field]: match }) as never
  );
  // Several records can share this key. An index would return them in its own order, while callers
  // such as the active-role fallback rely on the stored order that a full read gives.
  const identifiesOne = Boolean(meta.fields[field]?.isId || meta.fields[field]?.isUnique);
  const rows = await (identifiesOne ? lookup : lookup.sort({ $natural: 1 })).lean();
  for (const raw of rows) {
    const doc = hydrateDocument(meta, raw as LooseRecord);
    docs.set(String(doc._id), doc);
  }
  return docs;
}

/** Documents whose own top-level fields satisfy `where`. Relations and AND/OR/NOT are left for the full match. */
function matchOwnFields(
  meta: ModelMeta,
  docsMap: Map<string, LooseRecord>,
  where: LooseRecord | undefined
): LooseRecord[] {
  const docs = [...docsMap.values()];
  if (!where) return docs;
  const own = Object.entries(expandWhereUnique(meta, where)).filter(([key]) => {
    const field = meta.fields[key];
    return field && !field.isModelRelation;
  });
  if (own.length === 0) return docs;
  const ownWhere = Object.fromEntries(own);
  const noRelations = new Map<string, Map<string, LooseRecord>>();
  return docs.filter((doc) => matchesWhereSync(meta, doc, ownWhere, noRelations));
}

/** The exact text key a top-level `where` pins, such as `{ id: "…" }` or `{ tokenHash: "…" }`. */
function pinnedKey(meta: ModelMeta, where: LooseRecord | undefined): { field: string; value: string } | null {
  if (!where) return null;
  const entries = Object.entries(expandWhereUnique(meta, where)).flatMap(([field, cond]) => {
    const value =
      cond && typeof cond === "object" && !Array.isArray(cond) && Object.keys(cond).length === 1
        ? (cond as LooseRecord).equals
        : cond;
    const isText = meta.fields[field]?.type === "String" && !meta.fields[field]?.isList;
    return isText && typeof value === "string" ? [{ field, value }] : [];
  });
  return entries.find((entry) => meta.fields[entry.field]?.isId) ?? entries.find((entry) => meta.fields[entry.field]?.isUnique) ?? entries[0] ?? null;
}

function sanitizeForBson(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Decimal) return value.toNumber();
  if (value instanceof Date || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitizeForBson);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = sanitizeForBson(v);
    }
    return out;
  }
  return value;
}

function noteLocalWrite(meta: ModelMeta): void {
  mongoTransaction.getStore()?.written.add(meta.name);
  const state = globalCollectionCaches.get(meta.name);
  if (state) state.writes += 1;
}

async function persistDocToMongo(
  meta: ModelMeta,
  doc: LooseRecord
): Promise<void> {
  await connectToMongoDB();
  const Model = getMongooseModel(meta.name);
  const pk = resolveDocPrimaryKey(meta, doc);
  doc._id = pk;
  noteLocalWrite(meta);
  const payload = sanitizeForBson(doc) as LooseRecord;
  try {
    await Model.replaceOne({ _id: pk }, payload as never, { upsert: true, session: getMongoTransactionSession() });
    noteLocalWrite(meta);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("E11000")) {
      throw new PrismaClientKnownRequestError(
        `Unique constraint failed on the model ${meta.name}`,
        { code: "P2002", meta: { modelName: meta.name } }
      );
    }
    throw err;
  }
}

async function removeDocFromMongo(meta: ModelMeta, pk: string): Promise<void> {
  await connectToMongoDB();
  const Model = getMongooseModel(meta.name);
  noteLocalWrite(meta);
  await Model.deleteOne({ _id: pk }, { session: getMongoTransactionSession() });
}

function expandWhereUnique(meta: ModelMeta, where: LooseRecord): LooseRecord {
  if (!where || typeof where !== "object") return {};
  const expanded: LooseRecord = {};

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;
    if (
      key.includes("_") &&
      !(key in meta.fields) &&
      key !== "AND" &&
      key !== "OR" &&
      key !== "NOT" &&
      val &&
      typeof val === "object" &&
      !Array.isArray(val)
    ) {
      for (const [subKey, subVal] of Object.entries(val as LooseRecord)) {
        expanded[subKey] = subVal;
      }
    } else {
      expanded[key] = val;
    }
  }
  return expanded;
}

function normalizeComparable(val: unknown): unknown {
  if (val instanceof Date) return val.getTime();
  if (val instanceof Decimal) return val.toNumber();
  return val;
}

function matchesScalarCondition(
  docVal: unknown,
  cond: unknown,
  fieldMeta?: FieldMeta
): boolean {
  if (cond === undefined) return true;

  // Direct null comparison
  if (cond === null) {
    return docVal === null || docVal === undefined;
  }

  // Primitive or Date direct equality
  if (
    typeof cond !== "object" ||
    cond instanceof Date ||
    cond instanceof Decimal
  ) {
    if (docVal instanceof Date && typeof cond === "string") {
      return docVal.getTime() === new Date(cond).getTime();
    }
    if (typeof docVal === "string" && cond instanceof Date) {
      return new Date(docVal).getTime() === cond.getTime();
    }
    return normalizeComparable(docVal) === normalizeComparable(cond);
  }

  const c = cond as LooseRecord;

  // JSON path filter: `{ path: ["sharing_type"], equals: "DOUBLE" }` tests a value inside the
  // document. A stored list matches when any of its entries does.
  if (Array.isArray(c.path)) {
    const { path, ...inner } = c;
    const nested = (path as unknown[]).reduce<unknown>(
      (value, key) =>
        value !== null && typeof value === "object" ? (value as LooseRecord)[String(key)] : undefined,
      docVal
    );
    return Array.isArray(nested)
      ? nested.some((entry) => matchesScalarCondition(entry, inner))
      : matchesScalarCondition(nested, inner);
  }

  const insensitive = c.mode === "insensitive";

  const strMatch = (a: unknown, b: unknown, op: "eq" | "contains" | "startsWith" | "endsWith"): boolean => {
    if (typeof a !== "string" || typeof b !== "string") return false;
    const sa = insensitive ? a.toLowerCase() : a;
    const sb = insensitive ? b.toLowerCase() : b;
    if (op === "eq") return sa === sb;
    if (op === "contains") return sa.includes(sb);
    if (op === "startsWith") return sa.startsWith(sb);
    return sa.endsWith(sb);
  };

  if ("equals" in c && c.equals !== undefined) {
    if (c.equals === null) {
      if (docVal !== null && docVal !== undefined) return false;
    } else if (insensitive && typeof docVal === "string" && typeof c.equals === "string") {
      if (!strMatch(docVal, c.equals, "eq")) return false;
    } else if (Array.isArray(docVal) && Array.isArray(c.equals)) {
      if (JSON.stringify(docVal) !== JSON.stringify(c.equals)) return false;
    } else if (normalizeComparable(docVal) !== normalizeComparable(c.equals)) {
      return false;
    }
  }

  if ("not" in c && c.not !== undefined) {
    if (c.not === null) {
      if (docVal === null || docVal === undefined) return false;
    } else if (typeof c.not === "object" && !(c.not instanceof Date)) {
      if (matchesScalarCondition(docVal, c.not, fieldMeta)) return false;
    } else if (insensitive && typeof docVal === "string" && typeof c.not === "string") {
      if (strMatch(docVal, c.not, "eq")) return false;
    } else if (normalizeComparable(docVal) === normalizeComparable(c.not)) {
      return false;
    }
  }

  if ("in" in c && Array.isArray(c.in)) {
    const targetList = c.in;
    const matched = targetList.some((item) => {
      if (insensitive && typeof docVal === "string" && typeof item === "string") {
        return docVal.toLowerCase() === item.toLowerCase();
      }
      return normalizeComparable(docVal) === normalizeComparable(item);
    });
    if (!matched) return false;
  }

  if ("notIn" in c && Array.isArray(c.notIn)) {
    if (docVal === null || docVal === undefined) return false;
    const matched = c.notIn.some((item) => {
      if (insensitive && typeof docVal === "string" && typeof item === "string") {
        return docVal.toLowerCase() === item.toLowerCase();
      }
      return normalizeComparable(docVal) === normalizeComparable(item);
    });
    if (matched) return false;
  }

  const toNumOrTime = (v: unknown): number | string | null => {
    if (v === null || v === undefined) return null;
    if (v instanceof Date) return v.getTime();
    if (v instanceof Decimal) return v.toNumber();
    if (typeof v === "number") return v;
    if (typeof v === "string") {
      if (fieldMeta?.type === "DateTime" || docVal instanceof Date) {
        const t = new Date(v).getTime();
        if (Number.isFinite(t)) return t;
      }
      const n = Number(v);
      if (Number.isFinite(n) && v.trim() !== "") return n;
      return v;
    }
    return null;
  };

  if ("lt" in c && c.lt !== undefined) {
    const dv = toNumOrTime(docVal);
    const cv = toNumOrTime(c.lt);
    if (dv === null || cv === null || !(dv < cv)) return false;
  }
  if ("lte" in c && c.lte !== undefined) {
    const dv = toNumOrTime(docVal);
    const cv = toNumOrTime(c.lte);
    if (dv === null || cv === null || !(dv <= cv)) return false;
  }
  if ("gt" in c && c.gt !== undefined) {
    const dv = toNumOrTime(docVal);
    const cv = toNumOrTime(c.gt);
    if (dv === null || cv === null || !(dv > cv)) return false;
  }
  if ("gte" in c && c.gte !== undefined) {
    const dv = toNumOrTime(docVal);
    const cv = toNumOrTime(c.gte);
    if (dv === null || cv === null || !(dv >= cv)) return false;
  }

  if ("contains" in c && c.contains !== undefined) {
    if (!strMatch(docVal, c.contains, "contains")) return false;
  }
  if ("startsWith" in c && c.startsWith !== undefined) {
    if (!strMatch(docVal, c.startsWith, "startsWith")) return false;
  }
  if ("endsWith" in c && c.endsWith !== undefined) {
    if (!strMatch(docVal, c.endsWith, "endsWith")) return false;
  }

  // Array operators: has, hasSome, hasEvery, isEmpty
  if ("has" in c && c.has !== undefined) {
    if (!Array.isArray(docVal) || !docVal.includes(c.has)) return false;
  }
  if ("hasSome" in c && Array.isArray(c.hasSome)) {
    if (!Array.isArray(docVal) || !c.hasSome.some((x) => docVal.includes(x))) {
      return false;
    }
  }
  if ("hasEvery" in c && Array.isArray(c.hasEvery)) {
    if (!Array.isArray(docVal) || !c.hasEvery.every((x) => docVal.includes(x))) {
      return false;
    }
  }
  if ("isEmpty" in c && typeof c.isEmpty === "boolean") {
    const empty = !Array.isArray(docVal) || docVal.length === 0;
    if (empty !== c.isEmpty) return false;
  }

  return true;
}

function getRelatedDocsFromMap(
  doc: LooseRecord,
  relField: FieldMeta,
  targetMap: Map<string, LooseRecord>
): LooseRecord[] {
  const rm = relField.relationMeta;
  if (!rm) return [];
  const results: LooseRecord[] = [];

  if (rm.side === "owning") {
    // Fast path if targetField is "id"
    if (rm.localFields.length === 1 && rm.targetFields[0] === "id") {
      const fkVal = doc[rm.localFields[0]!];
      if (fkVal === null || fkVal === undefined) return [];
      const found = targetMap.get(String(fkVal));
      return found ? [found] : [];
    }
    for (const candidate of targetMap.values()) {
      const match = rm.localFields.every((lf, idx) => {
        const tf = rm.targetFields[idx]!;
        return doc[lf] !== null && doc[lf] !== undefined && doc[lf] === candidate[tf];
      });
      if (match) results.push(candidate);
    }
    return results;
  }

  // Inverse side
  for (const candidate of targetMap.values()) {
    const match = rm.localFields.every((lf, idx) => {
      const tf = rm.targetFields[idx]!;
      return doc[lf] !== null && doc[lf] !== undefined && doc[lf] === candidate[tf];
    });
    if (match) results.push(candidate);
  }
  return results;
}

async function getRelatedDocsForRecord(
  meta: ModelMeta,
  doc: LooseRecord,
  relField: FieldMeta
): Promise<LooseRecord[]> {
  const rm = relField.relationMeta;
  if (!rm) return [];
  const targetMeta = SCHEMA_MODELS[rm.targetModel];
  if (!targetMeta) return [];

  const targetMap = (await readRelatedDocs(targetMeta, relField, [doc])) ?? (await getModelDocsMap(targetMeta));
  return getRelatedDocsFromMap(doc, relField, targetMap);
}

/** The records `docs` point to through one relation, or null when the whole collection is needed. */
async function readRelatedDocs(
  targetMeta: ModelMeta,
  relField: FieldMeta,
  docs: readonly LooseRecord[],
  batch = false
): Promise<Map<string, LooseRecord> | null> {
  const relation = relField.relationMeta;
  if (!relation || relation.localFields.length !== 1) return null;
  const keys = docs.map((doc) => doc[relation.localFields[0]!]).filter((key) => key !== null && key !== undefined);
  const field = relation.targetFields[0]!;
  const batches = queryReadSnapshot.getStore()?.batches;
  const known = batches?.get(`${targetMeta.name}.${field}`);
  if (known && keys.every((key) => known.keys.has(String(key)))) return known.docs;
  const found = await readDocsByKey(targetMeta, field, [...new Set(keys)], batch);
  if (found && batch) {
    const earlier = batches?.get(`${targetMeta.name}.${field}`);
    batches?.set(`${targetMeta.name}.${field}`, {
      keys: new Set([...(earlier?.keys ?? []), ...keys.map(String)]),
      docs: new Map([...(earlier?.docs ?? []), ...found]),
    });
  }
  return found;
}

/**
 * Reads the accounts and organisations a list will show in one query for the whole list, so its
 * records do not each look them up and the full collections stay in the database.
 */
async function readListAccounts(
  meta: ModelMeta,
  docs: readonly LooseRecord[],
  args: { select?: LooseRecord; include?: LooseRecord } | undefined
): Promise<void> {
  if (docs.length === 0) return;
  await Promise.all(
    Object.entries(args?.select ?? args?.include ?? {}).map(async ([key, spec]) => {
      const field = meta.fields[key];
      const targetName = field?.relationMeta?.targetModel;
      const targetMeta = spec && field?.isModelRelation && targetName ? SCHEMA_MODELS[targetName] : undefined;
      if (!field || !targetMeta || !AUTHORIZATION_MODELS.has(targetMeta.name)) return;
      const related = await readRelatedDocs(targetMeta, field, docs, true);
      if (related && typeof spec === "object") {
        await readListAccounts(targetMeta, [...related.values()], spec as { select?: LooseRecord; include?: LooseRecord });
      }
    })
  );
}

/**
 * Preloads all model document maps referenced by nested relation filters in a `where` AST
 * so document-level matching runs 100% synchronously without creating thousands of sequential
 * `await` frames (which overflows React 19 dev-mode `visitAsyncNode` on 5,000+ row collections).
 */
async function preloadWhereRelationMaps(
  meta: ModelMeta,
  rawWhere: LooseRecord | undefined,
  loadedMaps: Map<string, Map<string, LooseRecord>>,
  /** The only documents that will be tested, when they are already known. */
  candidates?: readonly LooseRecord[]
): Promise<void> {
  if (!rawWhere || typeof rawWhere !== "object") return;
  const where = expandWhereUnique(meta, rawWhere);

  const tasks: Array<Promise<void>> = [];

  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined || cond === null) continue;

    if (key === "AND" || key === "OR" || key === "NOT") {
      const list = Array.isArray(cond) ? cond : [cond];
      for (const item of list) {
        tasks.push(preloadWhereRelationMaps(meta, item as LooseRecord, loadedMaps, candidates));
      }
      continue;
    }

    const fieldMeta = meta.fields[key];
    if (fieldMeta?.isModelRelation && fieldMeta.relationMeta) {
      const targetModelName = fieldMeta.relationMeta.targetModel;
      const targetMeta = SCHEMA_MODELS[targetModelName];
      if (!targetMeta) continue;
      tasks.push(
        (async () => {
          const related = candidates ? await readRelatedDocs(targetMeta, fieldMeta, candidates, true) : null;
          let next = related ? [...related.values()] : undefined;
          if (related) {
            // Two relations can lead to the same model, so keep what either of them needs.
            loadedMaps.set(targetModelName, new Map([...(loadedMaps.get(targetModelName) ?? []), ...related]));
          } else if (candidates || !loadedMaps.has(targetModelName)) {
            const all = await getModelDocsMap(targetMeta);
            loadedMaps.set(targetModelName, all);
            // Following a parent link is a direct lookup, so what lies beyond it stays narrow too.
            if (candidates && fieldMeta.relationMeta?.side === "owning") {
              next = [...new Set(candidates.flatMap((doc) => getRelatedDocsFromMap(doc, fieldMeta, all)))];
            }
          }
          if (typeof cond === "object") {
            const relCond = cond as LooseRecord;
            if (fieldMeta.isList) {
              const subTasks: Array<Promise<void>> = [];
              if (relCond.some) subTasks.push(preloadWhereRelationMaps(targetMeta, relCond.some as LooseRecord, loadedMaps, next));
              if (relCond.none) subTasks.push(preloadWhereRelationMaps(targetMeta, relCond.none as LooseRecord, loadedMaps, next));
              if (relCond.every) subTasks.push(preloadWhereRelationMaps(targetMeta, relCond.every as LooseRecord, loadedMaps, next));
              if (subTasks.length > 0) await Promise.all(subTasks);
            } else {
              if (relCond.is && typeof relCond.is === "object") {
                await preloadWhereRelationMaps(targetMeta, relCond.is as LooseRecord, loadedMaps, next);
              } else if (relCond.isNot && typeof relCond.isNot === "object") {
                await preloadWhereRelationMaps(targetMeta, relCond.isNot as LooseRecord, loadedMaps, next);
              } else if (!("is" in relCond) && !("isNot" in relCond)) {
                await preloadWhereRelationMaps(targetMeta, relCond, loadedMaps, next);
              }
            }
          }
        })()
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

function matchesWhereSync(
  meta: ModelMeta,
  doc: LooseRecord,
  rawWhere: LooseRecord | undefined,
  loadedMaps: Map<string, Map<string, LooseRecord>>
): boolean {
  if (!rawWhere || typeof rawWhere !== "object") return true;
  const where = expandWhereUnique(meta, rawWhere);

  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;

    if (key === "AND") {
      const list = Array.isArray(cond) ? cond : [cond];
      for (const item of list) {
        if (!matchesWhereSync(meta, doc, item as LooseRecord, loadedMaps)) return false;
      }
      continue;
    }

    if (key === "OR") {
      const list = Array.isArray(cond) ? cond : [cond];
      if (list.length === 0) continue;
      let anyMatch = false;
      for (const item of list) {
        if (matchesWhereSync(meta, doc, item as LooseRecord, loadedMaps)) {
          anyMatch = true;
          break;
        }
      }
      if (!anyMatch) return false;
      continue;
    }

    if (key === "NOT") {
      const list = Array.isArray(cond) ? cond : [cond];
      for (const item of list) {
        if (matchesWhereSync(meta, doc, item as LooseRecord, loadedMaps)) return false;
      }
      continue;
    }

    const fieldMeta = meta.fields[key];
    if (fieldMeta?.isModelRelation && fieldMeta.relationMeta) {
      const targetModelName = fieldMeta.relationMeta.targetModel;
      const targetMeta = SCHEMA_MODELS[targetModelName]!;
      const targetMap = loadedMaps.get(targetModelName) ?? new Map<string, LooseRecord>();
      const relatedDocs = getRelatedDocsFromMap(doc, fieldMeta, targetMap);

      if (fieldMeta.isList) {
        const relCond = (cond ?? {}) as LooseRecord;
        if ("some" in relCond && relCond.some !== undefined) {
          let someMatch = false;
          for (const rdoc of relatedDocs) {
            if (matchesWhereSync(targetMeta, rdoc, relCond.some as LooseRecord, loadedMaps)) {
              someMatch = true;
              break;
            }
          }
          if (!someMatch) return false;
        }
        if ("none" in relCond && relCond.none !== undefined) {
          for (const rdoc of relatedDocs) {
            if (matchesWhereSync(targetMeta, rdoc, relCond.none as LooseRecord, loadedMaps)) {
              return false;
            }
          }
        }
        if ("every" in relCond && relCond.every !== undefined) {
          for (const rdoc of relatedDocs) {
            if (!matchesWhereSync(targetMeta, rdoc, relCond.every as LooseRecord, loadedMaps)) {
              return false;
            }
          }
        }
      } else {
        const related = relatedDocs[0] ?? null;
        if (cond === null) {
          if (related !== null) return false;
        } else if (typeof cond === "object") {
          const relCond = cond as LooseRecord;
          if ("is" in relCond && relCond.is !== undefined) {
            if (relCond.is === null) {
              if (related !== null) return false;
            } else if (
              !related ||
              !matchesWhereSync(targetMeta, related, relCond.is as LooseRecord, loadedMaps)
            ) {
              return false;
            }
          } else if ("isNot" in relCond && relCond.isNot !== undefined) {
            if (relCond.isNot === null) {
              if (related === null) return false;
            } else if (
              related &&
              matchesWhereSync(targetMeta, related, relCond.isNot as LooseRecord, loadedMaps)
            ) {
              return false;
            }
          } else {
            if (
              !related ||
              !matchesWhereSync(targetMeta, related, relCond, loadedMaps)
            ) {
              return false;
            }
          }
        }
      }
      continue;
    }

    if (!matchesScalarCondition(doc[key], cond, fieldMeta)) {
      return false;
    }
  }

  return true;
}

async function matchesWhere(
  meta: ModelMeta,
  doc: LooseRecord,
  rawWhere?: LooseRecord
): Promise<boolean> {
  if (!rawWhere || typeof rawWhere !== "object") return true;
  const loadedMaps = new Map<string, Map<string, LooseRecord>>();
  await preloadWhereRelationMaps(meta, rawWhere, loadedMaps, [doc]);
  return matchesWhereSync(meta, doc, rawWhere, loadedMaps);
}

function compareValues(a: unknown, b: unknown, dir: "asc" | "desc"): number {
  const sign = dir === "desc" ? -1 : 1;
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  const na = normalizeComparable(a);
  const nb = normalizeComparable(b);
  if (typeof na === "number" && typeof nb === "number") {
    return (na - nb) * sign;
  }
  return String(na).localeCompare(String(nb)) * sign;
}

async function sortDocs(
  meta: ModelMeta,
  docs: LooseRecord[],
  orderBy?: LooseRecord | LooseRecord[]
): Promise<LooseRecord[]> {
  if (!orderBy) return docs;
  const rules = Array.isArray(orderBy) ? orderBy : [orderBy];
  if (rules.length === 0) return docs;

  // Pre-resolve relation sort keys if any rule sorts by a relation field or _count
  const relationSortValues = new Map<string, Map<number, unknown>>();

  for (let rIdx = 0; rIdx < rules.length; rIdx++) {
    const rule = rules[rIdx]!;
    const [key, val] = Object.entries(rule)[0] ?? [];
    if (!key || !val) continue;
    const fieldMeta = meta.fields[key];
    if (fieldMeta?.isModelRelation && fieldMeta.relationMeta && typeof val === "object") {
      const [subKey] = Object.entries(val as LooseRecord)[0] ?? [];
      const targetMeta = SCHEMA_MODELS[fieldMeta.relationMeta.targetModel];
      if (subKey && targetMeta) {
        const targetMap = await getModelDocsMap(targetMeta);
        for (const doc of docs) {
          const relDocs = getRelatedDocsFromMap(doc, fieldMeta, targetMap);
          const relVal =
            subKey === "_count" ? relDocs.length : relDocs[0]?.[subKey] ?? null;
          let m = relationSortValues.get(String(doc._id));
          if (!m) {
            m = new Map();
            relationSortValues.set(String(doc._id), m);
          }
          m.set(rIdx, relVal);
        }
      }
    }
  }

  return [...docs].sort((a, b) => {
    for (let rIdx = 0; rIdx < rules.length; rIdx++) {
      const rule = rules[rIdx]!;
      for (const [key, val] of Object.entries(rule)) {
        if (typeof val === "string") {
          const dir = val.toLowerCase() === "desc" ? "desc" : "asc";
          const cmp = compareValues(a[key], b[key], dir);
          if (cmp !== 0) return cmp;
        } else if (val && typeof val === "object") {
          const vObj = val as LooseRecord;
          if ("sort" in vObj && typeof vObj.sort === "string") {
            const dir = vObj.sort.toLowerCase() === "desc" ? "desc" : "asc";
            const cmp = compareValues(a[key], b[key], dir);
            if (cmp !== 0) return cmp;
          } else {
            const [, subDirRaw] = Object.entries(vObj)[0] ?? [];
            const dir =
              String(subDirRaw ?? "asc").toLowerCase() === "desc"
                ? "desc"
                : "asc";
            const va = relationSortValues.get(String(a._id))?.get(rIdx);
            const vb = relationSortValues.get(String(b._id))?.get(rIdx);
            const cmp = compareValues(va, vb, dir);
            if (cmp !== 0) return cmp;
          }
        }
      }
    }
    return 0;
  });
}

async function projectDoc(
  meta: ModelMeta,
  doc: LooseRecord,
  options?: { select?: LooseRecord; include?: LooseRecord }
): Promise<LooseRecord> {
  const base = cloneDocForCaller(meta, doc);
  const select = options?.select;
  const include = options?.include;

  if (!select && !include) {
    return base;
  }

  if (select) {
    const selectedOut: LooseRecord = {};
    const relationEntries: Array<[string, Promise<unknown>]> = [];
    for (const [key, spec] of Object.entries(select)) {
      if (!spec) continue;
      if (key === "_count") {
        relationEntries.push([key, computeRelationCounts(meta, doc, spec)]);
        continue;
      }
      const fieldMeta = meta.fields[key];
      if (fieldMeta?.isModelRelation) {
        relationEntries.push([
          key,
          resolveRelationProjection(meta, doc, fieldMeta, spec),
        ]);
      } else {
        selectedOut[key] = base[key];
      }
    }
    if (relationEntries.length > 0) {
      const resolved = await Promise.all(relationEntries.map(([, p]) => p));
      relationEntries.forEach(([key], idx) => {
        selectedOut[key] = resolved[idx];
      });
    }
    return selectedOut;
  }

  // include mode: keep all base scalar fields + add included relations concurrently
  const includedOut: LooseRecord = { ...base };
  const includeEntries: Array<[string, Promise<unknown>]> = [];
  for (const [key, spec] of Object.entries(include ?? {})) {
    if (!spec) continue;
    if (key === "_count") {
      includeEntries.push([key, computeRelationCounts(meta, doc, spec)]);
      continue;
    }
    const fieldMeta = meta.fields[key];
    if (fieldMeta?.isModelRelation) {
      includeEntries.push([
        key,
        resolveRelationProjection(meta, doc, fieldMeta, spec),
      ]);
    }
  }
  if (includeEntries.length > 0) {
    const resolved = await Promise.all(includeEntries.map(([, p]) => p));
    includeEntries.forEach(([key], idx) => {
      includedOut[key] = resolved[idx];
    });
  }
  return includedOut;
}

async function computeRelationCounts(
  meta: ModelMeta,
  doc: LooseRecord,
  countSpec: unknown
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  const selectObj =
    typeof countSpec === "object" &&
    countSpec !== null &&
    "select" in (countSpec as LooseRecord)
      ? ((countSpec as LooseRecord).select as LooseRecord)
      : {};

  for (const [relKey, relSpec] of Object.entries(selectObj)) {
    if (!relSpec) continue;
    const fieldMeta = meta.fields[relKey];
    if (!fieldMeta?.isModelRelation || !fieldMeta.relationMeta) {
      counts[relKey] = 0;
      continue;
    }
    const targetMeta = SCHEMA_MODELS[fieldMeta.relationMeta.targetModel]!;
    let relDocs = await getRelatedDocsForRecord(meta, doc, fieldMeta);
    if (typeof relSpec === "object" && relSpec !== null && "where" in (relSpec as LooseRecord)) {
      const filtered: LooseRecord[] = [];
      for (const rd of relDocs) {
        if (await matchesWhere(targetMeta, rd, (relSpec as LooseRecord).where as LooseRecord)) {
          filtered.push(rd);
        }
      }
      relDocs = filtered;
    }
    counts[relKey] = relDocs.length;
  }
  return counts;
}

async function resolveRelationProjection(
  meta: ModelMeta,
  doc: LooseRecord,
  fieldMeta: FieldMeta,
  spec: unknown
): Promise<unknown> {
  if (!fieldMeta.relationMeta) return fieldMeta.isList ? [] : null;
  const targetMeta = SCHEMA_MODELS[fieldMeta.relationMeta.targetModel]!;
  let relDocs = await getRelatedDocsForRecord(meta, doc, fieldMeta);

  const subOpts =
    typeof spec === "object" && spec !== null ? (spec as LooseRecord) : {};

  if (subOpts.where) {
    const filtered: LooseRecord[] = [];
    for (const rd of relDocs) {
      if (await matchesWhere(targetMeta, rd, subOpts.where as LooseRecord)) {
        filtered.push(rd);
      }
    }
    relDocs = filtered;
  }

  if (subOpts.orderBy) {
    relDocs = await sortDocs(targetMeta, relDocs, subOpts.orderBy);
  }

  if (typeof subOpts.skip === "number" && subOpts.skip > 0) {
    relDocs = relDocs.slice(subOpts.skip);
  }
  if (typeof subOpts.take === "number") {
    relDocs =
      subOpts.take >= 0
        ? relDocs.slice(0, subOpts.take)
        : relDocs.slice(subOpts.take);
  }

  const projectOpts =
    subOpts.select || subOpts.include
      ? { select: subOpts.select, include: subOpts.include }
      : undefined;

  if (fieldMeta.isList) {
    return Promise.all(relDocs.map((rd) => projectDoc(targetMeta, rd, projectOpts)));
  } else {
    const first = relDocs[0];
    if (!first) return null;
    return projectDoc(targetMeta, first, projectOpts);
  }
}

function assertUniqueConstraints(
  meta: ModelMeta,
  docsMap: Map<string, LooseRecord>,
  candidate: LooseRecord,
  excludePk?: string
): void {
  for (const uniqueCols of meta.uniques) {
    // Skip checking if any column in the unique constraint is null/undefined
    const hasNull = uniqueCols.some(
      (col) => candidate[col] === null || candidate[col] === undefined
    );
    if (hasNull) continue;

    for (const [pk, existing] of docsMap.entries()) {
      if (excludePk && pk === excludePk) continue;
      const allEqual = uniqueCols.every(
        (col) =>
          normalizeComparable(existing[col]) ===
          normalizeComparable(candidate[col])
      );
      if (allEqual) {
        throw new PrismaClientKnownRequestError(
          `Unique constraint failed on the fields: (${uniqueCols.join(", ")})`,
          {
            code: "P2002",
            meta: { modelName: meta.name, target: uniqueCols },
          }
        );
      }
    }
  }
}

function buildNewDocumentFromInput(
  meta: ModelMeta,
  rawData: LooseRecord
): {
  doc: LooseRecord;
  pendingInverseCreates: Array<{
    fieldMeta: FieldMeta;
    operation: LooseRecord;
  }>;
} {
  const now = new Date();
  const doc: LooseRecord = {};
  const pendingInverseCreates: Array<{
    fieldMeta: FieldMeta;
    operation: LooseRecord;
  }> = [];

  // Initialize defaults from schema metadata
  for (const [key, field] of Object.entries(meta.fields)) {
    if (field.isModelRelation) continue;
    if (field.defaultKind === "cuid") {
      doc[key] = generateCuid();
    } else if (field.defaultKind === "now" || field.isUpdatedAt) {
      doc[key] = now;
    } else if (field.defaultKind === "autoincrement") {
      doc[key] = ++autoIncrementCounter;
    } else if (field.defaultKind === "literal" && field.defaultVal !== undefined) {
      doc[key] = Array.isArray(field.defaultVal)
        ? [...field.defaultVal]
        : field.defaultVal;
    } else if (field.isList) {
      doc[key] = [];
    } else if (field.isOptional) {
      doc[key] = null;
    }
  }

  for (const [key, val] of Object.entries(rawData)) {
    if (val === undefined) continue;
    const fieldMeta = meta.fields[key];

    if (fieldMeta?.isModelRelation && fieldMeta.relationMeta) {
      const rm = fieldMeta.relationMeta;
      if (rm.side === "owning" && val && typeof val === "object") {
        const vObj = val as LooseRecord;
        if (vObj.connect && typeof vObj.connect === "object") {
          const targetField = rm.targetFields[0] ?? "id";
          const localField = rm.localFields[0];
          if (localField && targetField in vObj.connect) {
            doc[localField] = vObj.connect[targetField];
          }
        } else if (vObj.disconnect) {
          const localField = rm.localFields[0];
          if (localField) doc[localField] = null;
        }
      } else if (rm.side === "inverse" && val && typeof val === "object") {
        pendingInverseCreates.push({
          fieldMeta,
          operation: val as LooseRecord,
        });
      }
      continue;
    }

    doc[key] = val;
  }

  const hydrated = hydrateDocument(meta, doc);
  return { doc: hydrated, pendingInverseCreates };
}

async function applyInverseNestedOperations(
  parentMeta: ModelMeta,
  parentDoc: LooseRecord,
  fieldMeta: FieldMeta,
  op: LooseRecord,
  getDelegate: (modelName: string) => ModelDelegate
): Promise<void> {
  const rm = fieldMeta.relationMeta;
  if (!rm) return;
  const targetDelegate = getDelegate(rm.targetModel);
  const fkObject: LooseRecord = {};
  rm.localFields.forEach((lf, idx) => {
    const tf = rm.targetFields[idx]!;
    fkObject[tf] = parentDoc[lf];
  });

  if (op.deleteMany !== undefined) {
    const extraWhere =
      typeof op.deleteMany === "object" && op.deleteMany !== null
        ? (op.deleteMany as LooseRecord)
        : {};
    await targetDelegate.deleteMany({
      where: { ...extraWhere, ...fkObject },
    });
  }

  if (op.create !== undefined) {
    const items = Array.isArray(op.create) ? op.create : [op.create];
    for (const item of items) {
      if (item && typeof item === "object") {
        await targetDelegate.create({
          data: { ...(item as LooseRecord), ...fkObject },
        });
      }
    }
  }

  if (op.createMany && typeof op.createMany === "object") {
    const cm = op.createMany as LooseRecord;
    const items = Array.isArray(cm.data) ? cm.data : [cm.data];
    for (const item of items) {
      if (item && typeof item === "object") {
        await targetDelegate.create({
          data: { ...(item as LooseRecord), ...fkObject },
        });
      }
    }
  }

  if (op.update !== undefined) {
    const u = op.update as LooseRecord;
    if ("where" in u && "data" in u) {
      await targetDelegate.update({
        where: u.where,
        data: u.data,
      });
    } else {
      await targetDelegate.updateMany({
        where: fkObject,
        data: u,
      });
    }
  }

  if (op.upsert && typeof op.upsert === "object") {
    const up = op.upsert as LooseRecord;
    await targetDelegate.upsert({
      where: up.where ?? fkObject,
      create: { ...(up.create ?? {}), ...fkObject },
      update: up.update ?? {},
    });
  }
}

function applyFieldUpdatesToDoc(
  meta: ModelMeta,
  existing: LooseRecord,
  updateData: LooseRecord
): {
  nextDoc: LooseRecord;
  pendingInverseOps: Array<{ fieldMeta: FieldMeta; operation: LooseRecord }>;
} {
  const nextDoc: LooseRecord = { ...existing };
  const pendingInverseOps: Array<{
    fieldMeta: FieldMeta;
    operation: LooseRecord;
  }> = [];

  for (const [key, field] of Object.entries(meta.fields)) {
    if (field.isUpdatedAt) {
      nextDoc[key] = new Date();
    }
  }

  for (const [key, val] of Object.entries(updateData)) {
    if (val === undefined) continue;
    const fieldMeta = meta.fields[key];

    if (fieldMeta?.isModelRelation && fieldMeta.relationMeta) {
      const rm = fieldMeta.relationMeta;
      if (rm.side === "owning" && val && typeof val === "object") {
        const vObj = val as LooseRecord;
        if (vObj.connect && typeof vObj.connect === "object") {
          const targetField = rm.targetFields[0] ?? "id";
          const localField = rm.localFields[0];
          if (localField && targetField in vObj.connect) {
            nextDoc[localField] = vObj.connect[targetField];
          }
        } else if (vObj.disconnect) {
          const localField = rm.localFields[0];
          if (localField) nextDoc[localField] = null;
        }
      } else if (rm.side === "inverse" && val && typeof val === "object") {
        pendingInverseOps.push({
          fieldMeta,
          operation: val as LooseRecord,
        });
      }
      continue;
    }

    if (
      val &&
      typeof val === "object" &&
      !(val instanceof Date) &&
      !(val instanceof Decimal) &&
      !Array.isArray(val) &&
      fieldMeta?.type !== "Json"
    ) {
      const vObj = val as LooseRecord;
      if ("increment" in vObj && typeof vObj.increment === "number") {
        nextDoc[key] = Number(nextDoc[key] ?? 0) + vObj.increment;
        continue;
      }
      if ("decrement" in vObj && typeof vObj.decrement === "number") {
        nextDoc[key] = Number(nextDoc[key] ?? 0) - vObj.decrement;
        continue;
      }
      if ("set" in vObj) {
        nextDoc[key] = vObj.set;
        continue;
      }
      if ("push" in vObj) {
        const cur = Array.isArray(nextDoc[key]) ? [...nextDoc[key]] : [];
        if (Array.isArray(vObj.push)) cur.push(...vObj.push);
        else cur.push(vObj.push);
        nextDoc[key] = cur;
        continue;
      }
    }

    nextDoc[key] = val;
  }

  return {
    nextDoc: hydrateDocument(meta, nextDoc),
    pendingInverseOps,
  };
}

export interface ModelDelegate {
  findUnique(args?: LooseRecord): Promise<LooseRecord | null>;
  findUniqueOrThrow(args?: LooseRecord): Promise<LooseRecord>;
  findFirst(args?: LooseRecord): Promise<LooseRecord | null>;
  findFirstOrThrow(args?: LooseRecord): Promise<LooseRecord>;
  findMany(args?: LooseRecord): Promise<LooseRecord[]>;
  count(args?: LooseRecord): Promise<number>;
  create(args: LooseRecord): Promise<LooseRecord>;
  createMany(args: LooseRecord): Promise<{ count: number }>;
  update(args: LooseRecord): Promise<LooseRecord>;
  updateMany(args: LooseRecord): Promise<{ count: number }>;
  upsert(args: LooseRecord): Promise<LooseRecord>;
  delete(args: LooseRecord): Promise<LooseRecord>;
  deleteMany(args?: LooseRecord): Promise<{ count: number }>;
  aggregate(args?: LooseRecord): Promise<LooseRecord>;
  groupBy(args: LooseRecord): Promise<LooseRecord[]>;
}

function createModelDelegate(
  meta: ModelMeta,
  getDelegate: (modelName: string) => ModelDelegate
): ModelDelegate {
  async function findMatchingRawDocs(args?: LooseRecord): Promise<LooseRecord[]> {
    const where = args?.where as LooseRecord | undefined;
    const pin = pinnedKey(meta, where);
    const pinnedDocs = pin ? await readDocsByKey(meta, pin.field, [pin.value]) : null;
    const docsMap = pinnedDocs ?? (await getModelDocsMap(meta));

    // Fast path for direct primary-key lookup
    if (
      where &&
      Object.keys(where).length === 1 &&
      typeof where.id === "string"
    ) {
      const hit = docsMap.get(where.id);
      return hit ? [hit] : [];
    }

    const loadedMaps = new Map<string, Map<string, LooseRecord>>();
    // Testing the record's own fields first leaves fewer related accounts to look up.
    const candidates = matchOwnFields(meta, docsMap, where);
    await preloadWhereRelationMaps(meta, where, loadedMaps, candidates);

    const matched: LooseRecord[] = [];
    for (const doc of candidates) {
      if (matchesWhereSync(meta, doc, where, loadedMaps)) {
        matched.push(doc);
      }
    }

    let ordered = await sortDocs(meta, matched, args?.orderBy);

    if (args?.distinct) {
      const distinctCols = Array.isArray(args.distinct)
        ? args.distinct
        : [args.distinct];
      const seen = new Set<string>();
      ordered = ordered.filter((d) => {
        const sig = distinctCols.map((c: string) => String(d[c] ?? "")).join("|");
        if (seen.has(sig)) return false;
        seen.add(sig);
        return true;
      });
    }

    if (typeof args?.skip === "number" && args.skip > 0) {
      ordered = ordered.slice(args.skip);
    }
    if (typeof args?.take === "number") {
      ordered =
        args.take >= 0
          ? ordered.slice(0, args.take)
          : ordered.slice(args.take);
    }

    return ordered;
  }

  return {
    async findUnique(args?: LooseRecord) {
      if (!args?.where) return null;
      return runWithQueryReadSnapshot(async () => {
        const matches = await findMatchingRawDocs({ where: args.where, take: 1 });
        const first = matches[0];
        if (!first) return null;
        return projectDoc(meta, first, {
          select: args.select,
          include: args.include,
        });
      }, true);
    },

    async findUniqueOrThrow(args?: LooseRecord) {
      const found = await this.findUnique(args);
      if (!found) {
        throw new PrismaClientKnownRequestError(
          `No ${meta.name} found`,
          { code: "P2025", meta: { modelName: meta.name } }
        );
      }
      return found;
    },

    async findFirst(args?: LooseRecord) {
      return runWithQueryReadSnapshot(async () => {
        const matches = await findMatchingRawDocs({
          ...args,
          take: 1,
        });
        const first = matches[0];
        if (!first) return null;
        return projectDoc(meta, first, {
          select: args?.select,
          include: args?.include,
        });
      }, true);
    },

    async findFirstOrThrow(args?: LooseRecord) {
      const found = await this.findFirst(args);
      if (!found) {
        throw new PrismaClientKnownRequestError(
          `No ${meta.name} found`,
          { code: "P2025", meta: { modelName: meta.name } }
        );
      }
      return found;
    },

    async findMany(args?: LooseRecord) {
      return runWithQueryReadSnapshot(async () => {
        const matches = await findMatchingRawDocs(args);
        await readListAccounts(meta, matches, args);
        return Promise.all(
          matches.map((doc) =>
            projectDoc(meta, doc, {
              select: args?.select,
              include: args?.include,
            })
          )
        );
      });
    },

    async count(args?: LooseRecord) {
      return runWithQueryReadSnapshot(async () => {
        const matches = await findMatchingRawDocs(args);
        return matches.length;
      });
    },

    async create(args: LooseRecord) {
      const docsMap = await getModelDocsMap(meta);
      const { doc, pendingInverseCreates } = buildNewDocumentFromInput(
        meta,
        (args.data ?? {}) as LooseRecord
      );

      assertUniqueConstraints(meta, docsMap, doc);
      const pk = String(doc._id);
      await persistDocToMongo(meta, doc);
      docsMap.set(pk, doc);

      for (const pending of pendingInverseCreates) {
        await applyInverseNestedOperations(
          meta,
          doc,
          pending.fieldMeta,
          pending.operation,
          getDelegate
        );
      }

      return projectDoc(meta, doc, {
        select: args.select,
        include: args.include,
      });
    },

    async createMany(args: LooseRecord) {
      const items = Array.isArray(args.data) ? args.data : [args.data];
      let count = 0;
      for (const item of items) {
        try {
          await this.create({ data: item });
          count++;
        } catch (err) {
          if (
            args.skipDuplicates &&
            err instanceof PrismaClientKnownRequestError &&
            err.code === "P2002"
          ) {
            continue;
          }
          throw err;
        }
      }
      return { count };
    },

    async update(args: LooseRecord) {
      const docsMap = await getModelDocsMap(meta);
      const matches = await findMatchingRawDocs({
        where: args.where,
        take: 1,
      });
      const existing = matches[0];
      if (!existing) {
        throw new PrismaClientKnownRequestError(
          `Record to update not found on ${meta.name}`,
          { code: "P2025", meta: { modelName: meta.name } }
        );
      }

      const oldPk = String(existing._id);
      const { nextDoc, pendingInverseOps } = applyFieldUpdatesToDoc(
        meta,
        existing,
        (args.data ?? {}) as LooseRecord
      );

      assertUniqueConstraints(meta, docsMap, nextDoc, oldPk);
      const newPk = String(nextDoc._id);
      await persistDocToMongo(meta, nextDoc);
      if (newPk !== oldPk) {
        await removeDocFromMongo(meta, oldPk);
        docsMap.delete(oldPk);
      }
      docsMap.set(newPk, nextDoc);

      for (const pending of pendingInverseOps) {
        await applyInverseNestedOperations(
          meta,
          nextDoc,
          pending.fieldMeta,
          pending.operation,
          getDelegate
        );
      }

      return projectDoc(meta, nextDoc, {
        select: args.select,
        include: args.include,
      });
    },

    async updateMany(args: LooseRecord) {
      const docsMap = await getModelDocsMap(meta);
      const matches = await findMatchingRawDocs({ where: args?.where });
      let count = 0;
      for (const existing of matches) {
        const oldPk = String(existing._id);
        const { nextDoc } = applyFieldUpdatesToDoc(
          meta,
          existing,
          (args.data ?? {}) as LooseRecord
        );
        docsMap.set(oldPk, nextDoc);
        await persistDocToMongo(meta, nextDoc);
        count++;
      }
      return { count };
    },

    async upsert(args: LooseRecord) {
      const matches = await findMatchingRawDocs({
        where: args.where,
        take: 1,
      });
      if (matches[0]) {
        return this.update({
          where: args.where,
          data: args.update,
          select: args.select,
          include: args.include,
        });
      }
      return this.create({
        data: args.create,
        select: args.select,
        include: args.include,
      });
    },

    async delete(args: LooseRecord) {
      const docsMap = await getModelDocsMap(meta);
      const matches = await findMatchingRawDocs({
        where: args.where,
        take: 1,
      });
      const existing = matches[0];
      if (!existing) {
        throw new PrismaClientKnownRequestError(
          `Record to delete not found on ${meta.name}`,
          { code: "P2025", meta: { modelName: meta.name } }
        );
      }

      const projected = await projectDoc(meta, existing, {
        select: args.select,
        include: args.include,
      });

      const pk = String(existing._id);
      await removeDocFromMongo(meta, pk);
      docsMap.delete(pk);

      // Handle Cascade / SetNull on inverse relations (Phase 4 reference integrity)
      for (const field of Object.values(meta.fields)) {
        if (!field.isModelRelation || field.relationMeta?.side !== "inverse") {
          continue;
        }
        const rm = field.relationMeta;
        const targetDelegate = getDelegate(rm.targetModel);
        const fkFilter: LooseRecord = {};
        rm.localFields.forEach((lf, idx) => {
          fkFilter[rm.targetFields[idx]!] = existing[lf];
        });
        if (rm.onDelete === "Cascade") {
          await targetDelegate.deleteMany({ where: fkFilter });
        } else if (rm.onDelete === "SetNull") {
          const nullUpdate: LooseRecord = {};
          for (const tf of rm.targetFields) nullUpdate[tf] = null;
          await targetDelegate.updateMany({
            where: fkFilter,
            data: nullUpdate,
          });
        }
      }

      return projected;
    },

    async deleteMany(args?: LooseRecord) {
      const docsMap = await getModelDocsMap(meta);
      const matches = await findMatchingRawDocs({ where: args?.where });
      let count = 0;
      for (const existing of matches) {
        const pk = String(existing._id);
        docsMap.delete(pk);
        await removeDocFromMongo(meta, pk);
        count++;
      }
      return { count };
    },

    async aggregate(args?: LooseRecord) {
      const matches = await findMatchingRawDocs({ where: args?.where });
      const result: LooseRecord = {};

      if (args?._count) {
        if (args._count === true) {
          result._count = matches.length;
        } else if (typeof args._count === "object") {
          const cOut: Record<string, number> = {};
          for (const k of Object.keys(args._count as LooseRecord)) {
            cOut[k] =
              k === "_all"
                ? matches.length
                : matches.filter((m) => m[k] !== null && m[k] !== undefined)
                    .length;
          }
          result._count = cOut;
        }
      }

      for (const op of ["_sum", "_avg", "_min", "_max"] as const) {
        const spec = args?.[op] as LooseRecord | undefined;
        if (!spec || typeof spec !== "object") continue;
        const opOut: Record<string, number | null> = {};
        for (const fieldName of Object.keys(spec)) {
          const nums = matches
            .map((m) => Number(m[fieldName]))
            .filter((n) => Number.isFinite(n));
          if (nums.length === 0) {
            opOut[fieldName] = op === "_sum" ? 0 : null;
          } else if (op === "_sum") {
            opOut[fieldName] = nums.reduce((a, b) => a + b, 0);
          } else if (op === "_avg") {
            opOut[fieldName] = nums.reduce((a, b) => a + b, 0) / nums.length;
          } else if (op === "_min") {
            opOut[fieldName] = Math.min(...nums);
          } else if (op === "_max") {
            opOut[fieldName] = Math.max(...nums);
          }
        }
        result[op] = opOut;
      }

      return result;
    },

    async groupBy(args: LooseRecord) {
      const byCols: string[] = Array.isArray(args.by) ? args.by : [args.by];
      const matches = await findMatchingRawDocs({ where: args?.where });
      const groups = new Map<string, LooseRecord[]>();

      for (const doc of matches) {
        const key = byCols.map((c) => JSON.stringify(doc[c] ?? null)).join("|");
        let list = groups.get(key);
        if (!list) {
          list = [];
          groups.set(key, list);
        }
        list.push(doc);
      }

      const rows: LooseRecord[] = [];
      for (const groupDocs of groups.values()) {
        const sample = groupDocs[0]!;
        const row: LooseRecord = {};
        for (const col of byCols) {
          row[col] = sample[col] ?? null;
        }
        if (args._count) {
          if (args._count === true) {
            row._count = groupDocs.length;
          } else if (typeof args._count === "object") {
            const cOut: Record<string, number> = {};
            for (const k of Object.keys(args._count as LooseRecord)) {
              cOut[k] =
                k === "_all"
                  ? groupDocs.length
                  : groupDocs.filter((m) => m[k] !== null && m[k] !== undefined)
                      .length;
            }
            row._count = cOut;
          }
        }
        for (const op of ["_sum", "_avg", "_min", "_max"] as const) {
          const spec = args[op] as LooseRecord | undefined;
          if (!spec || typeof spec !== "object") continue;
          const opOut: Record<string, number | null> = {};
          for (const fieldName of Object.keys(spec)) {
            const nums = groupDocs
              .map((m) => Number(m[fieldName]))
              .filter((n) => Number.isFinite(n));
            if (nums.length === 0) {
              opOut[fieldName] = op === "_sum" ? 0 : null;
            } else if (op === "_sum") {
              opOut[fieldName] = nums.reduce((a, b) => a + b, 0);
            } else if (op === "_avg") {
              opOut[fieldName] = nums.reduce((a, b) => a + b, 0) / nums.length;
            } else if (op === "_min") {
              opOut[fieldName] = Math.min(...nums);
            } else if (op === "_max") {
              opOut[fieldName] = Math.max(...nums);
            }
          }
          row[op] = opOut;
        }
        rows.push(row);
      }

      return rows;
    },
  };
}

export function createMongooseDatabaseClient(): LooseRecord {
  const delegatesByModelName = new Map<string, ModelDelegate>();
  const client: LooseRecord = {};

  const getDelegate = (modelName: string): ModelDelegate => {
    const existing = delegatesByModelName.get(modelName);
    if (existing) return existing;
    const meta = SCHEMA_MODELS[modelName];
    if (!meta) {
      throw new Error(`Unknown model "${modelName}" in Mongoose adapter.`);
    }
    const created = createModelDelegate(meta, getDelegate);
    delegatesByModelName.set(modelName, created);
    return created;
  };

  for (const meta of Object.values(SCHEMA_MODELS)) {
    const delegate = getDelegate(meta.name);
    client[meta.delegateName] = delegate;
  }

  client.$transaction = async (
    fnOrArray:
      | ((tx: LooseRecord) => Promise<unknown>)
      | Array<Promise<unknown>>
  ) => {
    if (Array.isArray(fnOrArray)) {
      return Promise.all(fnOrArray);
    }
    return withMongoTransaction(() => fnOrArray(client));
  };

  client.$queryRaw = async () => {
    const conn = await connectToMongoDB();
    await conn.connection.db?.admin().ping();
    return [{ ok: 1 }];
  };

  client.$executeRaw = async () => {
    const conn = await connectToMongoDB();
    await conn.connection.db?.admin().ping();
    return 1;
  };

  client.$connect = async () => {
    await connectToMongoDB();
  };

  client.$disconnect = async () => {
    // Keep pooled Mongoose connection alive across requests
  };

  return client;
}
