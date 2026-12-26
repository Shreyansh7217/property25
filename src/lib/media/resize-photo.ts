const RESIZABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/** A small WebP copy for a card, or null when the original should be sent as it is. */
export async function resizePhoto(
  bytes: Uint8Array | ArrayBuffer,
  mimeType: string,
  width: number
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  if (!RESIZABLE.has(mimeType)) return null;
  try {
    // Ships with Next.js, which uses it for its own image optimisation.
    const { default: sharp } = await import("sharp");
    const output = await sharp(Buffer.from(bytes as ArrayBuffer))
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 74 })
      .toBuffer();
    return { bytes: new Uint8Array(output), mimeType: "image/webp" };
  } catch {
    return null;
  }
}
