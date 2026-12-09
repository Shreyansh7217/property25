import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { invalidatePublicMarketplaceCache, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { cmsErrorResponse } from "@/lib/cms/http";
import { publishCmsSettings } from "@/modules/cms/service";
import { cmsVersionRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = cmsVersionRequestSchema.parse(await request.json());
    const result = await publishCmsSettings(body.expectedVersion, await getCurrentActor());
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_SETTINGS],
      paths: ["/"],
    });
    return NextResponse.json(result);
  } catch (error) { return cmsErrorResponse(error); }
}
