import { NextResponse } from "next/server";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import {
  assertCanReadPrivateAsset,
  verifyPrivateMediaAccessToken,
} from "@/modules/media/access-policy";
import { readAssetBinaryStream } from "@/modules/media/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = await getCurrentActor();
    if (!actor.isAuthenticated || !actor.userId) {
      throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
    }

    const { assetId } = await context.params;
    const url = new URL(request.url);
    const token = url.searchParams.get("token")?.trim();
    if (!token) {
      throw new AuthorizationError(
        "Short-lived signed access token is required for private documents.",
        403,
        "FORBIDDEN"
      );
    }

    const tokenPayload = verifyPrivateMediaAccessToken(token, assetId, actor.userId);
    const asset = await prisma.cmsAsset.findUnique({ where: { id: assetId } });
    if (!asset || asset.deletedAt) {
      throw new PropertyNotFoundError("Asset not found.");
    }

    await assertCanReadPrivateAsset(actor, asset);

    const { bytes } = await readAssetBinaryStream(assetId);
    const safeName = asset.originalName.replace(/["\r\n]/g, "");

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Content-Disposition": `${tokenPayload.disposition}; filename="${safeName}"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: error.message },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
