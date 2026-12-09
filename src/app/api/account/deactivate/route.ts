import { NextResponse } from "next/server";
import { z } from "zod";
import { clearAuthCookie } from "@/lib/auth/cookie";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { deactivateOwnAccount } from "@/modules/auth/account-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";

export const dynamic = "force-dynamic";

const deactivateAccountSchema = z
  .object({
    currentPassword: z.string().min(8, "Enter your current password to confirm deactivation.").max(128),
    reason: z.string().trim().max(240).optional().nullable(),
    confirmDeactivation: z.literal(true, {
      errorMap: () => ({ message: "Confirm account deactivation before proceeding." }),
    }),
  })
  .strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const input = deactivateAccountSchema.parse(await readJsonBody(request, 8_000));
    await rateLimitRequest(request, "account-deactivate", 5, 60 * 60, actor.userId ?? undefined);
    const result = await deactivateOwnAccount(actor, {
      currentPassword: input.currentPassword,
      reason: input.reason ?? null,
    });
    await clearAuthCookie();
    return NextResponse.json(
      {
        ...result,
        signInRequired: true,
        message:
          "Your account has been deactivated and all active sessions have been revoked. Owned listing history and audit logs are preserved per policy.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
