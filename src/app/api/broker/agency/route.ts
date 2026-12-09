import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createBrokerAgency,
  getBrokerAgencyContext,
  updateAgencyProfile,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const agency = await getBrokerAgencyContext(await getCurrentActor());
    return NextResponse.json(
      { agency },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 32_000);
    const created = await createBrokerAgency(await getCurrentActor(), body);
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/agency");
    revalidatePath("/admin/agencies");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJsonBody(request, 32_000)) as { agencyId?: string };
    const actor = await getCurrentActor();
    const ctx = await getBrokerAgencyContext(actor, body.agencyId);
    if (!ctx) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "No active agency context was found." },
        { status: 404 }
      );
    }
    const { agencyId: _omit, ...payload } = body;
    void _omit;
    const updated = await updateAgencyProfile(actor, ctx.id, payload);
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/agency");
    revalidatePath("/admin/agencies");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
