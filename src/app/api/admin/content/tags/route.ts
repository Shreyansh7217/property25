import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { createAdminContentTag } from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 8_000);
    const created = await createAdminContentTag(await getCurrentActor(), body);
    revalidatePath("/blog");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
