import { NextResponse } from "next/server";
import { getPublicProjectDetailBySlug } from "@/modules/discovery/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ slug: string }> };

/**
 * Public Read-Only Project Detail JSON API (`GET /api/projects/[slug]`)
 * Reuses `getPublicProjectDetailBySlug` strictly returning published records (zero private admin fields).
 */
export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  if (!slug || slug.trim().length > 160) {
    return NextResponse.json(
      { error: "INVALID_SLUG", message: "Valid project slug is required." },
      { status: 400 }
    );
  }

  const detail = await getPublicProjectDetailBySlug(slug.trim());
  if (!detail) {
    return NextResponse.json(
      { error: "PROJECT_NOT_FOUND", message: "Published project was not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      project: detail.project,
      linkedProperties: detail.linkedProperties,
      siteName: detail.siteName,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    }
  );
}
