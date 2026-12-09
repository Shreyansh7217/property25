import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { getComparablePropertiesByIdentifiers } from "@/modules/compare/service";
import { MAX_COMPARE_PROPERTIES } from "@/lib/compare/comparison-engine";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "anon";
  return request.headers.get("x-real-ip")?.trim() || "anon";
}

/**
 * Public Property Comparison API (`GET /api/properties/compare?ids=id1,id2...`)
 * - Server-revalidates active publication status on every request (no stale unpublished records).
 * - Strictly caps at MAX_COMPARE_PROPERTIES (4), deduplicates, rejects malformed tokens,
 *   and returns ONLY sanitized public fields (zero private seller phone/email or admin metadata).
 */
export async function GET(request: Request) {
  try {
    const ip = extractClientIp(request);
    try {
      await consumeRateLimit("public_property_compare", ip, 120, 600, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "Too many comparison requests. Please retry shortly." },
          { status: 429 }
        );
      }
    }

    const url = new URL(request.url);
    const idsParam = url.searchParams.get("ids") ?? url.searchParams.get("slugs") ?? "";
    const repeatedIds = url.searchParams.getAll("id");
    const rawTokens = [
      ...idsParam.split(","),
      ...repeatedIds,
    ]
      .map((t) => t.trim())
      .filter(Boolean);

    if (rawTokens.length > MAX_COMPARE_PROPERTIES * 2) {
      return NextResponse.json(
        {
          error: `At most ${MAX_COMPARE_PROPERTIES} properties can be compared at one time.`,
        },
        { status: 400 }
      );
    }

    const result = await getComparablePropertiesByIdentifiers(rawTokens);

    if (result.dbStatus === "unreachable") {
      return NextResponse.json(
        {
          error: "Property comparison data is temporarily unavailable.",
          items: [],
          unavailableIdentifiers: [],
          maxAllowed: MAX_COMPARE_PROPERTIES,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load property comparison records." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
