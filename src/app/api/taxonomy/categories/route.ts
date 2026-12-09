import { NextResponse } from "next/server";
import { getActiveCategories } from "@/modules/taxonomy/service";
import { listingPurposeCodeSchema } from "@/validations/taxonomy";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPurpose = searchParams.get("purpose")?.trim().toUpperCase();
    const includeTypes = searchParams.get("includeTypes") === "true";

    const purposeCode = rawPurpose
      ? listingPurposeCodeSchema.parse(rawPurpose)
      : undefined;

    const result = await getActiveCategories({ purposeCode, includeTypes });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
