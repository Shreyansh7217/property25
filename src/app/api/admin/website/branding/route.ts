import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getBrandingConfiguration,
  publishBrandingConfiguration,
  saveBrandingDraft,
} from "@/modules/media/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_cms_settings");
    const data = await getBrandingConfiguration();
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json().catch(() => null);
    const data = await saveBrandingDraft(actor, body);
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
    const data = await publishBrandingConfiguration(actor, body ?? undefined);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
