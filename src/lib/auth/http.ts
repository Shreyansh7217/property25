import { NextResponse } from "next/server";
import { Prisma } from "@/lib/db/types";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/auth/session";
import { AuthCapacityError, AuthConfigurationError } from "@/lib/auth/crypto";
import { AuthRateLimitError } from "@/modules/auth/rate-limit";
import { AuthServiceError } from "@/modules/auth/auth-errors";

export async function readJsonBody(request: Request, maxBytes = 20_000): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBytes) throw new AuthServiceError("BODY_TOO_LARGE", "Request body is too large.", 413);
  if (!request.body) throw new AuthServiceError("INVALID_JSON", "Request body must contain valid JSON.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new AuthServiceError("BODY_TOO_LARGE", "Request body is too large.", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const body = new TextDecoder().decode(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))));
  try { return JSON.parse(body) as unknown; }
  catch { throw new AuthServiceError("INVALID_JSON", "Request body must contain valid JSON.", 400); }
}

function isDatabaseConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const mongoConnectivityNames = new Set([
    "MongooseServerSelectionError",
    "MongoServerSelectionError",
    "MongoNetworkError",
    "MongoNetworkTimeoutError",
    "MongoNotConnectedError",
    "MongoTopologyClosedError",
  ]);
  if (mongoConnectivityNames.has(error.name)) return true;
  const msg = error.message || "";
  return (
    msg.includes("ECONNREFUSED") ||
    msg.includes("MONGODB_URI is not configured") ||
    msg.includes("MongoDB connection is temporarily unavailable")
  );
}

export function authErrorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "VALIDATION_ERROR", message: "Check the highlighted fields.", issues: error.issues }, { status: 400 });
  }
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
  }
  if (error instanceof AuthRateLimitError) {
    return NextResponse.json({ error: "RATE_LIMITED", message: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } });
  }
  if (error instanceof AuthConfigurationError) {
    return NextResponse.json({ error: "AUTH_NOT_CONFIGURED", message: error.message }, { status: 503 });
  }
  if (error instanceof AuthCapacityError) {
    return NextResponse.json({ error: "AUTH_BUSY", message: error.message }, { status: 503, headers: { "Retry-After": "2" } });
  }
  if (error instanceof AuthServiceError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({ error: "ACCOUNT_EXISTS", message: "An account with those details may already exist." }, { status: 409 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
    return NextResponse.json({ error: "CONCURRENT_UPDATE", message: "The account changed during this request. Reload and try again." }, { status: 409 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P1000", "P1001", "P1002", "P1017"].includes(error.code)) {
    return NextResponse.json({ error: "DATABASE_UNAVAILABLE", message: "Authentication is temporarily unavailable. Try again later." }, { status: 503 });
  }
  if (error instanceof Prisma.PrismaClientInitializationError || isDatabaseConnectionError(error)) {
    return NextResponse.json({ error: "DATABASE_UNAVAILABLE", message: "Database is temporarily unavailable. Ensure MongoDB is running and try again." }, { status: 503 });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "INVALID_JSON", message: "Request body must contain valid JSON." }, { status: 400 });
  }
  // Log only the error class; database or provider messages can contain user-supplied values.
  console.error("Authentication request failed", error instanceof Error ? error.name : "UnknownError");
  return NextResponse.json({ error: "INTERNAL_ERROR", message: "The request could not be completed." }, { status: 500 });
}
