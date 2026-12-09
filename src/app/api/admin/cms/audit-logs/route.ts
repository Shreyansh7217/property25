import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse, parseRequestQuery } from "@/lib/cms/http";
import { getCmsAuditLogs } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try { return NextResponse.json(await getCmsAuditLogs(parseRequestQuery(request), await getCurrentActor())); }
  catch (error) { return cmsErrorResponse(error); }
}
