// @vitest-environment node
import net from "node:net";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

vi.mock("@/modules/features/service", () => ({ isFeatureEnabledServer: vi.fn(async () => true) }));

let mongo: MongoMemoryServer;
let slowLink: net.Server;
let release: () => void;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  const { port } = new URL(mongo.getUri());
  const released = new Promise<void>((resolve) => (release = resolve));
  // Holds the handshake back until the test says so, as a slow network would.
  slowLink = net.createServer((client) => {
    const upstream = net.connect(Number(port), "127.0.0.1");
    client.on("error", () => upstream.destroy());
    upstream.on("error", () => client.destroy());
    client.pipe(upstream);
    void released.then(() => upstream.pipe(client));
  });
  await new Promise<void>((resolve) => slowLink.listen(0, "127.0.0.1", resolve));
  const { port: slowPort } = slowLink.address() as net.AddressInfo;
  vi.stubEnv("MONGODB_URI", `mongodb://127.0.0.1:${slowPort}/?directConnection=true`);
  vi.stubEnv("MONGODB_DB_NAME", "cold_start");
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  slowLink.close();
  await mongo.stop();
  vi.unstubAllEnvs();
});

it("sets up payments when the models load while the database is still connecting", async () => {
  const { connectToMongoDB } = await import("@/lib/db/mongodb");
  const connecting = connectToMongoDB();
  const { initializeListingPayments } = await import("@/modules/listing-payments/service");
  expect(mongoose.connection.readyState).toBe(2);
  release();
  await connecting;
  await expect(initializeListingPayments()).resolves.toBeUndefined();
}, 30_000);
