import { NextResponse } from "next/server";
import { getPublicSocietyBySlug } from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const detail = await getPublicSocietyBySlug(slug);
    if (!detail) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Published Housing Society was not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch (error) {
    return societyErrorResponse(error);
  }
}
