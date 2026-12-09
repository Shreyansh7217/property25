import { NextResponse } from "next/server";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import { listingPurposeCodeSchema } from "@/validations/taxonomy";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyType =
      searchParams.get("propertyTypeId")?.trim() ||
      searchParams.get("propertyType")?.trim() ||
      searchParams.get("type")?.trim() ||
      "";
    if (!propertyType) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "propertyTypeId or type query parameter is required." },
        { status: 400 }
      );
    }

    const rawPurpose = searchParams.get("purpose")?.trim().toUpperCase();
    const purpose = rawPurpose
      ? listingPurposeCodeSchema.parse(rawPurpose)
      : undefined;

    const result = await getPropertyFieldSchema(propertyType, purpose);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
