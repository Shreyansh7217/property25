import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { acceptAgencyInvitation } from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 8_000);
    const result = await acceptAgencyInvitation(await getCurrentActor(), body);
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/agency");
    revalidatePath("/dashboard/broker/agency/team");
    revalidatePath("/dashboard/broker/agency/invitations");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
