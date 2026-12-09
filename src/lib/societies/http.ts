import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { SocietyRolloutLockedError } from "@/lib/societies/rollout-gate";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";

export function societyErrorResponse(error: unknown) {
  if (error instanceof SocietyRolloutLockedError) {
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
        message: error.issues[0]?.message ?? "Invalid society request payload.",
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
    {
      error: "INTERNAL_ERROR",
      message: "Housing Society request could not be completed.",
    },
    { status: 500, headers: { "Cache-Control": "no-store" } }
  );
}
