import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listAdminBrokers } from "@/modules/broker/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listAdminBrokers(await getCurrentActor(), {
      q: url.searchParams.get("q") ?? undefined,
      verificationStatus: url.searchParams.get("verificationStatus") ?? "ALL",
      accountStatus: url.searchParams.get("accountStatus") ?? "ALL",
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "25",
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
