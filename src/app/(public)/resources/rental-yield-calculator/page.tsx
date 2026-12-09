import type { Metadata } from "next";
import { RentalYieldCalculatorClient } from "@/components/calculators/area-and-yield-clients";
import {
  parseCalculatorPrefillParams,
  type RawSearchParams,
} from "@/lib/calculators/prefill-params";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gross & Net Rental Yield Calculator | property25",
  description:
    "Calculate gross rental yield vs unlevered net rental yield in India with transparent vacancy, maintenance, municipal property tax, and optional acquisition cost assumptions.",
  alternates: { canonical: "/resources/rental-yield-calculator" },
};

export default async function RentalYieldCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const prefill = parseCalculatorPrefillParams(sp);
  return <RentalYieldCalculatorClient initialPrefill={prefill} />;
}
