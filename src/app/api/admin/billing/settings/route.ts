import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import {
  getAdminAccountingConfig,
  updateAdminAccountingConfig,
} from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getAdminAccountingConfig(await getCurrentActor());
    return NextResponse.json(
      { config },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 24_000);
    const config = await updateAdminAccountingConfig(await getCurrentActor(), body);
    return NextResponse.json(
      { config },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}
