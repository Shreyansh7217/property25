import { NextResponse } from "next/server";
import { getPropertyTypes } from "@/modules/taxonomy/service";
import { listingPurposeCodeSchema } from "@/validations/taxonomy";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category =
      searchParams.get("categoryId")?.trim() ||
      searchParams.get("category")?.trim() ||
      undefined;
    const rawPurpose = searchParams.get("purpose")?.trim().toUpperCase();
    const purposeCode = rawPurpose
      ? listingPurposeCodeSchema.parse(rawPurpose)
      : undefined;

    const result = await getPropertyTypes(category, { purposeCode });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
