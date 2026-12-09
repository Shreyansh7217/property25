import type { Metadata } from "next";
import { DownPaymentCalculatorClient } from "@/components/calculators/affordability-and-downpayment-clients";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Down Payment & LTV Planner | property25",
  description:
    "Plan your property down payment by percentage or exact INR amount and evaluate loan principal, LTV ratio, monthly EMI, and lifetime interest.",
  alternates: { canonical: "/resources/down-payment-calculator" },
};

export default async function DownPaymentCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <DownPaymentCalculatorClient initialPrefill={prefill} />;
}
