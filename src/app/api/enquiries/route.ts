import { recordUserInterest } from "@/modules/accounts/leads";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { submitPropertyEnquiry } from "@/modules/crm/enquiry-service";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string | null {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() ?? null;
  return request.headers.get("x-real-ip")?.trim() ?? null;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    const body = await readJsonBody(request, 24_000);
    const bodyObj = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const inferredSource =
      typeof bodyObj.projectId === "string" && !bodyObj.propertyId
        ? "PROJECT_DETAIL"
        : "PROPERTY_DETAIL";
    const result = await submitPropertyEnquiry(actor, body, {
      ipAddress: extractClientIp(request),
      source: inferredSource,
    });

    if (actor.userId && typeof bodyObj.propertyId === "string") await recordUserInterest(actor.userId, { event: "ENQUIRY_SUBMITTED", propertyId: bodyObj.propertyId });
    revalidatePath("/dashboard/buyer/enquiries");
    revalidatePath("/dashboard/owner/enquiries");
    revalidatePath("/dashboard/broker/leads");
    revalidatePath("/dashboard/broker");
    revalidatePath("/admin/enquiries");
    revalidatePath("/admin/leads");

    return NextResponse.json(result, { status: result.deduplicated ? 200 : 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
