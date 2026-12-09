import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { updateAdminListingPurpose } from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 20_000);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const updated = await updateAdminListingPurpose(actor, id, body);
    revalidatePath("/properties");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
