import type { MediaTransformationInput } from "@/validations/media";

export type MediaVariantPreset =
  | "tinyThumb"
  | "dashboardThumb"
  | "adminCard"
  | "propertyCard"
  | "editorialMedium"
  | "propertyGallery"
  | "hero"
  | "fullscreen";

export const MEDIA_VARIANT_WIDTHS: Readonly<Record<MediaVariantPreset, number>> = {
  tinyThumb: 160,
  dashboardThumb: 360,
  adminCard: 420,
  propertyCard: 720,
  editorialMedium: 960,
  propertyGallery: 1440,
  hero: 1920,
  fullscreen: 2048,
};

const ASPECT_RATIO_CSS: Record<string, string> = {
  original: "auto",
  "1:1": "1 / 1",
  "4:3": "4 / 3",
  "3:2": "3 / 2",
  "16:9": "16 / 9",
};

const CLOUDINARY_AR_FLAG: Record<string, string> = {
  "1:1": "ar_1:1",
  "4:3": "ar_4:3",
  "3:2": "ar_3:2",
  "16:9": "ar_16:9",
};

export function isCloudinaryUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\//i.test(url.trim());
}

export function isLocalOptimizedPath(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    (trimmed.startsWith("/images/") || trimmed.startsWith("/api/media/file/")) &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("..")
  );
}

/**
 * Generates an optimized delivery URL without mutating the underlying source asset.
 * Cloudinary URLs inject single-pass CDN transformations (`f_auto,q_auto:good,w_...`);
 * local `/images/` & `/api/media/file/` URLs remain canonical for Next.js `<Image>` AVIF/WebP optimization.
 */
export function buildOptimizedMediaUrl(
  url: string | null | undefined,
  variant: MediaVariantPreset = "propertyCard",
  transformations?: Partial<MediaTransformationInput> | null,
  quality: number | "auto:good" = "auto:good"
): string {
  if (!url) return "";
  const cleanUrl = url.trim();
  if (!isCloudinaryUrl(cleanUrl)) {
    return cleanUrl;
  }

  const width = MEDIA_VARIANT_WIDTHS[variant] ?? 800;
  const uploadMarker = "/image/upload/";
  const videoMarker = "/video/upload/";

  if (cleanUrl.includes(uploadMarker)) {
    const [prefix, rest] = cleanUrl.split(uploadMarker, 2);
    if (!prefix || !rest) return cleanUrl;

    // Avoid duplicating transformation segments if already prefixed with f_auto
    if (rest.startsWith("f_auto,")) return cleanUrl;

    const parts: string[] = [
      "f_auto",
      typeof quality === "number" ? `q_${quality}` : `q_${quality}`,
      `w_${width}`,
    ];

    const ar = transformations?.aspectRatio ? CLOUDINARY_AR_FLAG[transformations.aspectRatio] : null;
    if (ar) {
      parts.push(ar, "c_fill", "g_auto");
    } else {
      parts.push("c_limit");
    }

    if (transformations?.rotateDeg) {
      parts.push(`a_${transformations.rotateDeg}`);
    }

    return `${prefix}${uploadMarker}${parts.join(",")}/${rest}`;
  }

  if (cleanUrl.includes(videoMarker)) {
    const [prefix, rest] = cleanUrl.split(videoMarker, 2);
    if (!prefix || !rest || rest.startsWith("f_auto,")) return cleanUrl;
    return `${prefix}${videoMarker}f_auto,q_auto/${rest}`;
  }

  return cleanUrl;
}

export function buildVideoPosterUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const cleanUrl = url.trim();
  const videoMarker = "/video/upload/";
  if (isCloudinaryUrl(cleanUrl) && cleanUrl.includes(videoMarker)) {
    const [prefix, rest] = cleanUrl.split(videoMarker, 2);
    if (prefix && rest) {
      const jpgRest = rest.replace(/\.[a-z0-9]+$/i, ".jpg");
      return `${prefix}${videoMarker}so_1,f_jpg,q_auto,w_720/${jpgRest}`;
    }
  }
  return null;
}

export function getNonDestructivePreviewStyle(
  transformations?: Partial<MediaTransformationInput> | null
): {
  objectPosition: string;
  aspectRatioClass: string;
  aspectRatioCss: string;
  rotateDeg: number;
} {
  const focalX =
    typeof transformations?.focalX === "number"
      ? Math.min(100, Math.max(0, transformations.focalX))
      : 50;
  const focalY =
    typeof transformations?.focalY === "number"
      ? Math.min(100, Math.max(0, transformations.focalY))
      : 50;
  const ratio = transformations?.aspectRatio ?? "original";
  const aspectRatioClass =
    ratio === "1:1"
      ? "aspect-square"
      : ratio === "4:3"
        ? "aspect-[4/3]"
        : ratio === "3:2"
          ? "aspect-[3/2]"
          : ratio === "16:9"
            ? "aspect-video"
            : "";

  return {
    objectPosition: `${focalX}% ${focalY}%`,
    aspectRatioClass,
    aspectRatioCss: ASPECT_RATIO_CSS[ratio] ?? "auto",
    rotateDeg: transformations?.rotateDeg ?? 0,
  };
}
