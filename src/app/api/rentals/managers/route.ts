import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import {
  assignPropertyManagerOrRepresentative,
  listOwnerManagerAssignments,
  revokePropertyManagerAssignment,
} from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const assignments = await listOwnerManagerAssignments(await getCurrentActor());
    return NextResponse.json(
      { assignments },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 12_000);
    const assignment = await assignPropertyManagerOrRepresentative(
      await getCurrentActor(),
      body
    );
    return NextResponse.json(
      { assignment },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 8_000);
    const assignment = await revokePropertyManagerAssignment(
      await getCurrentActor(),
      body
    );
    return NextResponse.json(
      { assignment },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}
