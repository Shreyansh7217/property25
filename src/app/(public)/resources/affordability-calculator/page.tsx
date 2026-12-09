import type { Metadata } from "next";
import { AffordabilityCalculatorClient } from "@/components/calculators/affordability-and-downpayment-clients";

export const metadata: Metadata = {
  title: "Property Affordability & Budget Planner | property25",
  description:
    "Estimate an indicative property budget and illustrative home loan capacity from household income, existing EMIs, down payment, and your chosen comfort ratio.",
  alternates: { canonical: "/resources/affordability-calculator" },
};

export default function AffordabilityCalculatorPage() {
  return <AffordabilityCalculatorClient />;
}
