import { NextResponse } from "next/server";
import { SOCIETY_COMMUNITY_TYPES, type SocietyCommunityType } from "@/models/Society";
import { searchPublicSocieties } from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const city = url.searchParams.get("city")?.trim() || undefined;
    const locality = url.searchParams.get("locality")?.trim() || undefined;
    const rawType = url.searchParams.get("communityType")?.trim().toUpperCase();
    const communityType =
      rawType && (SOCIETY_COMMUNITY_TYPES as readonly string[]).includes(rawType)
        ? (rawType as SocietyCommunityType)
        : undefined;
    const page = Number(url.searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(url.searchParams.get("pageSize") ?? "12") || 12;

    const result = await searchPublicSocieties({
      q,
      city,
      locality,
      communityType,
      page,
      pageSize,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch (error) {
    return societyErrorResponse(error);
  }
}
