import type { Metadata } from "next";
import { BuyingCostCalculatorClient } from "@/components/calculators/stamp-duty-and-buying-cost-clients";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complete Property Buying Cost Breakdown Calculator | property25",
  description:
    "Calculate total Indian property acquisition cost and required upfront cash across agreement price, verified state stamp duty and registration, brokerage, GST, and closing charges.",
  alternates: { canonical: "/resources/buying-cost-calculator" },
};

export default async function BuyingCostCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <BuyingCostCalculatorClient initialPrefill={prefill} />;
}
