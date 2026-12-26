// @vitest-environment node
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";

let server: MongoMemoryReplSet;
const previous = { uri: process.env.MONGODB_URI, name: process.env.MONGODB_DB_NAME };

beforeAll(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  process.env.MONGODB_URI = server.getUri();
  process.env.MONGODB_DB_NAME = "performance_transaction_cache";
  await prisma.country.create({ data: { id: "in", code: "IN", name: "India", slug: "india", isActive: true } as never });
  await prisma.user.create({ data: { id: "u", fullName: "Before", email: "u@example.test", status: "ACTIVE" } as never });
}, 120_000);

afterAll(async () => {
  mongoose.set("debug", false);
  await mongoose.disconnect();
  await server?.stop();
  process.env.MONGODB_URI = previous.uri;
  process.env.MONGODB_DB_NAME = previous.name;
});

it("a transaction refreshes what it wrote and leaves the rest in memory", async () => {
  await prisma.country.findMany({});
  await prisma.user.findMany({});
  const reads: string[] = [];
  mongoose.set("debug", (collection: string, method: string) => {
    if (method === "find") reads.push(collection);
  });

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: "u" }, data: { fullName: "After" } } as never);
  });
  reads.length = 0;

  await prisma.country.findMany({});
  expect(reads).toEqual([]);
  const [user] = await prisma.user.findMany({});
  expect(user!.fullName).toBe("After");
  expect(reads).toHaveLength(1);
});

it("a transaction that fails leaves no trace of its writes", async () => {
  await expect(
    prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: "u" }, data: { fullName: "Lost" } } as never);
      throw new Error("stop");
    })
  ).rejects.toThrow("stop");
  expect((await prisma.user.findMany({}))[0]!.fullName).toBe("After");
});
