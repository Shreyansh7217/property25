// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { invalidateMongooseAdapterCache } from "@/lib/db/mongoose-adapter";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";

let server: MongoMemoryServer;
const previous = { uri: process.env.MONGODB_URI, name: process.env.MONGODB_DB_NAME };
/** Every `find` sent to MongoDB: collection and filter. */
const reads: Array<{ collection: string; filter: Record<string, unknown> }> = [];

const FUTURE = new Date(Date.now() + 86_400_000);

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  process.env.MONGODB_URI = server.getUri();
  process.env.MONGODB_DB_NAME = "performance_data_access";
  const org = await prisma.organization.create({
    data: { name: "Org", slug: "org", type: "BROKER_AGENCY", status: "VERIFIED" } as never,
  });
  const closed = await prisma.organization.create({
    data: { name: "Closed", slug: "closed", type: "BROKER_AGENCY", status: "SUSPENDED" } as never,
  });
  for (let n = 0; n < 30; n += 1) {
    const user = await prisma.user.create({
      data: {
        id: `user-${n}`,
        fullName: `User ${n}`,
        email: `user${n}@example.test`,
        status: n === 5 ? "SUSPENDED" : "ACTIVE",
        emailVerifiedAt: new Date(),
      } as never,
    });
    await prisma.roleAssignment.create({ data: { userId: user.id, role: "BUYER", status: "ACTIVE" } as never });
    if (n === 3) {
      await prisma.roleAssignment.create({ data: { userId: user.id, role: "BROKER", status: "ACTIVE" } as never });
      await prisma.roleAssignment.create({ data: { userId: user.id, role: "OWNER", status: "REVOKED" } as never });
      for (const organizationId of [org.id, closed.id]) {
        await prisma.organizationMembership.create({
          data: { userId: user.id, organizationId, role: "AGENT", status: "ACTIVE" } as never,
        });
      }
    }
    await prisma.authenticationSession.create({
      data: {
        id: `session-${n}`,
        userId: user.id,
        tokenHash: `hash-${n}`,
        activeRole: "BUYER",
        expiresAt: n === 6 ? new Date(Date.now() - 1_000) : FUTURE,
        revokedAt: n === 7 ? new Date() : null,
        lastSeenAt: new Date(),
      } as never,
    });
  }
  // One listing each: active owner, suspended owner, closed organisation, active organisation.
  for (const [n, organizationId] of [[1, null], [5, null], [2, closed.id], [4, org.id]] as const) {
    await prisma.property.create({
      data: { slug: `home-${n}`, title: `Home ${n}`, ownerId: `user-${n}`, listedById: `user-${n}`, organizationId, status: "ACTIVE", price: n } as never,
    });
  }
  mongoose.set("debug", (collection: string, method: string, filter: Record<string, unknown>) => {
    if (method === "find") reads.push({ collection, filter });
  });
}, 120_000);

afterAll(async () => {
  mongoose.set("debug", false);
  await mongoose.disconnect();
  await server?.stop();
  process.env.MONGODB_URI = previous.uri;
  process.env.MONGODB_DB_NAME = previous.name;
});

beforeEach(() => {
  invalidateMongooseAdapterCache();
  reads.length = 0;
});

const sessionQuery = (n: number) => ({
  where: {
    tokenHash: `hash-${n}`,
    revokedAt: null,
    expiresAt: { gt: new Date() },
    user: { is: { status: "ACTIVE" as const, emailVerifiedAt: { not: null }, deletedAt: null } },
  },
  include: {
    user: {
      select: {
        id: true,
        roleAssignments: { where: { status: "ACTIVE" as const }, select: { role: true } },
        memberships: {
          where: { status: "ACTIVE" as const, organization: { status: "VERIFIED" as const, deletedAt: null } },
          select: { organizationId: true, role: true },
        },
      },
    },
  },
});

