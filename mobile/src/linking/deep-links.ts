/**
 * Strict Mobile Deep-Link & Universal/App Link Validator (BE-14 Phases 37 & 38)
 * - Allowlists ONLY approved public destinations.
 * - Rejects arbitrary external redirects, javascript:/data: schemes, /admin/*, /dashboard/*,
 *   and embedded auth tokens in query parameters.
 */

export type SafeMobileRoute =
  | { kind: "HOME"; href: "/" }
  | { kind: "SEARCH"; href: "/(tabs)/search"; city?: string; purpose?: string; q?: string }
  | { kind: "PROPERTY_DETAIL"; href: `/property/${string}`; slug: string }
  | { kind: "PROJECT_DETAIL"; href: `/project/${string}`; slug: string }
  | { kind: "DEVELOPER_DETAIL"; href: `/developer/${string}`; slug: string }
  | { kind: "CALCULATORS"; href: "/calculators" }
  | { kind: "PROJECTS"; href: "/(tabs)/projects" }
  | { kind: "REJECTED"; reason: string; fallbackHref: "/" };

const SAFE_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,140}$/i;
const FORBIDDEN_TOKEN_KEYS = new Set(["token", "session", "auth", "access_token", "jwt", "apikey"]);

export function parseAndValidateDeepLink(
  rawUrl: string,
  allowedHosts: string[] = []
): SafeMobileRoute {
  if (!rawUrl || rawUrl.length > 1024) {
    return { kind: "REJECTED", reason: "Empty or oversized URL.", fallbackHref: "/" };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { kind: "REJECTED", reason: "Malformed URL.", fallbackHref: "/" };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== "landspacefinder:" && protocol !== "https:") {
    return {
      kind: "REJECTED",
      reason: `Disallowed URL scheme (${protocol}). Only landspacefinder:// and https:// are permitted.`,
      fallbackHref: "/",
    };
  }

  if (protocol === "https:" && allowedHosts.length > 0) {
    const hostOk = allowedHosts.some(
      (h) => h.trim().toLowerCase() === parsed.hostname.toLowerCase()
    );
    if (!hostOk) {
      return {
        kind: "REJECTED",
        reason: `Untrusted host (${parsed.hostname}). Open redirects are blocked.`,
        fallbackHref: "/",
      };
    }
  }

  // Reject any URL smuggling authentication tokens via query parameters
  for (const key of parsed.searchParams.keys()) {
    if (FORBIDDEN_TOKEN_KEYS.has(key.toLowerCase())) {
      return {
        kind: "REJECTED",
        reason: "Authentication tokens inside deep links are strictly forbidden.",
        fallbackHref: "/",
      };
    }
  }

  // Normalize custom scheme `landspacefinder://property/my-slug` vs https `/property/my-slug`
  let normalizedPath = parsed.pathname;
  if (protocol === "landspacefinder:" && parsed.hostname) {
    normalizedPath = `/${parsed.hostname}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  }
  normalizedPath = normalizedPath.replace(/\/+$/, "") || "/";

  // Explicitly block privileged / locked paths
  if (
    /^\/(admin|dashboard|api|dev-mail|login|register)(\/|$)/i.test(normalizedPath) ||
    parsed.searchParams.get("preview") === "true"
  ) {
    return {
      kind: "REJECTED",
      reason: "Privileged, locked, or draft-preview routes cannot be opened via public deep links.",
      fallbackHref: "/",
    };
  }

  if (normalizedPath === "/") {
    return { kind: "HOME", href: "/" };
  }

  if (normalizedPath === "/search" || normalizedPath === "/properties") {
    return {
      kind: "SEARCH",
      href: "/(tabs)/search",
      city: parsed.searchParams.get("city")?.trim() || undefined,
      purpose: parsed.searchParams.get("purpose")?.trim() || undefined,
      q: parsed.searchParams.get("q")?.trim() || undefined,
    };
  }

  const propMatch = /^\/property\/([^/]+)$/i.exec(normalizedPath);
  if (propMatch?.[1] && SAFE_SLUG_RE.test(propMatch[1])) {
    return {
      kind: "PROPERTY_DETAIL",
      href: `/property/${propMatch[1]}`,
      slug: propMatch[1],
    };
  }

  const projMatch = /^\/projects?\/([^/]+)$/i.exec(normalizedPath);
  if (projMatch?.[1] && SAFE_SLUG_RE.test(projMatch[1])) {
    return {
      kind: "PROJECT_DETAIL",
      href: `/project/${projMatch[1]}`,
      slug: projMatch[1],
    };
  }

  if (normalizedPath === "/projects") {
    return { kind: "PROJECTS", href: "/(tabs)/projects" };
  }

  const devMatch = /^\/developers?\/([^/]+)$/i.exec(normalizedPath);
  if (devMatch?.[1] && SAFE_SLUG_RE.test(devMatch[1])) {
    return {
      kind: "DEVELOPER_DETAIL",
      href: `/developer/${devMatch[1]}`,
      slug: devMatch[1],
    };
  }

  if (/^\/(resources|calculators)(\/|$)/i.test(normalizedPath)) {
    return { kind: "CALCULATORS", href: "/calculators" };
  }

  return {
    kind: "REJECTED",
    reason: `Unrecognized public deep-link path: ${normalizedPath}`,
    fallbackHref: "/",
  };
}
