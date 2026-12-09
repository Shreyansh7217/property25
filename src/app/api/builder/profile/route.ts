import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getBuilderProfileAndOrganization,
  updateBuilderProfile,
} from "@/modules/builder/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBuilderProfileAndOrganization(await getCurrentActor());
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 24_000);
    const result = await updateBuilderProfile(await getCurrentActor(), body);
    revalidatePath("/dashboard/builder");
    revalidatePath("/dashboard/builder/profile");
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
