import { NextResponse } from "next/server";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { isAdminMfaOptInEnabled } from "@/lib/auth/mfa";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

/**
 * Super Admin Optional MFA Readiness Status API (BE-02 Phases 17–18).
 * Strictly RBAC-protected, never exposes TOTP secrets or recovery codes,
 * and never forcibly activates MFA for existing administrators.
 */
export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:access_dashboard");

    return NextResponse.json(
      {
        optInEnabled: isAdminMfaOptInEnabled(),
        forcedForExistingAdmins: false,
        enrolled: false,
        totpStandard: "RFC 6238 (SHA-1, 6 digits, 30s)",
        storageProtection: "AES-256-GCM secret envelope + HMAC-SHA256 one-time recovery codes",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
