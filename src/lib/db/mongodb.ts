import mongoose from "mongoose";

if (
  typeof window !== "undefined" &&
  process.env.NODE_ENV !== "test" &&
  !process.env.VITEST
) {
  throw new Error(
    "MongoDB connection utility cannot be imported or executed in client-side code."
  );
}

export interface MongooseGlobalCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  dbName: string | null;
  lastErrorAt: number;
  lastErrorMessage: string | null;
}

const globalForMongoose = globalThis as unknown as {
  __bhumisetuMongooseCache?: MongooseGlobalCache;
};

const cache: MongooseGlobalCache = globalForMongoose.__bhumisetuMongooseCache ?? {
  conn: null,
  promise: null,
  dbName: null,
  lastErrorAt: 0,
  lastErrorMessage: null,
};

globalForMongoose.__bhumisetuMongooseCache = cache;

const CONNECTION_FAILURE_COOLDOWN_MS = 3_000;
const DEFAULT_ATLAS_DB_NAME = "landspacefinder";

function sanitizeMongoErrorMessage(message: string): string {
  return message.replace(
    /mongodb(\+srv)?:\/\/[^@\s]+@/gi,
    "mongodb$1://***:***@"
  );
}

/**
 * Resolves the MongoDB Atlas connection URI strictly from server-side environment variables.
 * Never falls back to a local database or hardcoded credentials.
 */
export function getMongoConnectionUri(): string | null {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (
    mongoUri &&
    (mongoUri.startsWith("mongodb://") || mongoUri.startsWith("mongodb+srv://"))
  ) {
    return mongoUri;
  }

  const dbUrl = process.env.DATABASE_URL?.trim();
  if (
    dbUrl &&
    (dbUrl.startsWith("mongodb://") || dbUrl.startsWith("mongodb+srv://"))
  ) {
    return dbUrl;
  }

  return null;
}

/**
 * Extracts a database name from the URI path if present (e.g. /landspacefinder).
 */
function extractDbNameFromUri(uri: string | null): string | null {
  if (!uri) return null;
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?#]+)/i);
  const candidate = match?.[1]?.trim();
  if (!candidate || candidate.toLowerCase() === "admin") return null;
  return decodeURIComponent(candidate);
}

/**
 * Resolves the active MongoDB Atlas database name.
 * Defaults to `landspacefinder`.
 */
export function getMongoDbName(): string {
  const explicit = process.env.MONGODB_DB_NAME?.trim();
  if (explicit) return explicit;

  const fromUri = extractDbNameFromUri(getMongoConnectionUri());
  if (fromUri) return fromUri;

  return DEFAULT_ATLAS_DB_NAME;
}

/**
 * Returns true when a valid MongoDB Atlas / MongoDB connection URI is configured.
 */
export function isMongoConfigured(): boolean {
  return Boolean(getMongoConnectionUri());
}

/**
 * Establishes or reuses a cached, pooled Mongoose connection to MongoDB Atlas.
 * Safe across Next.js hot reloads, API routes, Server Components, and serverless functions.
 * Includes a brief failure cooldown to prevent connection storms during transient outages.
 */
export async function connectToMongoDB(): Promise<typeof mongoose> {
  const uri = getMongoConnectionUri();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Provide a valid MongoDB Atlas mongodb+srv:// or mongodb:// connection string."
    );
  }

  const dbName = getMongoDbName();

  if (
    cache.conn &&
    mongoose.connection.readyState === 1 &&
    cache.dbName === dbName
  ) {
    return cache.conn;
  }

  // Clear stale cached handle if Mongoose disconnected or database target changed
  if (
    cache.conn &&
    (mongoose.connection.readyState === 0 ||
      mongoose.connection.readyState === 3 ||
      cache.dbName !== dbName)
  ) {
    if (cache.dbName !== dbName && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
    cache.conn = null;
    cache.promise = null;
    cache.dbName = null;
  }

  const now = Date.now();
  if (
    !cache.promise &&
    cache.lastErrorAt > 0 &&
    now - cache.lastErrorAt < CONNECTION_FAILURE_COOLDOWN_MS
  ) {
    throw new Error(
      cache.lastErrorMessage ??
        "MongoDB Atlas connection is temporarily unavailable (cooldown active)."
    );
  }

  if (!cache.promise) {
    mongoose.set("strictQuery", false);

    cache.promise = mongoose
      .connect(uri, {
        dbName,
        maxPoolSize: 15,
        minPoolSize: 1,
        maxIdleTimeMS: 60_000,
        serverSelectionTimeoutMS: 10_000,
        connectTimeoutMS: 10_000,
        socketTimeoutMS: 45_000,
        retryWrites: true,
        w: "majority",
        bufferCommands: false,
        appName: "LandSpaceFinder",
      })
      .then((instance) => {
        cache.conn = instance;
        cache.dbName = dbName;
        cache.lastErrorAt = 0;
        cache.lastErrorMessage = null;
        return instance;
      })
      .catch((error: unknown) => {
        cache.conn = null;
        cache.promise = null;
        cache.dbName = null;
        cache.lastErrorAt = Date.now();
        const rawMsg =
          error instanceof Error
            ? error.message
            : "Failed to connect to MongoDB Atlas.";
        cache.lastErrorMessage = sanitizeMongoErrorMessage(rawMsg);
        throw error;
      });
  }

  return cache.promise;
}

/**
 * Performs a real MongoDB Atlas ping health check without exposing credentials.
 */
export async function checkMongoDatabaseHealth(): Promise<{
  status: "connected" | "disconnected" | "unconfigured" | "error";
  latencyMs: number | null;
  dbName: string;
  checkedAt: string;
  message: string;
}> {
  const checkedAt = new Date().toISOString();
  const dbName = getMongoDbName();

  if (!isMongoConfigured()) {
    return {
      status: "unconfigured",
      latencyMs: null,
      dbName,
      checkedAt,
      message: "MONGODB_URI is not configured.",
    };
  }

  const startedAt = performance.now();
  try {
    const conn = await connectToMongoDB();
    const db = conn.connection.db;
    if (!db) {
      throw new Error("MongoDB connection database handle is not ready.");
    }
    await db.admin().ping();
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    return {
      status: "connected",
      latencyMs,
      dbName: db.databaseName || dbName,
      checkedAt,
      message: `MongoDB Atlas connection verified (${db.databaseName || dbName}).`,
    };
  } catch (error) {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const safeError =
      error instanceof Error
        ? sanitizeMongoErrorMessage(error.message)
        : "MongoDB Atlas connection failed.";
    return {
      status: "error",
      latencyMs,
      dbName,
      checkedAt,
      message: `MongoDB Atlas connection error: ${safeError}`,
    };
  }
}
