import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export class HomeLoanDomainError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    statusCode = 400,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "HomeLoanDomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class HomeLoanRolloutLockedError extends HomeLoanDomainError {
  public readonly featureKey = "home_loans_and_banking";

  constructor(
    message = "Home Loans & Banking Assistance is implemented behind property25's default-deny governance gate and remains locked."
  ) {
    super("FEATURE_LOCKED", message, 403, { featureKey: "home_loans_and_banking" });
    this.name = "HomeLoanRolloutLockedError";
  }
}

export class HomeLoanValidationError extends HomeLoanDomainError {
  constructor(message: string, code = "VALIDATION_ERROR", details?: Record<string, unknown>) {
    super(code, message, 400, details);
    this.name = "HomeLoanValidationError";
  }
}

export class HomeLoanConsentError extends HomeLoanDomainError {
  constructor(message: string, code = "CONSENT_REQUIRED") {
    super(code, message, 422);
    this.name = "HomeLoanConsentError";
  }
}

export class HomeLoanNotFoundError extends HomeLoanDomainError {
  constructor(message: string, code = "NOT_FOUND") {
    super(code, message, 404);
    this.name = "HomeLoanNotFoundError";
  }
}

export class HomeLoanConflictError extends HomeLoanDomainError {
  constructor(message: string, code = "CONFLICT", details?: Record<string, unknown>) {
    super(code, message, 409, details);
    this.name = "HomeLoanConflictError";
  }
}

export function homeLoanErrorResponse(error: unknown) {
  if (error instanceof HomeLoanDomainError) {
    return NextResponse.json(
      {
        error: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
    );
  }
  return domainErrorResponse(error);
}
