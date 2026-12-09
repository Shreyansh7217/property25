import { NextResponse } from "next/server";
import { getPublicDeveloperProfileBySlug } from "@/modules/discovery/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

/**
 * Public Read-Only Developer Profile JSON API (`GET /api/developers/[slug]`)
 * Reuses `getPublicDeveloperProfileBySlug` returning verified developer profile and published projects.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  if (!slug || slug.trim().length > 160) {
    return NextResponse.json(
      { error: "INVALID_SLUG", message: "Valid developer slug is required." },
      { status: 400 }
    );
  }

  const data = await getPublicDeveloperProfileBySlug(slug.trim());
  if (!data) {
    return NextResponse.json(
      { error: "DEVELOPER_NOT_FOUND", message: "Verified developer profile was not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      developer: data.developer,
      projects: data.projects,
      linkedListingCounts: data.linkedListingCounts,
      activeListings: data.activeListings,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
      },
    }
  );
}
