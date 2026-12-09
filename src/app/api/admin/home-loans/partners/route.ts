import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import {
  createLendingPartner,
  listAdminLendingPartners,
} from "@/modules/home-loans/catalog-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const partners = await listAdminLendingPartners(await getCurrentActor());
    return NextResponse.json(
      { partners },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 24_000);
    const partner = await createLendingPartner(await getCurrentActor(), body);
    return NextResponse.json(
      { partner },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}
