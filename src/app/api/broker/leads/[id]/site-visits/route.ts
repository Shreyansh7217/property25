import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { createBrokerSiteVisit } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const created = await createBrokerSiteVisit(await getCurrentActor(), id, body);
    revalidatePath(`/dashboard/broker/leads/${id}`);
    revalidatePath("/dashboard/broker/leads");
    revalidatePath("/dashboard/buyer/enquiries");
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
