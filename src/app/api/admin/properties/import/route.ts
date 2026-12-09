import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { MAX_PROPERTY_IMPORT_BYTES } from "@/lib/properties/inventory-import";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { runAuthorizedPropertyInventoryImport } from "@/modules/properties/inventory-import-service";

export const dynamic = "force-dynamic";

const propertyImportRequestSchema = z
  .object({
    mode: z.enum(["PREVIEW", "IMPORT_DRAFTS"]).default("PREVIEW"),
    csvText: z.string().max(MAX_PROPERTY_IMPORT_BYTES).optional(),
    rows: z.array(z.record(z.unknown())).max(200).optional(),
  })
  .strict();

/**
 * Authorized Property Inventory Import API (BE-03 Phases 26–30, 37–38)
 * - Protected by CSRF same-origin check + `property:moderate` RBAC permission.
 * - `mode: "PREVIEW"` performs zero database writes and returns row-level validation & duplicate flags.
 * - `mode: "IMPORT_DRAFTS"` creates unpublished `DRAFT` records ONLY — NEVER auto-publishes to `ACTIVE`.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "property:moderate");

    const rawBody = await readJsonBody(request, MAX_PROPERTY_IMPORT_BYTES + 32_768);
    const parsed = propertyImportRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid property inventory import payload.",
        },
        { status: 400 }
      );
    }

    const result = await runAuthorizedPropertyInventoryImport(actor, {
      mode: parsed.data.mode,
      csvText: parsed.data.csvText,
      rows: parsed.data.rows as never,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
