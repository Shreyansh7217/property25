import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  addAdminSupportTicketReply,
  listAdminSupportTickets,
  updateAdminSupportTicket,
} from "@/modules/support/service";

export const dynamic = "force-dynamic";

const adminTicketPatchSchema = z.object({
  ticketId: z.string().cuid(),
  status: z.string().optional(),
  priority: z.string().optional(),
  assignedAdminId: z.string().cuid().optional().nullable(),
});

const adminTicketReplySchema = z.object({
  ticketId: z.string().cuid(),
  message: z.string(),
  visibility: z.enum(["PUBLIC_THREAD", "INTERNAL_ADMIN_NOTE"]).default("PUBLIC_THREAD"),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listAdminSupportTickets(await getCurrentActor(), {
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      priority: url.searchParams.get("priority") ?? undefined,
    });
    return NextResponse.json(result, {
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
    const raw = await readJsonBody(request, 8_000);
    const parsed = adminTicketPatchSchema.parse(raw);
    const result = await updateAdminSupportTicket(await getCurrentActor(), parsed.ticketId, {
      status: parsed.status,
      priority: parsed.priority,
      assignedAdminId: parsed.assignedAdminId,
    });
    revalidatePath("/admin/support/tickets");
    revalidatePath("/dashboard/support");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const raw = await readJsonBody(request, 16_000);
    const parsed = adminTicketReplySchema.parse(raw);
    const result = await addAdminSupportTicketReply(await getCurrentActor(), parsed.ticketId, {
      message: parsed.message,
      visibility: parsed.visibility,
    });
    revalidatePath("/admin/support/tickets");
    revalidatePath("/dashboard/support");
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
