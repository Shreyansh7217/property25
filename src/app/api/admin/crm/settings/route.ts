import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getCrmPlatformSettings, updateCrmPlatformSettings } from "@/modules/crm/settings-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    assertPermission(actor, "admin:view_users");
    const settings = await getCrmPlatformSettings();
    return NextResponse.json(settings, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const body = await readJsonBody(request, 24_000);
    const updated = await updateCrmPlatformSettings(actor, body);
    revalidatePath("/admin/crm/settings");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
