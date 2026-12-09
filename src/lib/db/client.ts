import { isMongoConfigured } from "@/lib/db/mongodb";
import { createMongooseDatabaseClient } from "@/lib/db/mongoose-adapter";
import type { PrismaClient } from "@/lib/db/types";

const globalForDb = globalThis as unknown as {
  __bhumisetuMongooseClient?: PrismaClient;
};

/**
 * Checks whether a valid MongoDB Atlas / MongoDB connection URI (`MONGODB_URI`) is configured.
 */
export function isDatabaseConfigured(): boolean {
  return isMongoConfigured();
}

/**
 * Singleton Mongoose-backed database client for server-side operations.
 */
export const prisma: PrismaClient =
  globalForDb.__bhumisetuMongooseClient ??
  (createMongooseDatabaseClient() as unknown as PrismaClient);

globalForDb.__bhumisetuMongooseClient = prisma;

export const db = prisma;
