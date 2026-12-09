import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { executeAdvancedPropertySearch } from "@/modules/search/service";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawParams: Record<string, string | string[]> = {};
    for (const key of new Set(url.searchParams.keys())) {
      const values = url.searchParams.getAll(key);
      rawParams[key] = values.length > 1 ? values : values[0] ?? "";
    }

    const parsed = parseAdvancedSearchUrl(rawParams);
    if (parsed.hasFatalError) {
      return NextResponse.json(
        {
          error: "INVALID_SEARCH_PARAMETERS",
          message: parsed.warnings[0] ?? "One or more search parameters are invalid.",
          issues: parsed.warnings,
        },
        { status: 400 }
      );
    }

    const result = await executeAdvancedPropertySearch(parsed.filters, {
      strictValidation: true,
    });

    if (result.validationErrors.length > 0) {
      return NextResponse.json(
        {
          error: "SEARCH_VALIDATION_ERROR",
          message: result.validationErrors[0],
          issues: result.validationErrors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ...result,
        ...(result.dbStatus !== "connected"
          ? { error: "PROPERTY_SEARCH_UNAVAILABLE" }
          : {}),
        warnings: parsed.warnings,
      },
      {
        status: result.dbStatus === "connected" ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
