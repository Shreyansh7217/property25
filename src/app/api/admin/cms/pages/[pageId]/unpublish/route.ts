import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { invalidatePublicMarketplaceCache, PUBLIC_CACHE_TAGS } from "@/lib/cache/public-cache";
import { cmsErrorResponse } from "@/lib/cms/http";
import { unpublishCmsPage } from "@/modules/cms/service";
import { cmsPublishRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ pageId: string }> }) {
  try {
    assertSameOrigin(request);
    const { pageId } = await context.params;
    const body = cmsPublishRequestSchema.parse(await request.json());
    const page = await unpublishCmsPage(pageId, body.expectedVersion, await getCurrentActor());
    invalidatePublicMarketplaceCache({
      tags: [PUBLIC_CACHE_TAGS.CMS_PAGES, PUBLIC_CACHE_TAGS.CMS_SETTINGS],
      paths: [
        "/",
        "/dashboard/owner",
        "/dashboard/owner/enquiries",
        "/dashboard/buyer/enquiries",
        "/dashboard/broker",
        "/dashboard/broker/leads",
        "/sitemap.xml",
      ],
    });
    return NextResponse.json(page);
  } catch (error) { return cmsErrorResponse(error); }
}
