import type { Metadata } from "next";
import { StampDutyCalculatorClient } from "@/components/calculators/stamp-duty-and-buying-cost-clients";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "State-Wise Stamp Duty & Registration Fee Estimator | property25",
  description:
    "Estimate Indian property stamp duty and registration fees for verified states (Maharashtra, Karnataka, NCT of Delhi) with official portal citations, effective dates, and valuation rules.",
  alternates: { canonical: "/resources/stamp-duty-calculator" },
};

export default async function StampDutyCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <StampDutyCalculatorClient initialPrefill={prefill} />;
}
