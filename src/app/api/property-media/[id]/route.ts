import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { resizePhoto } from "@/lib/media/resize-photo";
import { CARD_PHOTO_WIDTHS } from "@/lib/property/listing-media";
import { readProtectedPropertyMedia } from "@/modules/property-access/service";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    // Listing cards ask for a small copy; only opening the photo itself counts as interest in the home.
    const width = CARD_PHOTO_WIDTHS.find(
      (allowed) => String(allowed) === new URL(request.url).searchParams.get("w"),
    );
    const file = await readProtectedPropertyMedia(await getCurrentActor(), id, false, !width);
    const photo = width ? await resizePhoto(file.bytes, file.asset.mimeType, width) : null;
    return new Response(new Uint8Array(photo?.bytes ?? file.bytes), {
      headers: {
        "Content-Type": photo?.mimeType ?? file.asset.mimeType,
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
