import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getPublicFaqs } from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await getPublicFaqs({
      categorySlug: url.searchParams.get("categorySlug") ?? undefined,
      pageScope: url.searchParams.get("pageScope") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      featuredOnly: url.searchParams.get("featuredOnly") === "true" ? true : undefined,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
