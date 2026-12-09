import { NextResponse } from "next/server";
import { resolveLocation } from "@/modules/locations/service";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const identifier = searchParams.get("identifier")?.trim() || searchParams.get("q")?.trim() || "";
    if (!identifier) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "identifier query parameter is required." },
        { status: 400 }
      );
    }

    const result = await resolveLocation(identifier);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
