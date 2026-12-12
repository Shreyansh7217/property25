import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listUserSupportTickets, submitSupportTicket } from "@/modules/support/service";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listUserSupportTickets(await getCurrentActor());
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    const body = await readJsonBody(request, 24_000);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip")?.trim() ??
      null;
    const result = await submitSupportTicket(actor, body, { ipAddress: ip });
    revalidatePath("/dashboard/support");
    revalidatePath("/admin/support/tickets");
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
