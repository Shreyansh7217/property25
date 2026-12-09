import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { deleteUploadedPropertyAsset } from "@/lib/property/media-storage";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { assetId } = await context.params;
    const result = await deleteUploadedPropertyAsset(
      await getCurrentActor(),
      assetId
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
