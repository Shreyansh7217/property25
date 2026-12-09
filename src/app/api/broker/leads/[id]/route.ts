import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  assignBrokerLead,
  getBrokerLeadDetail,
  updateLeadPriority,
  updateLeadQualification,
  updateLeadStatus,
} from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

const leadPatchEnvelopeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("STATUS"),
    status: z.string(),
    reason: z.string().nullable().optional(),
    expectedVersion: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("PRIORITY"),
    priority: z.string(),
    expectedVersion: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("QUALIFICATION"),
    qualificationNote: z.string().nullable().optional(),
    budgetNote: z.string().nullable().optional(),
    preferredLocality: z.string().nullable().optional(),
    timelineNote: z.string().nullable().optional(),
    financingStatus: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("ASSIGN"),
    assignedToUserId: z.string().nullable(),
    note: z.string().nullable().optional(),
  }),
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getBrokerLeadDetail(await getCurrentActor(), id);
    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await getCurrentActor();
    const rawBody = await readJsonBody(request, 16_000);
    const parsed = leadPatchEnvelopeSchema.parse(rawBody);

    let result: unknown;
    switch (parsed.action) {
      case "STATUS":
        result = await updateLeadStatus(actor, id, {
          status: parsed.status,
          reason: parsed.reason,
          expectedVersion: parsed.expectedVersion,
        });
        break;
      case "PRIORITY":
        result = await updateLeadPriority(actor, id, {
          priority: parsed.priority,
          expectedVersion: parsed.expectedVersion,
        });
        break;
      case "QUALIFICATION":
        result = await updateLeadQualification(actor, id, {
          qualificationNote: parsed.qualificationNote,
          budgetNote: parsed.budgetNote,
          preferredLocality: parsed.preferredLocality,
          timelineNote: parsed.timelineNote,
          financingStatus: parsed.financingStatus,
        });
        break;
      case "ASSIGN":
        result = await assignBrokerLead(actor, id, {
          assignedToUserId: parsed.assignedToUserId,
          note: parsed.note,
        });
        break;
    }

    revalidatePath("/dashboard/broker/leads");
    revalidatePath(`/dashboard/broker/leads/${id}`);
    revalidatePath("/dashboard/buyer/enquiries");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
