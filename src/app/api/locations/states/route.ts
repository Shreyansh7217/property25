import { NextResponse } from "next/server";
import { listStatesAndUts } from "@/modules/locations/pan-india-queries";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { stateTypeSchema } from "@/validations/locations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeRaw = searchParams.get("type");
    const type = typeRaw ? stateTypeSchema.parse(typeRaw.toUpperCase()) : undefined;
    const q = searchParams.get("q") ?? undefined;

    const result = await listStatesAndUts({ type, q });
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
