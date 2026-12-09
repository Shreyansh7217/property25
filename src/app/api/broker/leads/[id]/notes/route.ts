import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { addLeadNote, editOwnLeadNote } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await addLeadNote(await getCurrentActor(), id, body);
    revalidatePath(`/dashboard/broker/leads/${id}`);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await editOwnLeadNote(await getCurrentActor(), id, body);
    revalidatePath(`/dashboard/broker/leads/${id}`);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
