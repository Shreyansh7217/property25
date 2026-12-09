import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createAdminLocation,
  listAdminLocations,
} from "@/modules/locations/service";
import { locationLevelSchema } from "@/validations/locations";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createLocationBodySchema = z
  .object({
    level: locationLevelSchema,
    data: z.record(z.unknown()),
  })
  .strict();

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const result = await listAdminLocations(
      actor,
      Object.fromEntries(searchParams.entries())
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = createLocationBodySchema.parse(await readJsonBody(request, 50_000));
    const actor = await getCurrentActor();
    const created = await createAdminLocation(actor, body.level, body.data);
    revalidatePath("/");
    revalidatePath("/properties");
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
