import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { getPublicPropertySummariesByIds } from "@/modules/properties/service";

export const dynamic = "force-dynamic";

const MAX_IDS = 12;
const SAFE_ID = /^[a-zA-Z0-9_-]{1,140}$/;

/** Current public details for listings a browser remembers. Withdrawn ones are reported, not described. */
export async function GET(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  try {
    await consumeRateLimit("public_property_summaries", forwarded || request.headers.get("x-real-ip")?.trim() || "anon", 120, 600, 60);
  } catch (error) {
    if (error instanceof Error && error.name === "AuthRateLimitError") {
      return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
    }
  }

  const params = new URL(request.url).searchParams;
  const key = params.has("slugs") ? ("slug" as const) : ("id" as const);
  const raw = params.get("slugs") ?? params.get("ids") ?? "";
  const ids = [...new Set(raw.split(",").map((id) => id.trim()))].filter((id) => SAFE_ID.test(id)).slice(0, MAX_IDS);
  const items = await getPublicPropertySummariesByIds(ids, key);
  if (!items) {
    return NextResponse.json({ message: "Listings could not be loaded right now." }, { status: 503 });
  }
  const found = new Set(items.map((item) => item[key]));
  return NextResponse.json(
    { items, unavailableIds: ids.filter((id) => !found.has(id)) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