describe("account lookups read only what they need", () => {
  it("resolves a session without downloading any whole collection", async () => {
    const session = await prisma.authenticationSession.findFirst(sessionQuery(3) as never);
    const user = (session as unknown as { user: { id: string; roleAssignments: { role: string }[]; memberships: unknown[] } }).user;
    expect(user.id).toBe("user-3");
    expect(user.roleAssignments.map((item) => item.role).sort()).toEqual(["BROKER", "BUYER"]);
    // The membership of the suspended organisation is still filtered out.
    expect(user.memberships).toHaveLength(1);
    expect(reads.length).toBeGreaterThan(0);
    expect(reads.filter((read) => Object.keys(read.filter).length === 0)).toEqual([]);
  });

  it("refuses the same sessions as a full read: suspended, expired, revoked and unknown", async () => {
    for (const n of [5, 6, 7, 99]) {
      invalidateMongooseAdapterCache();
      expect(await prisma.authenticationSession.findFirst(sessionQuery(n) as never)).toBeNull();
      // findMany always uses the whole collection, so it is the reference answer.
      expect(await prisma.authenticationSession.findMany(sessionQuery(n) as never)).toEqual([]);
    }
  });

  it("returns exactly what a full read returns", async () => {
    const targeted = await prisma.authenticationSession.findFirst(sessionQuery(3) as never);
    invalidateMongooseAdapterCache();
    const [full] = await prisma.authenticationSession.findMany(sessionQuery(3) as never);
    expect(targeted).toEqual(full);
    invalidateMongooseAdapterCache();
    const byId = await prisma.user.findUnique({ where: { id: "user-9" } });
    invalidateMongooseAdapterCache();
    const byEmail = await prisma.user.findUnique({ where: { email: "user9@example.test" } });
    invalidateMongooseAdapterCache();
    const [reference] = await prisma.user.findMany({ where: { id: "user-9" } });
    expect(byId).toEqual(reference);
    expect(byEmail).toEqual(reference);
  });

  it("sees a role revoked by another process on the next lookup", async () => {
    const roles = async () => {
      invalidateMongooseAdapterCache();
      const session = await prisma.authenticationSession.findFirst(sessionQuery(3) as never);
      return (session as unknown as { user: { roleAssignments: { role: string }[] } }).user.roleAssignments.map((item) => item.role);
    };
    expect(await roles()).toContain("BROKER");
    const raw = mongoose.connection.db!.collection(
      (await mongoose.connection.db!.listCollections().toArray()).map((item) => item.name).find((name) => /role_?assignment/i.test(name))!
    );
    await raw.updateOne({ userId: "user-3", role: "BROKER" }, { $set: { status: "REVOKED" } });
    expect(await roles()).not.toContain("BROKER");
  });

  it("reads each account model at most once for a list, however long it is", async () => {
    const users = (await prisma.user.findMany({ include: { roleAssignments: true } } as never)) as unknown as {
      roleAssignments: unknown[];
    }[];
    expect(users).toHaveLength(30);
    expect(users.every((user) => user.roleAssignments.length > 0)).toBe(true);
    expect(reads).toHaveLength(2);
  });

  it("shows the same public listings without downloading every account", async () => {
    const query = {
      where: buildPublicActivePropertyWhere(),
      include: { owner: { select: { id: true, fullName: true, roleAssignments: true } }, organization: true },
      orderBy: { price: "asc" },
    };
    const listed = (await prisma.property.findMany(query as never)) as unknown as {
      slug: string;
      owner: { fullName: string; roleAssignments: unknown[] };
      organization: { name: string } | null;
    }[];
    // The suspended owner and the closed organisation stay hidden.
    expect(listed.map((item) => item.slug)).toEqual(["home-1", "home-4"]);
    expect(listed.map((item) => item.owner.fullName)).toEqual(["User 1", "User 4"]);
    expect(listed[0]!.owner.roleAssignments).toHaveLength(1);
    expect(listed[1]!.organization?.name).toBe("Org");
    const whole = reads.filter((read) => Object.keys(read.filter).length === 0).map((read) => read.collection);
    expect(whole).toEqual([expect.stringMatching(/propert/i)]);
    expect(await prisma.property.count({ where: buildPublicActivePropertyWhere() } as never)).toBe(2);
  });

  it("checks the owner of a saved home without downloading every account", async () => {
    for (const n of [1, 5]) {
      const home = await prisma.property.findUnique({ where: { slug: `home-${n}` } });
      await prisma.savedProperty.create({ data: { userId: "user-9", propertyId: home!.id } as never });
    }
    invalidateMongooseAdapterCache();
    reads.length = 0;
    const saved = (await prisma.savedProperty.findMany({
      where: { userId: "user-9", property: buildPublicActivePropertyWhere() },
      include: { property: { select: { slug: true } } },
    } as never)) as unknown as { property: { slug: string } }[];
    expect(saved.map((item) => item.property.slug)).toEqual(["home-1"]);
    expect(reads.filter((read) => /user|organi/i.test(read.collection) && Object.keys(read.filter).length === 0)).toEqual([]);
  });

  it("hides a listing as soon as its owner is suspended", async () => {
    await prisma.user.update({ where: { id: "user-1" }, data: { status: "SUSPENDED" } } as never);
    invalidateMongooseAdapterCache();
    expect(await prisma.property.count({ where: buildPublicActivePropertyWhere() } as never)).toBe(1);
    await prisma.user.update({ where: { id: "user-1" }, data: { status: "ACTIVE" } } as never);
    invalidateMongooseAdapterCache();
    expect(await prisma.property.count({ where: buildPublicActivePropertyWhere() } as never)).toBe(2);
  });
});

describe("React hydration backport", () => {
  const require = createRequire(import.meta.url);
  const { applyFix } = require("../scripts/webpack/react-hydration-replay-fix.cjs") as { applyFix: (source: string) => string };
  const file = path.join(process.cwd(), "node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.production.js");

  it("corrects the React build that Next bundles, and is safe to apply twice", () => {
    const source = fs.readFileSync(file, "utf8");
    const fixed = applyFix(source);
    expect(fixed).toContain("(nextHydratableInstance = fiber.stateNode)");
    expect(applyFix(fixed)).toBe(fixed);
  });

  it("leaves any other source untouched", () => {
    expect(applyFix("case 5:\n resetHooksOnUnwind(next);")).toBe("case 5:\n resetHooksOnUnwind(next);");
  });
});
