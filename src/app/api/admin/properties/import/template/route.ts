import { NextResponse } from "next/server";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { buildPropertyImportCsvTemplate } from "@/lib/properties/inventory-import";

export const dynamic = "force-dynamic";

/**
 * Authorized Property Inventory CSV Template Download (BE-03 Phases 27, 37, 38)
 * - Strictly requires `property:moderate` permission inside active Admin Property Management.
 * - Returns an empty header-only RFC-4180 CSV template aligned to the live Property model.
 */
export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "property:moderate");

    const csv = buildPropertyImportCsvTemplate();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="landspacefinder-property-import-template.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to generate property import template." },
      { status: 500 }
    );
  }
}
