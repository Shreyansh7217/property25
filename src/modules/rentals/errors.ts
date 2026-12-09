import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export class RentalDomainError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    code: string,
    message: string,
    statusCode = 400,
    details?: unknown
  ) {
    super(message);
    this.name = "RentalDomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class RentalRolloutLockedError extends RentalDomainError {
  constructor(
    message = "Rental Management & Digital Tenancy Services are intentionally locked in the current property25 release."
  ) {
    super("FEATURE_LOCKED", message, 403);
    this.name = "RentalRolloutLockedError";
  }
}

export class RentalValidationError extends RentalDomainError {
  constructor(message: string, details?: unknown) {
    super("VALIDATION_ERROR", message, 400, details);
    this.name = "RentalValidationError";
  }
}

export class RentalConflictError extends RentalDomainError {
  constructor(message: string, details?: unknown) {
    super("CONFLICT", message, 409, details);
    this.name = "RentalConflictError";
  }
}

export class RentalNotFoundError extends RentalDomainError {
  constructor(message = "Requested rental management resource was not found.") {
    super("NOT_FOUND", message, 404);
    this.name = "RentalNotFoundError";
  }
}

export class RentalProviderUnavailableError extends RentalDomainError {
  constructor(
    message = "External KYC, e-Stamp, or e-Sign provider is not configured (WAITING_FOR_REAL_PROVIDER)."
  ) {
    super("WAITING_FOR_REAL_PROVIDER", message, 503);
    this.name = "RentalProviderUnavailableError";
  }
}

export function rentalErrorResponse(error: unknown): NextResponse {
  if (error instanceof RentalDomainError) {
    return NextResponse.json(
      {
        error: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: error.issues[0]?.message || "Request payload failed validation.",
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  return domainErrorResponse(error);
}
