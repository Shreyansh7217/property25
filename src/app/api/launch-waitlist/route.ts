import { after, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { earlyAccessRegistrationSchema } from "@/validations/early-access";
import { recordEarlyAccessRegistration } from "@/modules/accounts/early-access";
import { processNotificationOutboxBatch } from "@/modules/crm/notifications-outbox";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await rateLimitRequest(request, "early-access-registration", 5, 60 * 60);
    const payload = await readJsonBody(request, 12_000);
    const input = earlyAccessRegistrationSchema.parse(payload);
    if (input.website) {
      return NextResponse.json({ success: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
    }
    const config = await getEarlyAccessCampaignConfig();
    if (!config.enabled) {
      throw new AuthServiceError("CAMPAIGN_CLOSED", "This campaign is not accepting registrations.", 410);
    }
    await rateLimitRequest(request, "early-access-registration-phone", 3, 24 * 60 * 60, input.phone);
    const result = await recordEarlyAccessRegistration(input, (keys) => {
      after(async () => {
        // Delivery runs after the response; failed jobs remain in the durable retry queue.
        await processNotificationOutboxBatch(keys.length, { idempotencyKeys: keys });
      });
    });
    return NextResponse.json({ success: result.success }, {
      status: result.created ? 201 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({
        error: "VALIDATION_ERROR",
        message: error.issues[0]?.message ?? "Check your registration details.",
        issues: error.issues,
      }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    return authErrorResponse(error);
  }
}
