import { NextResponse } from "next/server";
import { getCurrentActor, AuthorizationError } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { recordUserInterest, interestSchema } from "@/modules/accounts/leads";
import {AuthServiceError} from "@/modules/auth/auth-errors";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    if (!actor.userId) throw new AuthorizationError("Sign in.", 401);
    await consumeRateLimit("interest-events", actor.userId, 120, 60);
    const input = interestSchema.parse(await readJsonBody(request));
    if (!["SEARCH","ENQUIRY_INITIATED"].includes(input.event))throw new AuthServiceError("ACTIVITY_NOT_ALLOWED","This event is recorded by its property or enquiry action.",400);
    await recordUserInterest(actor.userId, input);
    return NextResponse.json({ recorded: true });
  } catch (error) {
    return authErrorResponse(error);
  }
}
