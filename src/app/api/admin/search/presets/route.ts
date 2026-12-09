import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createAdminSearchPreset,
  getAdminSearchFilterWorkspace,
} from "@/modules/search/admin-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ws = await getAdminSearchFilterWorkspace(await getCurrentActor());
    return NextResponse.json({ presets: ws.presets }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 65_000);
    const created = await createAdminSearchPreset(await getCurrentActor(), body);
    revalidatePath("/properties");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
