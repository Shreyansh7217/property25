import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { revealAuthorizedContactInfo } from "@/modules/crm/enquiry-service";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    const { slug } = await context.params;
    const body = await readJsonBody(request, 8_000);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip")?.trim() ??
      null;
    const result = await revealAuthorizedContactInfo(
      actor,
      slug,
      body,
      ip
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
