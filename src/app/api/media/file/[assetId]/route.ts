import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { readProtectedPropertyMedia } from "@/modules/property-access/service";
import { NextResponse } from "next/server";
import { AuthorizationError } from "@/lib/auth/session";
import { readUploadedLocalAsset } from "@/lib/property/media-storage";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { assetId } = await context.params;
    const url = new URL(request.url);
    const forceDownload = url.searchParams.get("download") === "1";

    const linked = await prisma.propertyMedia.findFirst({where:{assetId},select:{id:true}});
    const protectedFile = linked ? await readProtectedPropertyMedia(await getCurrentActor(),assetId,true) : null;
    const file = protectedFile ? {...protectedFile, mimeType: protectedFile.asset.mimeType, originalName:"property-media"} : await readUploadedLocalAsset(assetId);
    const safeFilename = file.originalName.replace(/["\r\n]/g, "");
    const disposition = forceDownload ? "attachment" : "inline";

    return new NextResponse(new Uint8Array(file.bytes), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `${disposition}; filename="${safeFilename}"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: "FORBIDDEN", message: error.message },
        { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
