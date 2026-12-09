import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody, authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { manageListingPricing } from "@/modules/listing-payments/admin";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(
      await manageListingPricing(await getCurrentActor()),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    return NextResponse.json(
      await manageListingPricing(
        await getCurrentActor(),
        await readJsonBody(request),
      ),
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
