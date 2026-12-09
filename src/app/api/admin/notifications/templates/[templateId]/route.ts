import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  publishNotificationTemplate,
  restoreNotificationTemplateRevision,
  saveNotificationTemplateDraft,
  sendAuthorizedTemplateTest,
} from "@/modules/notifications/admin-service";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ templateId: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { templateId } = await context.params;
    const body = await request.json();
    const saved = await saveNotificationTemplateDraft(actor, templateId, body);
    return NextResponse.json({ data: saved });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404 }
      );
    }
    if (error instanceof ZodError || error instanceof PropertyValidationError) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message:
              error instanceof ZodError
                ? (error.issues[0]?.message ?? "Invalid template payload.")
                : error.message,
          },
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not save template draft." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { templateId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      action?: "PUBLISH" | "RESTORE" | "SEND_TEST";
      draft?: unknown;
      revisionId?: string;
      recipientEmail?: string;
    };

    if (body.action === "RESTORE" && body.revisionId) {
      const restored = await restoreNotificationTemplateRevision(
        actor,
        templateId,
        body.revisionId
      );
      return NextResponse.json({ data: restored });
    }

    if (body.action === "SEND_TEST" && body.recipientEmail) {
      const testRes = await sendAuthorizedTemplateTest(
        actor,
        templateId,
        body.recipientEmail
      );
      return NextResponse.json({ data: testRes });
    }

    const published = await publishNotificationTemplate(actor, templateId, body.draft);
    return NextResponse.json({ data: published });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404 }
      );
    }
    if (error instanceof ZodError || error instanceof PropertyValidationError) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message:
              error instanceof ZodError
                ? (error.issues[0]?.message ?? "Invalid template action.")
                : error.message,
          },
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Template action failed." } },
      { status: 500 }
    );
  }
}
