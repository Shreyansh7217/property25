import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { getSearchMapGroupItems, getSearchMapGroups } from "@/modules/search/map-service";
import { paramsFromQuery } from "@/lib/search/legacy-search-url";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;
const noStore = { headers: { "Cache-Control": "no-store" } };

/**
 * Map markers for a search (`?…filters`), or one page of the listings behind a marker
 * (`?…filters&group=<key>&groupPage=1`). Positions are locality or city centres only.
 */
export async function GET(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "anon";
  try {
    await consumeRateLimit("public_search_map", ip, 240, 600, 60);
  } catch (error) {
    if (error instanceof Error && error.name === "AuthRateLimitError") {
      return NextResponse.json({ message: "Too many map requests. Please try again shortly." }, { status: 429 });
    }
  }

  const url = new URL(request.url);
  const group = url.searchParams.get("group");
  const groupPage = Math.max(1, Math.min(500, Math.floor(Number(url.searchParams.get("groupPage"))) || 1));
  const { filters, hasFatalError, warnings } = parseAdvancedSearchUrl(paramsFromQuery(url.search.slice(1)));
  if (hasFatalError) {
    return NextResponse.json({ message: warnings[0] ?? "That map area could not be read." }, { status: 400 });
  }

  if (group) {
    const page = await getSearchMapGroupItems(filters, group.slice(0, 240), (groupPage - 1) * PAGE_SIZE, PAGE_SIZE);
    return page
      ? NextResponse.json({ ...page, page: groupPage, pageSize: PAGE_SIZE }, noStore)
      : NextResponse.json({ message: "These listings could not be loaded." }, { status: 503 });
  }

  const result = await getSearchMapGroups(filters);
  return result.dbStatus === "connected"
    ? NextResponse.json(result, noStore)
    : NextResponse.json({ message: "The map could not be loaded." }, { status: 503 });
}
