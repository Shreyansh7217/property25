/**
 * Pure media optimization, security validation, and zoom/pan utilities for Property25.
 * Zero external dependencies; respects Next.js image config and CSP headers.
 */

const OPTIMIZABLE_REMOTE_HOSTS = [
  "images.unsplash.com",
  "res.cloudinary.com",
];

const OPTIMIZABLE_REMOTE_SUFFIXES = [".amazonaws.com", ".cloudfront.net"];

/**
 * Determines whether a media URL must bypass Next.js /_next/image optimization.
 * - Local `/images/**`, `/branding/**` and configured CDN hosts use AVIF/WebP srcset optimization.
 * - Session-protected `/api/property-media/*` endpoints MUST stay `unoptimized` so browser auth cookies pass through.
 */
export function shouldUseUnoptimizedImage(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;

  // Protected session-gated media routes require browser cookies directly
  if (trimmed.startsWith("/api/property-media/")) {
    return true;
  }

  // Local static assets configured in next.config.ts localPatterns (without query strings)
  if (
    (trimmed.startsWith("/images/") || trimmed.startsWith("/branding/")) &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("..") &&
    !trimmed.includes("?")
  ) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return true;
    const host = parsed.hostname.toLowerCase();
    if (OPTIMIZABLE_REMOTE_HOSTS.includes(host)) return false;
    if (OPTIMIZABLE_REMOTE_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

/**
 * For small previews in the dashboards. Photos behind sign-in must be requested by the browser itself,
 * with its cookies; every other photo can be sent at the size it is shown.
 */
export function needsOriginalPhoto(url: string | null | undefined): boolean {
  return shouldUseUnoptimizedImage(url) || url!.trim().startsWith("/images/properties/");
}

/**
 * Validates that a media or virtual tour URL uses a safe scheme (https: or site-relative /).
 * Blocks javascript:, data:, vbscript:, and protocol-relative // links.
 */
export function isSafeExternalMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export interface ClassifiedVideoSource {
  kind: "native" | "youtube" | "vimeo" | "external" | "invalid";
  safeUrl: string | null;
  providerLabel: string;
  youtubeId?: string;
}

/**
 * Classifies an authorized property video URL safely without allowing arbitrary HTML embeds.
 */
export function classifyVideoSource(
  url: string | null | undefined
): ClassifiedVideoSource {
  if (!isSafeExternalMediaUrl(url)) {
    return { kind: "invalid", safeUrl: null, providerLabel: "Unavailable" };
  }

  const trimmed = url!.trim();

  if (
    trimmed.startsWith("/") ||
    /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(trimmed)
  ) {
    return { kind: "native", safeUrl: trimmed, providerLabel: "Property Video" };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
      let videoId: string | null = null;
      if (host === "youtu.be") {
        videoId = parsed.pathname.slice(1).split("/")[0] || null;
      } else if (parsed.pathname.startsWith("/watch")) {
        videoId = parsed.searchParams.get("v");
      } else if (
        parsed.pathname.startsWith("/embed/") ||
        parsed.pathname.startsWith("/shorts/")
      ) {
        videoId = parsed.pathname.split("/")[2] || null;
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: "youtube",
          safeUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
          providerLabel: "YouTube Tour",
          youtubeId: videoId,
        };
      }
    }

    if (host === "vimeo.com" || host === "player.vimeo.com") {
      return {
        kind: "vimeo",
        safeUrl: trimmed,
        providerLabel: "Vimeo Tour",
      };
    }

    // Direct CDN media links (Cloudinary / S3 / CloudFront)
    if (
      host === "res.cloudinary.com" ||
      host.endsWith(".amazonaws.com") ||
      host.endsWith(".cloudfront.net")
    ) {
      return { kind: "native", safeUrl: trimmed, providerLabel: "Property Video" };
    }

    return {
      kind: "external",
      safeUrl: trimmed,
      providerLabel: "External Video",
    };
  } catch {
    return { kind: "invalid", safeUrl: null, providerLabel: "Unavailable" };
  }
}

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Checks whether adjacent-slide preloading is safe on the current network connection.
 */
export function shouldPreloadAdjacentMedia(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  const conn = nav.connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") {
    return false;
  }
  return true;
}

/**
 * Bounds pan coordinates smoothly so a zoomed photograph or floor plan
 * can never be dragged completely out of its viewing stage.
 */
export function clampPanOffset(
  x: number,
  y: number,
  zoom: number,
  stageWidth: number,
  stageHeight: number
): { x: number; y: number } {
  if (zoom <= 1) return { x: 0, y: 0 };
  const maxX = Math.max(0, ((zoom - 1) * stageWidth) / 2);
  const maxY = Math.max(0, ((zoom - 1) * stageHeight) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, x)),
    y: Math.max(-maxY, Math.min(maxY, y)),
  };
}

/**
 * Checks user reduced-motion preference safely in browser or SSR.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
