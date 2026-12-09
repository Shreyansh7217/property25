import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";

/**
 * property25 — Default-Deny Rollout Boundary for Module B:
 * MongoDB Versioned Stamp Duty & Registration Rules Management
 * (BE-06 Phases 01, 32, 38, 39, 40).
 *
 * - Keeps the existing working static calculator (`/resources/stamp-duty-calculator`)
 *   and read-only registry page (`/admin/settings/stamp-duty-rules`) 100% functional.
 * - Keeps DB rule editor & DB rule write APIs locked by default (`ENABLE_STAMP_DUTY_DB_ENGINE` unset)
 *   without touching any of the 27 entries in `src/modules/features/registry.ts`.
 */

export const STAMP_DUTY_DB_ENGINE_ROLLOUT_KEY = "stamp_duty_db_rule_engine";

export class StampDutyRolloutLockedError extends Error {
  readonly code = "FEATURE_LOCKED";
  readonly statusCode = 403;
  readonly featureKey = STAMP_DUTY_DB_ENGINE_ROLLOUT_KEY;

  constructor(
    message = "MongoDB Stamp Duty & Registration Rule Management is implemented behind property25's default-deny governance gate and is currently locked."
  ) {
    super(message);
    this.name = "StampDutyRolloutLockedError";
  }
}

export function isStampDutyDbEngineEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return (env.ENABLE_STAMP_DUTY_DB_ENGINE ?? "").trim().toLowerCase() === "true";
}

export function assertAdminStampDutyRuleAccess(
  actor: AuthorizationActor,
  env: Record<string, string | undefined> = process.env
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Super Admin authentication is required.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertPermission(actor, "admin:access_dashboard");
  if (!actor.roles.includes("SUPER_ADMIN") && !actor.roles.includes("ADMIN")) {
    throw new AuthorizationError(
      "Only authorized Super Admin users may manage statutory stamp duty rules.",
      403,
      "FORBIDDEN"
    );
  }
  if (!isStampDutyDbEngineEnabled(env)) {
    throw new StampDutyRolloutLockedError();
  }
}

export function stampDutyErrorResponse(error: unknown) {
  if (error instanceof StampDutyRolloutLockedError) {
    return NextResponse.json(
      {
        error: error.code,
        featureKey: error.featureKey,
        message: error.message,
      },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof AuthServiceError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: error.issues[0]?.message ?? "Invalid stamp duty rule payload.",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof PropertyValidationError) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: error.message },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof PropertyNotFoundError) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: error.message },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof PropertyConflictError) {
    return NextResponse.json(
      { error: "CONFLICT", message: error.message },
      { status: 409, headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "Stamp duty rule request could not be completed." },
    { status: 500, headers: { "Cache-Control": "no-store" } }
  );
}
