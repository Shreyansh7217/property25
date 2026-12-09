import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { PropertyValidationError } from "@/modules/properties/errors";
import {
  getAdminSeoWorkspaceData,
  upsertSeoLocationMetadata,
} from "@/modules/seo/service";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getAdminSeoWorkspaceData(actor);
    return NextResponse.json(
      { data: data.locations },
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
      { error: "INTERNAL_ERROR", message: "Unable to list location SEO entries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = (await request.json()) as {
      publish?: boolean;
      entry?: unknown;
    };
    const payload = body.entry ?? body;
    const saved = await upsertSeoLocationMetadata(
      actor,
      payload,
      body.publish !== false
    );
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
        { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid location SEO payload." },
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
      { error: "INTERNAL_ERROR", message: "Unable to save location SEO metadata." },
      { status: 500 }
    );
  }
}
