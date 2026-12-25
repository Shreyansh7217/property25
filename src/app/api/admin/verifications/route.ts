import { NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { listBusinessVerifications } from "@/modules/admin/users-service";

const VALID_STATUSES = new Set([
  "ALL",
  "PENDING_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
]);

export async function GET(request: Request) {
  try {
    const rawStatus = new URL(request.url).searchParams.get("status") ?? "PENDING_REVIEW";
    const statusFilter = VALID_STATUSES.has(rawStatus)
      ? (rawStatus as "ALL" | "PENDING_REVIEW" | "VERIFIED" | "REJECTED" | "SUSPENDED")
      : "PENDING_REVIEW";
    return NextResponse.json(
      { verifications: await listBusinessVerifications(await getCurrentActor(), statusFilter) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
