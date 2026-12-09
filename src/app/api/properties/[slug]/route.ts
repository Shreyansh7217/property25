import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getPublicPropertyDetailBySlug } from "@/modules/properties/detail-service";
import { propertyDetailQuerySchema } from "@/validations/property-detail";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const url = new URL(request.url);
    const parsedQuery = propertyDetailQuerySchema.parse({
      preview: url.searchParams.get("preview") ?? undefined,
    });

    const allowDraftPreview = parsedQuery.preview === "true";
    const actor = await getCurrentActor();
    const detail = await getPublicPropertyDetailBySlug(slug, {
      actor,
      allowDraftPreview,
    });

    return NextResponse.json(
      { property: detail },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
