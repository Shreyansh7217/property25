import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getUnifiedMediaStorageStatus } from "@/modules/media/providers";
import {
  getMediaPlatformSettings,
  updateMediaPlatformSettings,
} from "@/modules/media/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_cms_media");
    const [settings, storage] = await Promise.all([
      getMediaPlatformSettings(),
      Promise.resolve(getUnifiedMediaStorageStatus()),
    ]);
    return NextResponse.json({ data: { settings, storage } }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json().catch(() => null);
    const settings = await updateMediaPlatformSettings(actor, body);
    return NextResponse.json({ data: settings }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
