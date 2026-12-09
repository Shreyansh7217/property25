import { NextResponse } from "next/server";
import { getAllowedPurposes } from "@/modules/taxonomy/service";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyType =
      searchParams.get("propertyTypeId")?.trim() ||
      searchParams.get("propertyType")?.trim() ||
      searchParams.get("type")?.trim() ||
      undefined;

    const result = await getAllowedPurposes(propertyType);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
