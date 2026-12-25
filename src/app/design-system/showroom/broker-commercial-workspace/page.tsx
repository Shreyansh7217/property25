import { notFound } from "next/navigation";
import {
  BrokerCommercialWorkspacePreviewClient,
  type CommercialQaScenario,
} from "./broker-commercial-workspace-preview-client";

export const dynamic = "force-dynamic";

const ALLOWED_SCENARIOS: readonly CommercialQaScenario[] = [
  "ledger",
  "checkout",
  "checkout-renewal",
  "checkout-verifying",
  "success",
  "failed",
  "uncertain",
  "refunded",
  "empty",
  "skeleton",
];

export default async function BrokerCommercialWorkspaceShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "ledger";
  const initialScenario: CommercialQaScenario = ALLOWED_SCENARIOS.includes(
    rawMode as CommercialQaScenario
  )
    ? (rawMode as CommercialQaScenario)
    : "ledger";

  return (
    <BrokerCommercialWorkspacePreviewClient initialScenario={initialScenario} />
  );
}
