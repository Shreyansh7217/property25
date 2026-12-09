import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getPropertyPostingSettings,
  updatePropertyPostingSettings,
} from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_system_settings");
    const settings = await getPropertyPostingSettings();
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
    const body = await readJsonBody(request, 16_000);
    const updated = await updatePropertyPostingSettings(
      await getCurrentActor(),
      body
    );
    revalidatePath("/post-property");
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/agency");
    revalidatePath("/admin/properties/settings");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
