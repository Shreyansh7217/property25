import type { Metadata } from "next";
import { EmiCalculatorClient } from "@/components/calculators/emi-calculator-client";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home Loan EMI, Amortization & Prepayment Calculator | property25",
  description:
    "Calculate monthly Indian home loan EMI, principal vs interest breakdown, expandable monthly amortization schedule, and part-prepayment interest savings.",
  alternates: { canonical: "/resources/emi-calculator" },
};

export default async function EmiCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <EmiCalculatorClient initialPrefill={prefill} />;
}
