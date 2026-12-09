import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { societyPropertyLinkSchema } from "@/lib/societies/domain-validation";
import {
  associatePropertyWithSociety,
  disassociatePropertyFromSociety,
} from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const parsed = societyPropertyLinkSchema.parse(await request.json());
    const result = await associatePropertyWithSociety(actor, id, parsed.propertyId);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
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
    const url = new URL(request.url);
    const propertyId = url.searchParams.get("propertyId")?.trim();
    if (!propertyId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "propertyId query parameter is required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    const result = await disassociatePropertyFromSociety(actor, id, propertyId);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return societyErrorResponse(error);
  }
}
