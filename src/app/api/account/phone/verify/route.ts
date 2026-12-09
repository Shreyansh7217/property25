import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { checkPhoneOtp } from "@/modules/accounts/phone";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return NextResponse.json(
      await checkPhoneOtp(await getCurrentActor(), await readJsonBody(request)),
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
