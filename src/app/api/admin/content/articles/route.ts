import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createAdminEditorialArticle,
  listAdminEditorialArticles,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listAdminEditorialArticles(await getCurrentActor(), {
      contentType: url.searchParams.get("contentType") ?? undefined,
      categorySlug: url.searchParams.get("categorySlug") ?? undefined,
      status: url.searchParams.get("status") ?? "ALL",
      q: url.searchParams.get("q") ?? undefined,
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "25",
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
    const body = await readJsonBody(request, 64_000);
    const created = await createAdminEditorialArticle(await getCurrentActor(), body);
    revalidatePath("/blog");
    revalidatePath("/guides");
    revalidatePath("/help");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
