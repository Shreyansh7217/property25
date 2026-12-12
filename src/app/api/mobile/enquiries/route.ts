import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { trustedClientAddress } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { submitPropertyEnquiry } from "@/modules/crm/enquiry-service";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";
import {
  isValidMobileNativeHeader,
  resolveMobileActorFromRequest,
} from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

/**
 * Native Mobile Authorized Enquiry Endpoint (`POST /api/mobile/enquiries`)
 * - Preserves browser CSRF (`assertSameOrigin`) on `/api/enquiries` untouched.
 * - Requires explicit `X-LSF-Client: mobile-native-*` header + strict IP rate limiting.
 * - Reuses `submitPropertyEnquiry()` directly (same validation, deduplication, MongoDB storage).
 */
export async function POST(request: Request) {
  try {
    if (!isValidMobileNativeHeader(request)) {
      return NextResponse.json(
        {
          error: "INVALID_MOBILE_CLIENT",
          message: "Valid mobile client header is required.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const clientIp = trustedClientAddress(request);
    try {
      await consumeRateLimit("mobile_property_enquiry", clientIp, 15, 15 * 60, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          {
            error: "RATE_LIMITED",
            message: "Too many enquiry requests. Please wait a few minutes and try again.",
          },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const body = await readJsonBody(request, 24_000);
    const bodyObj = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const inferredSource =
      typeof bodyObj.projectId === "string" && !bodyObj.propertyId
        ? "PROJECT_DETAIL"
        : "PROPERTY_DETAIL";

    const { actor } = await resolveMobileActorFromRequest(request);
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    const result = await submitPropertyEnquiry(actor, body, {
      ipAddress: clientIp,
      source: inferredSource,
    });

    revalidatePath("/admin/enquiries");
    revalidatePath("/admin/leads");

    return NextResponse.json(result, {
      status: result.deduplicated ? 200 : 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}
