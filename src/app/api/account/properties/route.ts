import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  listManagedProperties,
  saveOrSubmitPropertyListing,
} from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listManagedProperties(await getCurrentActor(), {
      status: url.searchParams.get("status") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      city: url.searchParams.get("city") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      scope: url.searchParams.get("scope") ?? undefined,
      assignedToUserId: url.searchParams.get("assignedToUserId") ?? undefined,
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      pageSize: Number(url.searchParams.get("pageSize") ?? "12") || 12,
    });
    return NextResponse.json(result, {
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
    const body = await readJsonBody(request, 128_000);
    const saved = await saveOrSubmitPropertyListing(await getCurrentActor(), body);
    revalidatePropertySurfaces({ propertyId: saved.id, slug: saved.slug });
    revalidatePath("/dashboard/owner/properties");
    revalidatePath("/dashboard/broker/properties");
    revalidatePath("/dashboard/builder/properties");
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
