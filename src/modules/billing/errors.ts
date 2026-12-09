import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export class BillingDomainError extends Error {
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
    this.name = "BillingDomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class BillingRolloutLockedError extends BillingDomainError {
  public readonly featureKey: string;

  constructor(
    featureKey: string,
    message = "This monetization module is implemented behind property25's default-deny governance gate and remains locked."
  ) {
    super("FEATURE_LOCKED", message, 403, { featureKey });
    this.name = "BillingRolloutLockedError";
    this.featureKey = featureKey;
  }
}

export class BillingValidationError extends BillingDomainError {
  constructor(message: string, code = "VALIDATION_ERROR", details?: Record<string, unknown>) {
    super(code, message, 400, details);
    this.name = "BillingValidationError";
  }
}

export class BillingNotFoundError extends BillingDomainError {
  constructor(message: string, code = "NOT_FOUND") {
    super(code, message, 404);
    this.name = "BillingNotFoundError";
  }
}

export class BillingConflictError extends BillingDomainError {
  constructor(message: string, code = "CONFLICT", details?: Record<string, unknown>) {
    super(code, message, 409, details);
    this.name = "BillingConflictError";
  }
}

export class BillingQuotaExceededError extends BillingDomainError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("QUOTA_EXCEEDED", message, 403, details);
    this.name = "BillingQuotaExceededError";
  }
}

export class BillingGatewayError extends BillingDomainError {
  constructor(
    message: string,
    code = "PAYMENT_GATEWAY_ERROR",
    statusCode = 502,
    details?: Record<string, unknown>
  ) {
    super(code, message, statusCode, details);
    this.name = "BillingGatewayError";
  }
}

export function billingErrorResponse(error: unknown) {
  if (error instanceof BillingDomainError) {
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
