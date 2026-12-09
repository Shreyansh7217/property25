import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listAdminListingPurposes } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const items = await listAdminListingPurposes(actor);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
