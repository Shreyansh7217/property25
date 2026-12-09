import { NextResponse } from "next/server";
import { roleAssignmentSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { setAdminUserRole } from "@/modules/admin/users-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const input = roleAssignmentSchema.parse(await readJsonBody(request));
    const { id } = await context.params;
    await setAdminUserRole(await getCurrentActor(), id, input.role, input.assigned);
    return NextResponse.json({ success: true });
  } catch (error) { return authErrorResponse(error); }
}
