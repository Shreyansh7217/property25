import type { DatabaseConnectionStatus } from "@/types";
import { checkMongoDatabaseHealth } from "@/lib/db/mongodb";

export interface DatabaseHealthReport {
  status: DatabaseConnectionStatus;
  latencyMs: number | null;
  checkedAt: string;
  dbName?: string;
  message: string;
}

/**
 * Executes a real, non-cached MongoDB Atlas / Mongoose connectivity probe (`db.admin().ping()`).
 * Never fabricates a healthy response when MongoDB is unconfigured or offline.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthReport> {
  const res = await checkMongoDatabaseHealth();
  return {
    status:
      res.status === "connected"
        ? "connected"
        : res.status === "unconfigured"
          ? "unconfigured"
          : "unreachable",
    latencyMs: res.latencyMs,
    checkedAt: res.checkedAt,
    dbName: res.dbName,
    message: res.message,
  };
}
