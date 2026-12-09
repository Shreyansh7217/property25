import { NextResponse } from "next/server";
import { searchLocalities } from "@/modules/locations/service";
import { domainErrorResponse } from "@/lib/taxonomy/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city =
      searchParams.get("cityId") ??
      searchParams.get("city") ??
      searchParams.get("region") ??
      undefined;
    const q = searchParams.get("q") ?? "";
    const limitRaw = searchParams.get("limit");
    const limit = limitRaw ? Number(limitRaw) : 12;

    const result = await searchLocalities(city, q, { limit });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
