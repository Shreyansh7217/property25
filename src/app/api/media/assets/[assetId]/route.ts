import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getMediaAssetDetail,
  permanentlyDeleteMediaAsset,
  updateMediaAssetMetadata,
} from "@/modules/media/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getCurrentActor();
    const { assetId } = await context.params;
    const data = await getMediaAssetDetail(actor, assetId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { assetId } = await context.params;
    const body = await request.json().catch(() => null);
    const data = await updateMediaAssetMetadata(actor, assetId, body);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { assetId } = await context.params;
    const data = await permanentlyDeleteMediaAsset(actor, assetId);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
