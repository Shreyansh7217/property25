import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  createAdminProject,
  listAdminProjects,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const result = await listAdminProjects(actor, {
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      developerId: searchParams.get("developerId") ?? undefined,
      projectType: searchParams.get("projectType") ?? undefined,
      city: searchParams.get("city") ?? undefined,
      page: Number(searchParams.get("page") ?? "1") || 1,
      pageSize: Number(searchParams.get("pageSize") ?? "15") || 15,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await readJsonBody(request, 128_000);
    const created = await createAdminProject(actor, body);
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}
