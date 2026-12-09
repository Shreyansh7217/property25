import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getAdminEditorialArticleById,
  updateAdminEditorialArticle,
} from "@/modules/website/service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const article = await getAdminEditorialArticleById(await getCurrentActor(), id);
    return NextResponse.json(article, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 64_000);
    const updated = await updateAdminEditorialArticle(await getCurrentActor(), id, body);
    revalidatePath("/blog");
    revalidatePath(`/blog/${updated.slug}`);
    revalidatePath("/guides");
    revalidatePath(`/guides/${updated.slug}`);
    revalidatePath("/help");
    revalidatePath(`/help/${updated.slug}`);
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
