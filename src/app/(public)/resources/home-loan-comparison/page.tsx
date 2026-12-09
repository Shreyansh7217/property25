import type { Metadata } from "next";
import { HomeLoanComparisonClient } from "@/components/calculators/home-loan-comparison-client";

export const metadata: Metadata = {
  title: "Home Loan Offer Comparison Workspace | property25",
  description:
    "Compare 2 to 4 manually entered Indian home loan quotes side by side across monthly EMI, total interest, upfront processing fees, and floating-rate sensitivity.",
  alternates: { canonical: "/resources/home-loan-comparison" },
};

export default function HomeLoanComparisonPage() {
  return <HomeLoanComparisonClient />;
}
