import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/auth/http";
import { revokeMobileSession } from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let deviceInstallationId: string | null = null;
  try {
    const body = (await readJsonBody(request, 4_096)) as Record<string, unknown>;
    if (typeof body?.deviceInstallationId === "string") {
      deviceInstallationId = body.deviceInstallationId;
    }
  } catch {
    // Empty logout body is valid
  }

  const result = await revokeMobileSession(request, deviceInstallationId);
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
