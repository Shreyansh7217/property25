import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketIntelligenceWorkspace } from "@/components/market-intelligence/valuation-and-trends-client";
import { isMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Locality Market Trends | property25",
  description:
    "Observed periodic locality asking-price trends with strict missing-period transparency.",
  robots: { index: false, follow: false },
};

export default function GatedLocalityTrendsPage() {
  if (!isMarketIntelligenceModuleEnabled()) {
    notFound();
  }
  return <MarketIntelligenceWorkspace initialTab="trends" />;
}
