import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { replaceMediaAsset } from "@/modules/media/service";
import { PropertyValidationError } from "@/modules/properties/errors";
import { z } from "zod";

export const dynamic = "force-dynamic";

const replaceSchema = z.object({
  replacementAssetId: z.string().cuid(),
  confirmGlobalReplacement: z.boolean().default(false),
  targetReferenceIds: z.array(z.string()).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ assetId: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { assetId } = await context.params;
    const raw = await request.json().catch(() => null);
    const parsed = replaceSchema.safeParse(raw);
    if (!parsed.success) {
      throw new PropertyValidationError("Valid replacementAssetId is required.");
    }
    const data = await replaceMediaAsset(actor, assetId, parsed.data);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
