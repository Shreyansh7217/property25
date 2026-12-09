import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { createMediaFolder, listMediaFolders } from "@/modules/media/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const url = new URL(request.url);
    const scopeModeRaw = url.searchParams.get("scopeMode");
    const scopeMode =
      scopeModeRaw === "CMS_PICKER" || scopeModeRaw === "MY_ASSETS"
        ? scopeModeRaw
        : "ADMIN_LIBRARY";
    const data = await listMediaFolders(actor, scopeMode);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json().catch(() => null);
    const data = await createMediaFolder(actor, body);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
