import { NextResponse } from "next/server";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getLocationImportSummaryAndHistory } from "@/modules/locations/pan-india-queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_locations");
    const data = await getLocationImportSummaryAndHistory(10);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
