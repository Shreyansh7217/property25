import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listBuyerEnquiriesAndVisits(await getCurrentActor());
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
