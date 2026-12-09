import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  assertCanReadPrivateAsset,
  createPrivateMediaAccessToken,
} from "@/modules/media/access-policy";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const privateTokenRequestSchema = z.object({
  assetId: z.string().cuid(),
  disposition: z.enum(["inline", "attachment"]).default("inline"),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const raw = await request.json().catch(() => null);
    const parsed = privateTokenRequestSchema.safeParse(raw);
    if (!parsed.success) {
      throw new PropertyValidationError("Valid assetId is required.");
    }

    const asset = await prisma.cmsAsset.findUnique({
      where: { id: parsed.data.assetId },
    });
    if (!asset || asset.deletedAt) {
      throw new PropertyNotFoundError("Media asset not found.");
    }

    await assertCanReadPrivateAsset(actor, asset);

    const { token, expiresAt } = createPrivateMediaAccessToken({
      assetId: asset.id,
      userId: actor.userId!,
      disposition: parsed.data.disposition,
      ttlSeconds: 300,
    });

    return NextResponse.json(
      {
        data: {
          token,
          expiresAt,
          url: `/api/media/private/${asset.id}?token=${encodeURIComponent(token)}`,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
