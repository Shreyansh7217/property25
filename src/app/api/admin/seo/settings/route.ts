import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import {
  getAdminSeoWorkspaceData,
  publishSeoGlobalConfig,
  restoreSeoGlobalRevision,
  saveSeoGlobalConfigDraft,
} from "@/modules/seo/service";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getAdminSeoWorkspaceData(actor);
    return NextResponse.json(
      { data },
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
      { error: "INTERNAL_ERROR", message: "Unable to load SEO settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = (await request.json()) as {
      config?: unknown;
      changeNote?: string;
    };
    const data = await saveSeoGlobalConfigDraft(
      actor,
      body.config ?? body,
      body.changeNote
    );
    return NextResponse.json(
      { data },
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
        { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid SEO configuration." },
        { status: 400 }
      );
    }
    if (error instanceof PropertyValidationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to save SEO draft." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = (await request.json()) as {
      action?: "PUBLISH" | "RESTORE";
      config?: unknown;
      revisionId?: string;
      changeNote?: string;
    };

    if (body.action === "RESTORE" && body.revisionId) {
      const data = await restoreSeoGlobalRevision(actor, body.revisionId);
      return NextResponse.json(
        { data },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const data = await publishSeoGlobalConfig(actor, body.config, body.changeNote);
    return NextResponse.json(
      { data },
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
        { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid SEO configuration." },
        { status: 400 }
      );
    }
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 404 }
      );
    }
    if (error instanceof PropertyValidationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to publish SEO configuration." },
      { status: 500 }
    );
  }
}
