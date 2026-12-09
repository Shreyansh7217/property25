import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  deleteAdminCmsRedirect,
  listAdminCmsRedirects,
  upsertAdminCmsRedirect,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

const deleteSchema = z.object({ id: z.string().cuid() }).strict();

export async function GET() {
  try {
    const items = await listAdminCmsRedirects(await getCurrentActor());
    return NextResponse.json({ items }, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 8_000);
    const created = await upsertAdminCmsRedirect(await getCurrentActor(), body);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const raw = await readJsonBody(request, 4_000);
    const parsed = deleteSchema.parse(raw);
    const result = await deleteAdminCmsRedirect(await getCurrentActor(), parsed.id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
