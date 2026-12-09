import { NextResponse } from "next/server";
import { searchActiveProjects } from "@/modules/projects/service";
import type { PossessionStatusValue, SortOptionValue } from "@/validations/search";

export const dynamic = "force-dynamic";

const ALLOWED_POSSESSION = new Set<PossessionStatusValue>([
  "READY_TO_MOVE",
  "UNDER_CONSTRUCTION",
  "NEW_LAUNCH",
]);

const ALLOWED_SORT = new Set<SortOptionValue>([
  "RELEVANCE",
  "NEWEST",
  "PRICE_ASC",
  "PRICE_DESC",
]);

/**
 * Public Read-Only Projects Directory JSON API (`GET /api/projects`)
 * Reuses `searchActiveProjects` (strictly ACTIVE/UPCOMING published projects from VERIFIED builders).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const sp = url.searchParams;

  const city = sp.get("city")?.trim() || undefined;
  const state = sp.get("state")?.trim() || undefined;
  const q = sp.get("q")?.trim() || undefined;
  const developer = sp.get("developer")?.trim() || undefined;
  const reraOnly = sp.get("rera") === "1" || sp.get("reraOnly") === "true";

  const rawPossession = sp.get("possessionStatus")?.trim().toUpperCase();
  const possessionStatus =
    rawPossession && ALLOWED_POSSESSION.has(rawPossession as PossessionStatusValue)
      ? (rawPossession as PossessionStatusValue)
      : undefined;

  const rawSort = sp.get("sort")?.trim().toUpperCase();
  const sortBy =
    rawSort && ALLOWED_SORT.has(rawSort as SortOptionValue)
      ? (rawSort as SortOptionValue)
      : "RELEVANCE";

  const page = Math.max(1, Math.min(50, Number.parseInt(sp.get("page") || "1", 10) || 1));
  const pageSize = Math.max(
    1,
    Math.min(30, Number.parseInt(sp.get("pageSize") || "12", 10) || 12)
  );

  const result = await searchActiveProjects({
    city,
    state,
    localityQuery: q,
    developer,
    reraOnly,
    possessionStatus,
    sortBy,
    page,
    pageSize,
  });

  if (result.dbStatus === "unreachable") {
    return NextResponse.json(
      {
        error: "PROJECTS_UNAVAILABLE",
        message: result.statusMessage || "Project directory is temporarily unavailable.",
        items: [],
        totalCount: 0,
        page,
        pageSize,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      items: result.items,
      totalCount: result.totalCount,
      page,
      pageSize,
      hasMore: page * pageSize < result.totalCount,
      dbStatus: result.dbStatus,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    }
  );
}
