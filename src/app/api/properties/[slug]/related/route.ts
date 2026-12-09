import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getPublicPropertyDetailBySlug,
  getRelatedPropertiesForDetail,
} from "@/modules/properties/detail-service";
import { relatedPropertiesQuerySchema } from "@/validations/property-detail";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const url = new URL(request.url);
    const query = relatedPropertiesQuerySchema.parse({
      limit: url.searchParams.get("limit") ?? undefined,
    });

    const detail = await getPublicPropertyDetailBySlug(slug, {
      actor: await getCurrentActor(),
      allowDraftPreview: false,
    });
    const items = await getRelatedPropertiesForDetail(detail, query.limit);

    return NextResponse.json(
      { items, totalCount: items.length },
      {
        status: 200,
        headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" },
      }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
