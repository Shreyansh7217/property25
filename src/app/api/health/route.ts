import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db/health";
import { validateEnvironment } from "@/validations/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const [dbHealth, envValidation] = await Promise.all([
    checkDatabaseHealth(),
    Promise.resolve(validateEnvironment()),
  ]);

  const httpStatus = dbHealth.status === "connected" ? 200 : 503;

  return NextResponse.json(
    {
      service: "bhumisetu-marketplace",
      status: dbHealth.status === "connected" ? "healthy" : "degraded",
      environmentMode: process.env.NEXT_PUBLIC_APP_ENV ?? process.env.NODE_ENV ?? "development",
      timestamp: new Date().toISOString(),
      database: dbHealth,
      environment: {
        isValid: envValidation.isValid,
        missingRequiredForDatabase: envValidation.missingRequiredForDatabase,
        missingForAuth: envValidation.missingForAuth,
      },
    },
    {
      status: httpStatus,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

