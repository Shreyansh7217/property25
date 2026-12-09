import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody, authErrorResponse } from "@/lib/auth/http";
import { getRestrictedPropertyLocations } from "@/modules/property-access/service";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { ids } = z
      .object({
        ids: z
          .array(
            z
              .string()
              .min(1)
              .max(100)
              .regex(/^[A-Za-z0-9_-]+$/),
          )
          .min(1)
          .max(100),
      })
      .strict()
      .parse(await readJsonBody(request));
    if (actor.userId)
      await consumeRateLimit("property-locations", actor.userId, 45, 60);
    return NextResponse.json(
      { items: await getRestrictedPropertyLocations(actor, ids) },
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
