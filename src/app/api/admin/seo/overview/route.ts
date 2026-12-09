import { NextResponse } from "next/server";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  getAdminSeoWorkspaceData,
  runTechnicalSeoAudit,
} from "@/modules/seo/service";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const [audit, workspace] = await Promise.all([
      runTechnicalSeoAudit(actor),
      getAdminSeoWorkspaceData(actor),
    ]);
    return NextResponse.json(
      { data: { audit, workspace } },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to load SEO overview." },
      { status: 500 }
    );
  }
}
