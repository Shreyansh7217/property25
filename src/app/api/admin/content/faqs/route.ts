import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createAdminFaqCategory,
  createAdminFaqItem,
  deleteAdminFaqItem,
  listAdminFaqs,
  updateAdminFaqItem,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

const faqActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPSERT_CATEGORY"),
    payload: z.unknown(),
  }),
  z.object({
    action: z.literal("CREATE_ITEM"),
    payload: z.unknown(),
  }),
  z.object({
    action: z.literal("UPDATE_ITEM"),
    id: z.string().cuid(),
    payload: z.unknown(),
  }),
  z.object({
    action: z.literal("DELETE_ITEM"),
    id: z.string().cuid(),
  }),
]);

export async function GET() {
  try {
    const result = await listAdminFaqs(await getCurrentActor());
    return NextResponse.json(result, {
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
    const raw = await readJsonBody(request, 24_000);
    const parsed = faqActionSchema.parse(raw);

    let result: unknown;
    switch (parsed.action) {
      case "UPSERT_CATEGORY":
        result = await createAdminFaqCategory(actor, parsed.payload);
        break;
      case "CREATE_ITEM":
        result = await createAdminFaqItem(actor, parsed.payload);
        break;
      case "UPDATE_ITEM":
        result = await updateAdminFaqItem(actor, parsed.id, parsed.payload);
        break;
      case "DELETE_ITEM":
        result = await deleteAdminFaqItem(actor, parsed.id);
        break;
    }

    revalidatePath("/faq");
    revalidatePath("/help");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
