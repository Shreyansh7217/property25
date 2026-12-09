import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listPublicEditorialArticles } from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listPublicEditorialArticles({
      contentType: url.searchParams.get("contentType") ?? undefined,
      categorySlug: url.searchParams.get("categorySlug") ?? undefined,
      tagSlug: url.searchParams.get("tagSlug") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      featuredOnly: url.searchParams.get("featuredOnly") ?? undefined,
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "12",
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
