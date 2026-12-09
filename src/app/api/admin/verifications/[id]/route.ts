import { NextResponse } from "next/server";
import { verificationDecisionSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { decideBusinessVerification } from "@/modules/admin/users-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const input = verificationDecisionSchema.parse(await readJsonBody(request));
    const { id } = await context.params;
    await decideBusinessVerification(await getCurrentActor(), id, input.decision, input.reason);
    return NextResponse.json({ success: true, decision: input.decision });
  } catch (error) { return authErrorResponse(error); }
}
