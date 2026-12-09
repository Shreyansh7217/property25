import { NextResponse } from "next/server";
import { getCurrentActor, assertPermission } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import { validateDynamicFieldValues } from "@/modules/taxonomy/field-engine";
import { previewValidateFieldValuesSchema } from "@/validations/taxonomy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_taxonomy");

    const parsed = previewValidateFieldValuesSchema.parse(await readJsonBody(request, 50_000));
    const schema = await getPropertyFieldSchema(
      parsed.propertyTypeId,
      parsed.purpose,
      parsed.values,
      { includeInactive: true }
    );
    if (!schema.propertyType) {
      return NextResponse.json(
        { error: "TAXONOMY_NOT_FOUND", message: "Property type was not found." },
        { status: 404 }
      );
    }
    if (!schema.isPurposeAllowed) {
      return NextResponse.json(
        {
          error: "PURPOSE_NOT_ALLOWED",
          message: `Listing purpose "${parsed.purpose}" is not enabled for ${schema.propertyType.name}.`,
        },
        { status: 400 }
      );
    }

    const validation = validateDynamicFieldValues(
      schema.fields,
      parsed.purpose,
      parsed.values
    );
    return NextResponse.json(
      { ...validation, schemaVersion: schema.schemaVersion },
      { status: validation.valid ? 200 : 400 }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
