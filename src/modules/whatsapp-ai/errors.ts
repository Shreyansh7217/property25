import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export class WhatsappAiDomainError extends Error {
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
    this.name = "WhatsappAiDomainError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class WhatsappAiRolloutLockedError extends WhatsappAiDomainError {
  constructor(
    message = "WhatsApp CRM Automation & AI Property Assistant are intentionally locked in the current property25 release."
  ) {
    super("FEATURE_LOCKED", message, 403);
    this.name = "WhatsappAiRolloutLockedError";
  }
}

export class WhatsappAiValidationError extends WhatsappAiDomainError {
  constructor(message: string, details?: unknown) {
    super("VALIDATION_ERROR", message, 400, details);
    this.name = "WhatsappAiValidationError";
  }
}

export class WhatsappAiConflictError extends WhatsappAiDomainError {
  constructor(message: string, details?: unknown) {
    super("CONFLICT", message, 409, details);
    this.name = "WhatsappAiConflictError";
  }
}

export class WhatsappAiPolicyBlockedError extends WhatsappAiDomainError {
  constructor(code: string, message: string, details?: unknown) {
    super(code, message, 422, details);
    this.name = "WhatsappAiPolicyBlockedError";
  }
}

export class WhatsappAiNotFoundError extends WhatsappAiDomainError {
  constructor(message = "Requested conversation or resource was not found.") {
    super("NOT_FOUND", message, 404);
    this.name = "WhatsappAiNotFoundError";
  }
}

export function whatsappAiErrorResponse(error: unknown): NextResponse {
  if (error instanceof WhatsappAiDomainError) {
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
