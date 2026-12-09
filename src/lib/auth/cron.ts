import { timingSafeEqual } from "node:crypto";

function constantTimeEquals(a: string, b: string): boolean {
  if (!a || !b) return false;
  try {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Verifies scheduled cron invocations cleanly for both Vercel Cron
 * (`Authorization: Bearer <CRON_SECRET>`) and legacy CRM secret header
 * (`x-crm-cron-secret: <CRM_CRON_SECRET>`).
 */
export function isAuthorizedCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim() || "";
  const crmCronSecret = process.env.CRM_CRON_SECRET?.trim() || "";

  const authHeader = request.headers.get("authorization")?.trim() || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (cronSecret && constantTimeEquals(token, cronSecret)) {
      return true;
    }
    if (crmCronSecret && constantTimeEquals(token, crmCronSecret)) {
      return true;
    }
  }

  const legacyHeader = request.headers.get("x-crm-cron-secret")?.trim() || "";
  if (legacyHeader) {
    if (crmCronSecret && constantTimeEquals(legacyHeader, crmCronSecret)) {
      return true;
    }
    if (cronSecret && constantTimeEquals(legacyHeader, cronSecret)) {
      return true;
    }
  }

  return false;
}
