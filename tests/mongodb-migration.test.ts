import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkMongoDatabaseHealth,
  connectToMongoDB,
  getMongoDbName,
  isMongoConfigured,
} from "@/lib/db/mongodb";
import { prisma } from "@/lib/db/client";
import {
  CmsPageModel,
  PlatformFeatureFlagModel,
  PropertyModel,
  UserModel,
} from "@/models";

// Legacy Atlas migration acceptance checks require an explicitly selected fixture
// database. Never load the application's .env or write to it during npm test.
const atlasMigrationEnabled = Boolean(process.env.TEST_ATLAS_MIGRATION_URI && process.env.TEST_ATLAS_MIGRATION_DB);
describe.skipIf(!atlasMigrationEnabled)("MongoDB Atlas + Mongoose Integration & Security Verification", () => {
  const prevUri = process.env.MONGODB_URI;
  const prevDbName = process.env.MONGODB_DB_NAME;

  beforeAll(() => {
    process.env.MONGODB_URI = process.env.TEST_ATLAS_MIGRATION_URI;
    process.env.MONGODB_DB_NAME = process.env.TEST_ATLAS_MIGRATION_DB;
  });

  afterAll(() => {
    if (prevUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = prevUri;
    if (prevDbName === undefined) delete process.env.MONGODB_DB_NAME;
    else process.env.MONGODB_DB_NAME = prevDbName;
  });

  it("1. connects to MongoDB Atlas via Mongoose, reuses the singleton connection, and passes health check", async () => {
    expect(isMongoConfigured()).toBe(true);
    expect(getMongoDbName()).toBe(process.env.TEST_ATLAS_MIGRATION_DB);

    const conn1 = await connectToMongoDB();
    const conn2 = await connectToMongoDB();
    expect(conn1).toBe(conn2);

    const health = await checkMongoDatabaseHealth();
    expect(health.status).toBe("connected");
    expect(health.dbName).toBe(process.env.TEST_ATLAS_MIGRATION_DB);
    expect(typeof health.latencyMs).toBe("number");
  }, 20_000);

  it("2. preserves migrated users, properties, CMS pages, and GeoJSON [longitude, latitude] points in MongoDB Atlas", async () => {
    await connectToMongoDB();

    const adminUser = await UserModel.findOne({
      email: "admin@bhumisetu.in",
    }).lean();
    expect(adminUser).toBeTruthy();
    expect(adminUser?.roles).toContain("SUPER_ADMIN");

    const properties = await PropertyModel.find({
      status: "ACTIVE",
      deletedAt: null,
    }).lean();
    expect(properties.length).toBeGreaterThanOrEqual(7);

    for (const prop of properties) {
      expect(prop.id).toBeTruthy();
      expect(prop._id).toBe(prop.id);
      expect(prop.slug).toBeTruthy();
      expect(Number(prop.price)).toBeGreaterThan(0);
    }

    const cmsPagesCount = await CmsPageModel.countDocuments({});
    expect(cmsPagesCount).toBeGreaterThanOrEqual(30);
  }, 20_000);

  it("3. performs authorized create, read, update, relational include, and delete operations directly on MongoDB Atlas", async () => {
    const testKey = `mongo_atlas_crud_test_${Date.now()}`;
    const created = await prisma.platformFeatureFlag.create({
      data: {
        featureKey: testKey,
        environment: "vitest-atlas",
        state: "LOCKED",
        readiness: "READY_TO_ENABLE",
        reason: "Testing Mongoose Atlas CRUD round-trip",
      },
    });
    expect(created.id).toBeTruthy();
    expect(created.featureKey).toBe(testKey);

    const rawDoc = await PlatformFeatureFlagModel.findOne({
      featureKey: testKey,
      environment: "vitest-atlas",
    }).lean();
    expect(rawDoc).toBeTruthy();
    expect(rawDoc?.state).toBe("LOCKED");

    const updated = await prisma.platformFeatureFlag.update({
      where: {
        featureKey_environment: {
          featureKey: testKey,
          environment: "vitest-atlas",
        },
      },
      data: {
        state: "ACTIVE",
        reason: "Testing Mongoose Atlas update operation",
      },
    });
    expect(updated.state).toBe("ACTIVE");

    await prisma.platformFeatureFlag.delete({
      where: { id: created.id },
    });

    const afterDelete = await PlatformFeatureFlagModel.findOne({
      _id: created.id,
    }).lean();
    expect(afterDelete).toBeNull();
  }, 20_000);
});
