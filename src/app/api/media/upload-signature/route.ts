import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { requestUploadAuthorization } from "@/modules/media/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json().catch(() => null);
    const data = await requestUploadAuthorization(actor, body);
    return NextResponse.json({ data }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
