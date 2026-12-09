import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeLoanDiscoveryWorkspace } from "@/components/home-loans/home-loan-discovery-and-apply";
import { getGatedLoanProductComparison } from "@/modules/home-loans/catalog-service";
import { isHomeLoansModuleEnabled } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home Loan Discovery & Eligibility | property25",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HomeLoansDiscoveryPage() {
  if (!isHomeLoansModuleEnabled()) {
    notFound();
  }

  const comparison = await getGatedLoanProductComparison({
    requestedLoanAmountInr: 5_000_000,
    requestedTenureYears: 20,
  });

  return (
    <HomeLoanDiscoveryWorkspace
      initialComparison={JSON.parse(JSON.stringify(comparison))}
    />
  );
}
