import { NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { getAdminUser } from "@/modules/admin/users-service";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return NextResponse.json({ user: await getAdminUser(await getCurrentActor(), id) });
  } catch (error) { return authErrorResponse(error); }
}
