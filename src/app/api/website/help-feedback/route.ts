import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { recordHelpArticleFeedback } from "@/modules/website/service";
import { getCurrentActor } from "@/lib/auth/session";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

const feedbackSchema = z
  .object({
    slug: z.string().trim().min(2).max(140),
    helpful: z.boolean(),
  })
  .strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const readOnlyResponse = rejectPublicWrite(await getCurrentActor());
    if (readOnlyResponse) return readOnlyResponse;
    const raw = await readJsonBody(request, 4_000);
    const parsed = feedbackSchema.parse(raw);
    const result = await recordHelpArticleFeedback(parsed.slug, parsed.helpful);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
