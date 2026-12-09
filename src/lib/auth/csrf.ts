import { AuthServiceError } from "@/modules/auth/auth-errors";

/** Require same-origin browser mutations; SameSite cookies remain defense-in-depth. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || origin === "null" || fetchSite === "cross-site") {
    throw new AuthServiceError("CSRF_REJECTED", "This request could not be verified.", 403);
  }
  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    throw new AuthServiceError("CSRF_REJECTED", "This request could not be verified.", 403);
  }

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl) {
    try {
      allowedOrigins.add(new URL(configuredAppUrl).origin);
    } catch {
      // Ignore malformed env value; strict request origin still applies
    }
  }

  if (process.env.AUTH_TRUST_PROXY_HEADERS === "true") {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    if (forwardedHost && (forwardedProto === "https" || forwardedProto === "http")) {
      try {
        allowedOrigins.add(new URL(`${forwardedProto}://${forwardedHost}`).origin);
      } catch {
        // Ignore invalid forwarded host
      }
    }
  }

  if (!allowedOrigins.has(origin)) {
    throw new AuthServiceError("CSRF_REJECTED", "This request could not be verified.", 403);
  }
}

const VALID_IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;

function extractSafeIp(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 64) return null;
  // Strip IPv4 port suffix if present (e.g., 203.0.113.10:54321)
  const withoutPort =
    trimmed.includes(".") && trimmed.includes(":") && !trimmed.includes("::")
      ? trimmed.split(":")[0]!.trim()
      : trimmed;
  return VALID_IP_PATTERN.test(withoutPort) ? withoutPort : null;
}

/**
 * Resolves client IP safely for rate limiting without allowing leftmost X-Forwarded-For spoofing.
 * - Untrusted mode (`AUTH_TRUST_PROXY_HEADERS !== "true"`): ignores all forwarded headers.
 * - Trusted proxy mode: prefers Vercel's edge-controlled `x-vercel-forwarded-for`, then
 *   Cloudflare `cf-connecting-ip`, then `x-real-ip`, then the rightmost hop of `x-forwarded-for`
 *   (appended by the trusted reverse proxy, NOT client-spoofable leftmost entries).
 */
export function trustedClientAddress(request: Request) {
  if (process.env.AUTH_TRUST_PROXY_HEADERS !== "true") {
    return process.env.NODE_ENV === "development" ? "development-local" : "untrusted-proxy";
  }

  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const parts = vercelForwarded.split(",").map((p) => p.trim()).filter(Boolean);
    const edgeIp = extractSafeIp(parts[parts.length - 1] ?? null);
    if (edgeIp) return edgeIp;
  }

  const cfIp = extractSafeIp(request.headers.get("cf-connecting-ip"));
  if (cfIp) return cfIp;

  const realIp = extractSafeIp(request.headers.get("x-real-ip"));
  if (realIp) return realIp;

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((p) => p.trim()).filter(Boolean);
    const hopsRaw = Number(process.env.AUTH_TRUSTED_PROXY_HOPS ?? "1");
    const trustedHops =
      Number.isInteger(hopsRaw) && hopsRaw >= 1 && hopsRaw <= 5 ? hopsRaw : 1;
    const idx = Math.max(0, parts.length - trustedHops);
    const proxyAppendedIp = extractSafeIp(parts[idx] ?? null);
    if (proxyAppendedIp) return proxyAppendedIp;
  }

  return "unavailable";
}
