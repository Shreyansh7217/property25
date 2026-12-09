import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { recordUserInterest } from "@/modules/accounts/leads";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  listUserSavedProperties,
  savePropertyForUser,
} from "@/modules/properties/saved-property-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listUserSavedProperties(await getCurrentActor());
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 16_000);
    const actor = await getCurrentActor();
    const created = await savePropertyForUser(actor, body);
    await recordUserInterest(actor.userId!, {event:"SAVED", propertyId:created.propertyId});
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
