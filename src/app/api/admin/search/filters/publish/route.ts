import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { publishAdminSearchFilterConfig } from "@/modules/search/admin-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 32_000);
    const published = await publishAdminSearchFilterConfig(await getCurrentActor(), body);
    revalidatePath("/properties");
    revalidatePath("/");
    return NextResponse.json(published, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
