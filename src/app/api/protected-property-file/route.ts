import path from "node:path";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { assertRestrictedPropertyAccess } from "@/modules/accounts/phone";
import { readProtectedPropertyMedia } from "@/modules/property-access/service";
import { domainErrorResponse } from "@/lib/taxonomy/http";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor.isAuthenticated) await assertRestrictedPropertyAccess(actor);
    const name = new URL(request.url).searchParams.get("path") ?? "";
    const root = path.resolve(process.cwd(), "public/images/properties");
    const file = path.resolve(process.cwd(), `public${name}`);
    if (
      !name.startsWith("/images/properties/") ||
      !file.startsWith(root + path.sep)
    )
      return new Response(null, { status: 404 });
    const rows = await prisma.propertyMedia.findMany({
      where: { url: name },
      include: {
        property: {
          select: {
            ownerId: true,
            listedById: true,
            status: true,
            deletedAt: true,
          },
        },
      },
      take: 100,
    });
    const admin = actor.roles.some((r) =>
      ["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(r),
    );
    const media =
      rows.find(
        (row) =>
          admin ||
          row.property?.ownerId === actor.userId ||
          row.property?.listedById === actor.userId,
      ) ??
      rows.find(
        (row) =>
          row.moderationStatus === "APPROVED" &&
          row.property?.status === "ACTIVE" &&
          !row.property.deletedAt,
      );
    if (!media)
      return new Response(null, {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    const result = await readProtectedPropertyMedia(actor, media.id);
    return new Response(new Uint8Array(result.bytes), {
      headers: {
        "Content-Type": result.asset.mimeType,
        "Cache-Control": "private, no-store",
        Vary: "Cookie",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
