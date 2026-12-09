import { NextResponse } from "next/server";
import { listDistrictsByState } from "@/modules/locations/pan-india-queries";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { publicDistrictSearchQuerySchema } from "@/validations/locations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = publicDistrictSearchQuerySchema.parse({
      stateId: searchParams.get("stateId") ?? undefined,
      stateCode: searchParams.get("stateCode") ?? undefined,
      stateSlug: searchParams.get("stateSlug") ?? undefined,
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? 100,
    });

    const result = await listDistrictsByState(parsed);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
