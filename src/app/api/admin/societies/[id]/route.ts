import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getAdminSocietyById,
  transitionAdminSocietyStatus,
  updateAdminSociety,
} from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const society = await getAdminSocietyById(actor, id);
    return NextResponse.json(
      { society },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return societyErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = await request.json();
    const society = await updateAdminSociety(actor, id, body);
    return NextResponse.json(
      { society },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return societyErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const society = await transitionAdminSocietyStatus(actor, id, {
      status: "ARCHIVED",
      reason: "Archived by Super Admin",
    });
    return NextResponse.json(
      { society, archived: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return societyErrorResponse(error);
  }
}
