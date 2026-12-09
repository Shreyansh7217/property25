import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createDraftPropertyFromListingRequest,
  listAdminCrmOverview,
  retryAdminOutboxEvents,
  revealAdminEnquiryContact,
  updateAdminEnquiryManagement,
} from "@/modules/crm/admin-service";
import { LEAD_PIPELINE_STATUSES } from "@/validations/crm";

export const dynamic = "force-dynamic";

const adminCrmActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REVEAL_CONTACT"),
    enquiryId: z.string().cuid(),
  }),
  z.object({
    action: z.literal("RETRY_OUTBOX"),
    eventId: z.string().cuid().optional(),
  }),
  z.object({
    action: z.literal("UPDATE_ENQUIRY"),
    enquiryId: z.string().cuid(),
    status: z.enum(LEAD_PIPELINE_STATUSES).optional(),
    adminNote: z.string().trim().max(2000).optional().nullable(),
    nextFollowUpAt: z.string().trim().max(60).optional().nullable(),
  }),
  z.object({
    action: z.literal("CREATE_DRAFT_FROM_REQUEST"),
    enquiryId: z.string().min(4).max(64),
  }),
]);

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const overview = await listAdminCrmOverview(await getCurrentActor(), {
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? "ALL",
      category: url.searchParams.get("category") ?? "ALL",
      visitStatus: url.searchParams.get("visitStatus") ?? "ALL",
      outboxStatus: url.searchParams.get("outboxStatus") ?? "ALL",
      propertyId: url.searchParams.get("propertyId") ?? undefined,
      organizationId: url.searchParams.get("organizationId") ?? undefined,
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "25",
    });
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const rawBody = await readJsonBody(request, 12_000);
    const parsed = adminCrmActionSchema.parse(rawBody);

    if (parsed.action === "REVEAL_CONTACT") {
      const revealed = await revealAdminEnquiryContact(actor, parsed.enquiryId);
      return NextResponse.json(revealed, { status: 200 });
    }

    if (parsed.action === "UPDATE_ENQUIRY") {
      const updated = await updateAdminEnquiryManagement(actor, {
        enquiryId: parsed.enquiryId,
        status: parsed.status,
        adminNote: parsed.adminNote,
        nextFollowUpAt: parsed.nextFollowUpAt,
      });
      revalidatePath("/admin/enquiries");
      revalidatePath("/admin/leads");
      revalidatePath("/admin");
      return NextResponse.json(updated, { status: 200 });
    }

    if (parsed.action === "CREATE_DRAFT_FROM_REQUEST") {
      const draft = await createDraftPropertyFromListingRequest(actor, parsed.enquiryId);
      revalidatePath("/admin");
      revalidatePath("/admin/enquiries");
      revalidatePath("/admin/properties");
      return NextResponse.json(draft, {
        status: draft.alreadyCreated ? 200 : 201,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const retried = await retryAdminOutboxEvents(actor, parsed.eventId);
    revalidatePath("/admin/enquiries");
    revalidatePath("/admin/leads");
    return NextResponse.json(retried, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
