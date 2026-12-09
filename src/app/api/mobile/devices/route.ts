import { NextResponse } from "next/server";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import {
  listOwnedMobileDeviceTokens,
  resolveMobileActorFromRequest,
  revokeOwnedMobileDeviceToken,
  upsertMobileDeviceToken,
} from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { actor } = await resolveMobileActorFromRequest(request);
    const data = await listOwnedMobileDeviceTokens(actor);
    return NextResponse.json(data, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { actor } = await resolveMobileActorFromRequest(request);
    const body = await readJsonBody(request, 8_192);
    const data = await upsertMobileDeviceToken(actor, body);
    return NextResponse.json(data, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { actor } = await resolveMobileActorFromRequest(request);
    const body = await readJsonBody(request, 4_096);
    const data = await revokeOwnedMobileDeviceToken(actor, body);
    return NextResponse.json(data, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}
