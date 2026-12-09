import { NextResponse } from "next/server";
import {
  LOAN_PRODUCT_CATEGORIES,
  type LoanProductCategory,
} from "@/models/HomeLoan";
import { getGatedLoanProductComparison } from "@/modules/home-loans/catalog-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const amount = Math.max(
      100_000,
      Math.min(
        2_000_000_000,
        Number(url.searchParams.get("amount") ?? "5000000") || 5_000_000
      )
    );
    const tenure = Math.max(
      1,
      Math.min(30, Number(url.searchParams.get("tenure") ?? "20") || 20)
    );
    const rawCategory = url.searchParams.get("category")?.toUpperCase();
    const productCategory = LOAN_PRODUCT_CATEGORIES.includes(
      rawCategory as LoanProductCategory
    )
      ? (rawCategory as LoanProductCategory)
      : null;
    const rawSort = url.searchParams.get("sort")?.toUpperCase();
    const sortBy =
      rawSort === "TENURE_DESC" || rawSort === "RECENTLY_VERIFIED"
        ? rawSort
        : "RATE_ASC";

    const comparison = await getGatedLoanProductComparison({
      requestedLoanAmountInr: amount,
      requestedTenureYears: tenure,
      city: url.searchParams.get("city"),
      productCategory,
      sortBy,
    });

    return NextResponse.json(comparison, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}
