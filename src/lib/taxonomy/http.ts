import { ListingPaymentError } from "@/modules/listing-payments/rules";
import { NextResponse } from "next/server";
import { Prisma } from "@/lib/db/types";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  TaxonomyConflictError,
  TaxonomyNotFoundError,
  TaxonomyValidationError,
} from "@/modules/taxonomy/service";
import {
  LocationConflictError,
  LocationNotFoundError,
  LocationValidationError,
} from "@/modules/locations/service";
import {
  SearchConflictError,
  SearchNotFoundError,
  SearchValidationError,
} from "@/modules/search/errors";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";

export function domainErrorResponse(error: unknown) {
  if (error instanceof ListingPaymentError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode }
    );
  }
  if (error instanceof AuthServiceError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: error.issues[0]?.message ?? "Validation failed.",
        issues: error.issues,
      },
      { status: 400 }
    );
  }
  if (
    error instanceof TaxonomyValidationError ||
    error instanceof LocationValidationError ||
    error instanceof SearchValidationError ||
    error instanceof PropertyValidationError
  ) {
    return NextResponse.json(
      {
        error: error.code,
        message: error.message,
        ...(error instanceof SearchValidationError && error.issues ? { issues: error.issues } : {}),
      },
      { status: 400 }
    );
  }
  if (
    error instanceof TaxonomyConflictError ||
    error instanceof LocationConflictError ||
    error instanceof SearchConflictError ||
    error instanceof PropertyConflictError
  ) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: 409 }
    );
  }
  if (
    error instanceof TaxonomyNotFoundError ||
    error instanceof LocationNotFoundError ||
    error instanceof SearchNotFoundError ||
    error instanceof PropertyNotFoundError
  ) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: 404 }
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Request body must contain valid JSON." },
      { status: 400 }
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "ALREADY_EXISTS", message: "A record with this unique identifier or slug already exists." },
        { status: 409 }
      );
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "FOREIGN_KEY_CONSTRAINT", message: "This record is referenced by other records or references a missing parent." },
        { status: 409 }
      );
    }
  }
  console.error("Domain API request failed", error instanceof Error ? error.name : "UnknownError");
  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "The request could not be completed." },
    { status: 500 }
  );
}
