import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { invalidatePublicMarketplaceCache, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  PropertyConflictError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  getAdminSeoWorkspaceData,
  upsertSafeSeoRedirect,
} from "@/modules/seo/service";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getAdminSeoWorkspaceData(actor);
    return NextResponse.json(
      { data: data.redirects },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to list redirects." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json();
    const saved = await upsertSafeSeoRedirect(actor, body);
    return NextResponse.json(
      { data: saved },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid redirect payload." },
        { status: 400 }
      );
    }
    if (error instanceof PropertyConflictError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 409 }
      );
    }
    if (error instanceof PropertyValidationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to save redirect rule." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_cms_content");
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DB_REQUIRED", message: "Database connection required." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "Redirect id is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.cmsRedirect.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Redirect rule not found." },
        { status: 404 }
      );
    }

    await prisma.cmsRedirect.delete({ where: { id } });
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.SEO_CONFIG, PUBLIC_CACHE_TAGS.CMS_PAGES],
      paths: [existing.sourcePath, "/sitemap.xml"],
    });
    return NextResponse.json(
      { data: { deletedId: id } },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to delete redirect rule." },
      { status: 500 }
    );
  }
}
