import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { respondToSiteVisit } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ visitId: string }> }
) {
  try {
    assertSameOrigin(request);
    const { visitId } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await respondToSiteVisit(await getCurrentActor(), visitId, body);
    revalidatePath("/dashboard/broker/leads");
    revalidatePath("/dashboard/buyer/enquiries");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
