import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { createAdSlot, listAdSlots } from "@/modules/advertisements/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const slots = await listAdSlots(await getCurrentActor());
    return NextResponse.json(
      { slots },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 16_000);
    const slot = await createAdSlot(await getCurrentActor(), body);
    return NextResponse.json(
      { slot },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}
