import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getAdminMediaStorageOverview,
  runOrphanMediaReconciliation,
} from "@/modules/media/service";
import { z } from "zod";

export const dynamic = "force-dynamic";

const reconcileSchema = z.object({
  dryRun: z.boolean().default(true),
  assetIds: z.array(z.string().cuid()).optional(),
});

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getAdminMediaStorageOverview(actor);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json().catch(() => ({}));
    const parsed = reconcileSchema.parse(body);
    const data = await runOrphanMediaReconciliation(actor, parsed);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
