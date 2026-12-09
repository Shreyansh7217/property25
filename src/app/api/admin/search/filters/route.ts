import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getAdminSearchFilterWorkspace,
  saveAdminSearchFilterDraft,
} from "@/modules/search/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const purposeCode = url.searchParams.get("purpose")?.trim() || null;
    const categorySlug = url.searchParams.get("category")?.trim().toLowerCase() || null;
    const propertyTypeSlug = url.searchParams.get("type")?.trim().toLowerCase() || null;

    const workspace = await getAdminSearchFilterWorkspace(await getCurrentActor(), {
      purposeCode,
      categorySlug,
      propertyTypeSlug,
    });
    return NextResponse.json(workspace, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 200_000);
    const saved = await saveAdminSearchFilterDraft(await getCurrentActor(), body);
    return NextResponse.json(saved, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
