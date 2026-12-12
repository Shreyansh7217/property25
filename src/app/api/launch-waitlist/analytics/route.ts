import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { hashRateLimitKey } from "@/lib/auth/crypto";
import { isDatabaseConfigured } from "@/lib/db/client";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { earlyAccessAnalyticsSchema } from "@/validations/early-access";
import { recordEarlyAccessAnalyticsEvent } from "@/modules/accounts/early-access";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const config = await getEarlyAccessCampaignConfig();
    if (!config.enabled || !isDatabaseConfigured()) {
      return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    await rateLimitRequest(request, "early-access-analytics", 120, 60 * 60);
    const input = earlyAccessAnalyticsSchema.parse(await readJsonBody(request, 4_000));
    if (input.campaignId !== config.campaignId) {
      return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    await rateLimitRequest(
      request,
      "early-access-analytics-session",
      40,
      60 * 60,
      hashRateLimitKey("early-access-event-session-limit", input.sessionId),
    );
    await recordEarlyAccessAnalyticsEvent(input);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    return authErrorResponse(error);
  }
}
