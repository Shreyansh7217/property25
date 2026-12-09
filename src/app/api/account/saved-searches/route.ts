import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listUserSavedSearches, saveUserSearch } from "@/modules/search/saved-search-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await listUserSavedSearches(await getCurrentActor());
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 65_000);
    const created = await saveUserSearch(await getCurrentActor(), body);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
