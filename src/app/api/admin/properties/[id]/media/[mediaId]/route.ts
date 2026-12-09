import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { prisma, isDatabaseConfigured } from "@/lib/db/client";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

const mediaModerationSchema = z
  .object({
    moderationStatus: z.enum(["APPROVED", "REJECTED"]),
    moderationNote: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

type RouteContext = { params: Promise<{ id: string; mediaId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "property:moderate");
    if (!isDatabaseConfigured()) {
      throw new PropertyValidationError("Database is required.");
    }

    const { id, mediaId } = await context.params;
    const body = mediaModerationSchema.parse(await readJsonBody(request, 8_000));

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.propertyMedia.findFirst({
        where: { id: mediaId, propertyId: id },
        include: { property: { select: { slug: true } } },
      });
      if (!item) {
        throw new PropertyNotFoundError("Media item not found on listing.");
      }
      const saved = await tx.propertyMedia.update({
        where: { id: item.id },
        data: {
          moderationStatus: body.moderationStatus,
          moderationNote: body.moderationNote ?? null,
          ...(body.moderationStatus === "REJECTED" ? { isPrimary: false } : {}),
        },
        select: {
          id: true,
          moderationStatus: true,
          moderationNote: true,
          isPrimary: true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: "admin.property_media.moderate",
          entityType: "PropertyMedia",
          entityId: item.id,
          previousState: { moderationStatus: item.moderationStatus },
          nextState: {
            moderationStatus: saved.moderationStatus,
            moderationNote: saved.moderationNote,
          },
        },
      });
      return { saved, slug: item.property.slug };
    });

    revalidatePath("/");
    revalidatePath("/properties");
    revalidatePath(`/property/${updated.slug}`);
    revalidatePath(`/admin/properties/${id}`);

    return NextResponse.json(updated.saved, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
