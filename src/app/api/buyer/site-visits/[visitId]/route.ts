import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { cancelBuyerSiteVisit } from "@/modules/crm/enquiry-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ visitId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { visitId } = await context.params;
    const body = await readJsonBody(request, 8_000);
    const result = await cancelBuyerSiteVisit(await getCurrentActor(), visitId, body);
    revalidatePath("/dashboard/buyer/enquiries");
    revalidatePath("/dashboard/owner/enquiries");
    revalidatePath("/dashboard/broker/leads");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
