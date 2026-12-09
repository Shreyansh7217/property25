import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { renderAuthorizedAgreementPdf } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

/**
 * Phase 21 & 22 — Server-Side Authorized Private Agreement Draft PDF Stream.
 * Never exposes permanent public URLs; strictly requires active authenticated party access.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { pdfBuffer, fileName, sha256Hash } = await renderAuthorizedAgreementPdf(
      await getCurrentActor(),
      id
    );
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fileName}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Document-SHA256": sha256Hash,
      },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}
