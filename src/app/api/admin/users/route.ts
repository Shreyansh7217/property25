import { NextResponse } from "next/server";
import { adminUserQuerySchema } from "@/validations/auth";
import { authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { listAdminUsers } from "@/modules/admin/users-service";

export async function GET(request: Request) {
  try {
    const query = adminUserQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    return NextResponse.json(await listAdminUsers(await getCurrentActor(), query));
  } catch (error) { return authErrorResponse(error); }
}
