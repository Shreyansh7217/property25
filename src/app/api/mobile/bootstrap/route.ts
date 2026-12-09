import { NextResponse } from "next/server";
import { getMobilePublicBootstrap } from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await getMobilePublicBootstrap();
  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
