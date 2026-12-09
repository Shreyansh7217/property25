import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { readProtectedPropertyMedia } from "@/modules/property-access/service";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const file = await readProtectedPropertyMedia(
      await getCurrentActor(),
      id,
      true,
    );
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": file.asset.mimeType,
        "Cache-Control": "private, no-store, max-age=0",
        Vary: "Cookie",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
