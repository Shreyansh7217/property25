import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketIntelligenceWorkspace } from "@/components/market-intelligence/valuation-and-trends-client";
import { isMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Valuation Estimator | property25",
  description:
    "Explainable comparable-based property valuation foundation with strict statistical sufficiency disclosures.",
  robots: { index: false, follow: false },
};

export default function GatedPropertyValuationPage() {
  if (!isMarketIntelligenceModuleEnabled()) {
    notFound();
  }
  return <MarketIntelligenceWorkspace initialTab="valuation" />;
}
