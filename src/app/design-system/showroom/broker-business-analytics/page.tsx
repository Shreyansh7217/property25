import { notFound } from "next/navigation";
import {
  BrokerAnalyticsPreviewClient,
  type AnalyticsQaScenario,
} from "./broker-business-analytics-preview-client";

export const dynamic = "force-dynamic";

const ALLOWED_SCENARIOS: readonly AnalyticsQaScenario[] = [
  "overview",
  "leads",
  "properties",
  "expenditure",
  "empty",
  "error",
  "skeleton",
];

export default async function BrokerBusinessAnalyticsShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; bare?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "overview";
  const initialScenario: AnalyticsQaScenario = ALLOWED_SCENARIOS.includes(
    rawMode as AnalyticsQaScenario
  )
    ? (rawMode as AnalyticsQaScenario)
    : "overview";

  return (
    <BrokerAnalyticsPreviewClient
      initialScenario={initialScenario}
      bare={params.bare === "1"}
    />
  );
}
