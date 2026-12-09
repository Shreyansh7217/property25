import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import {
  SOCIETY_PUBLICATION_STATUSES,
  type SocietyPublicationStatus,
} from "@/models/Society";
import {
  createAdminSociety,
  listAdminSocieties,
} from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const city = url.searchParams.get("city")?.trim() || undefined;
    const rawStatus = url.searchParams.get("status")?.trim().toUpperCase();
    const status =
      rawStatus &&
      (SOCIETY_PUBLICATION_STATUSES as readonly string[]).includes(rawStatus)
        ? (rawStatus as SocietyPublicationStatus)
        : undefined;
    const page = Number(url.searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(url.searchParams.get("pageSize") ?? "20") || 20;

    const data = await listAdminSocieties(actor, { q, city, status, page, pageSize });
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return societyErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json();
    const created = await createAdminSociety(actor, body);
    return NextResponse.json(
      { society: created },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return societyErrorResponse(error);
  }
}
