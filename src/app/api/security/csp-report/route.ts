import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_CSP_REPORT_BYTES = 8_192;

function sanitizeUrlPathOnly(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (trimmed === "inline" || trimmed === "eval" || trimmed === "data" || trimmed === "blob") {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname}`.slice(0, 200);
  } catch {
    return trimmed.slice(0, 120);
  }
}

/**
 * Staged CSP Violation Collector (BE-02 Phases 15–16 & 30).
 * Accepts browser `application/csp-report` and `application/reports+json` payloads,
 * strips query strings / sensitive tokens, and logs structured diagnostics without PII.
 */
export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (!text || Buffer.byteLength(text, "utf8") > MAX_CSP_REPORT_BYTES) {
      return new NextResponse(null, { status: 204 });
    }

    const parsed = JSON.parse(text) as Record<string, unknown>;
    const report =
      parsed["csp-report"] && typeof parsed["csp-report"] === "object"
        ? (parsed["csp-report"] as Record<string, unknown>)
        : parsed;

    const sanitized = {
      event: "security.csp.violation",
      violatedDirective:
        typeof report["violated-directive"] === "string"
          ? report["violated-directive"].slice(0, 120)
          : typeof report["effective-directive"] === "string"
            ? report["effective-directive"].slice(0, 120)
            : "unknown",
      blockedUri: sanitizeUrlPathOnly(report["blocked-uri"]),
      documentUri: sanitizeUrlPathOnly(report["document-uri"]),
      disposition:
        typeof report["disposition"] === "string"
          ? report["disposition"].slice(0, 32)
          : "report",
    };

    if (process.env.NODE_ENV !== "test") {
      console.warn("[CSP-REPORT]", JSON.stringify(sanitized));
    }

    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
