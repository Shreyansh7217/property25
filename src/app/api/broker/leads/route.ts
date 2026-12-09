import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { assignBrokerEnquiry, listBrokerLeads } from "@/modules/broker/service";
import { listBrokerCrmLeads } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const actor = await getCurrentActor();

    if (url.searchParams.get("view") === "crm") {
      const crmLeads = await listBrokerCrmLeads(actor, {
        q: url.searchParams.get("q") ?? undefined,
        status: url.searchParams.get("status") ?? "ALL",
        priority: url.searchParams.get("priority") ?? "ALL",
        propertyId: url.searchParams.get("propertyId") ?? undefined,
        city: url.searchParams.get("city") ?? undefined,
        assignedToUserId: url.searchParams.get("assignedToUserId") ?? undefined,
        source: url.searchParams.get("source") ?? undefined,
        followUpFilter: url.searchParams.get("followUpFilter") ?? "ALL",
        dateFrom: url.searchParams.get("dateFrom") ?? undefined,
        dateTo: url.searchParams.get("dateTo") ?? undefined,
        page: url.searchParams.get("page") ?? "1",
        pageSize: url.searchParams.get("pageSize") ?? "20",
      });
      return NextResponse.json(crmLeads, {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const leads = await listBrokerLeads(actor, {
      propertyId: url.searchParams.get("propertyId") ?? undefined,
      status: url.searchParams.get("status") ?? "ALL",
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "20",
    });
    return NextResponse.json(leads, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 16_000);
    const result = await assignBrokerEnquiry(await getCurrentActor(), body);
    revalidatePath("/dashboard/broker/leads");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
