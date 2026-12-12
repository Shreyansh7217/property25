import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";
import { exportEarlyAccessLeads } from "@/modules/accounts/early-access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const csv = await exportEarlyAccessLeads(await getCurrentActor(), new URL(request.url).searchParams);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="property25-early-access-leads.csv"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}
