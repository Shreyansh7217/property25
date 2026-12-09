import { NextResponse } from "next/server";
import { accountStatusSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { setAdminUserStatus } from "@/modules/admin/users-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const { status } = accountStatusSchema.parse(await readJsonBody(request));
    const { id } = await context.params;
    await setAdminUserStatus(await getCurrentActor(), id, status);
    return NextResponse.json({ success: true, status });
  } catch (error) { return authErrorResponse(error); }
}
