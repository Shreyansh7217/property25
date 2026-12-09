import { NextResponse } from "next/server";
import { Prisma } from "@/lib/db/types";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { CmsConflictError, CmsNotFoundError, CmsValidationError } from "@/modules/cms/service";

export function cmsErrorResponse(error: unknown) {
  if (error instanceof AuthServiceError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
  }
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
  }
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const pathPrefix = firstIssue && firstIssue.path.length > 0 ? `${firstIssue.path.join(".")}: ` : "";
    const message = firstIssue ? `${pathPrefix}${firstIssue.message}` : "Validation failed.";
    return NextResponse.json({ error: "VALIDATION_ERROR", message, issues: error.issues }, { status: 400 });
  }
  if (error instanceof CmsValidationError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: 400 });
  }
  if (error instanceof CmsConflictError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: 409 });
  }
  if (error instanceof CmsNotFoundError) {
    return NextResponse.json({ error: error.code, message: error.message }, { status: 404 });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "INVALID_JSON", message: "Request body must contain valid JSON." }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({ error: "ALREADY_EXISTS", message: "A record with this value already exists." }, { status: 409 });
  }
  console.error("CMS request failed", error);
  return NextResponse.json({ error: "INTERNAL_ERROR", message: "The CMS request could not be completed." }, { status: 500 });
}

export function parseRequestQuery(request: Request) {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries(params.entries());
}
