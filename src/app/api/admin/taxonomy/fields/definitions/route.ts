import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createAdminFieldDefinition,
  listAdminFieldDefinitions,
} from "@/modules/taxonomy/service";
import { taxonomyStatusSchema } from "@/validations/taxonomy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") ?? undefined;
    const groupKey = searchParams.get("groupKey") ?? undefined;
    const rawStatus = searchParams.get("status")?.toUpperCase();
    const status =
      rawStatus && rawStatus !== "ALL"
        ? taxonomyStatusSchema.parse(rawStatus)
        : "ALL";

    const items = await listAdminFieldDefinitions(actor, { query, groupKey, status });
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 50_000);
    const actor = await getCurrentActor();
    const created = await createAdminFieldDefinition(actor, body);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
