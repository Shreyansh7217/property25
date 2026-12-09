import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { invalidatePublicMarketplaceCache, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { cmsErrorResponse } from "@/lib/cms/http";
import { publishCmsNavigation } from "@/modules/cms/service";
import { cmsVersionRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ placement: string }> }) {
  try {
    assertSameOrigin(request);
    const { placement } = await context.params;
    if (placement !== "HEADER" && placement !== "FOOTER") return NextResponse.json({ error: "VALIDATION_ERROR", message: "placement must be HEADER or FOOTER." }, { status: 400 });
    const body = cmsVersionRequestSchema.parse(await request.json());
    const result = await publishCmsNavigation(placement, body.expectedVersion, await getCurrentActor());
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_NAVIGATION],
      paths: ["/"],
    });
    return NextResponse.json(result);
  } catch (error) { return cmsErrorResponse(error); }
}
