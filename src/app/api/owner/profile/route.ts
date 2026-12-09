import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getOwnerProfileAndSettings,
  updateOwnerPublicAndAccountProfile,
} from "@/modules/owner/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const profile = await getOwnerProfileAndSettings(await getCurrentActor());
    return NextResponse.json(profile, {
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
    const body = await readJsonBody(request, 32_000);
    const result = await updateOwnerPublicAndAccountProfile(await getCurrentActor(), body);
    revalidatePath("/dashboard/owner");
    revalidatePath("/dashboard/owner/profile");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
