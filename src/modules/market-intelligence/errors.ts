import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export class MarketIntelligenceError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status = 400, code = "MARKET_INTELLIGENCE_ERROR", details?: unknown) {
    super(message);
    this.name = "MarketIntelligenceError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class MarketIntelligenceRolloutLockedError extends MarketIntelligenceError {
  constructor(
    message = "Property Valuation & Advanced Market Intelligence is intentionally locked in the current release."
  ) {
    super(message, 403, "FEATURE_LOCKED");
    this.name = "MarketIntelligenceRolloutLockedError";
  }
}

export class MarketIntelligenceValidationError extends MarketIntelligenceError {
  constructor(message: string, details?: unknown) {
    super(message, 400, "INVALID_INPUT", details);
    this.name = "MarketIntelligenceValidationError";
  }
}

export class MarketIntelligenceNotFoundError extends MarketIntelligenceError {
  constructor(message = "Requested market intelligence resource was not found.") {
    super(message, 404, "NOT_FOUND");
    this.name = "MarketIntelligenceNotFoundError";
  }
}

export function marketIntelligenceErrorResponse(error: unknown): NextResponse {
  if (error instanceof MarketIntelligenceError) {
    return NextResponse.json(
      {
        error: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "INVALID_INPUT",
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
