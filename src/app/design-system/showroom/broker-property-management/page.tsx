import { notFound } from "next/navigation";
import {
  BrokerPropertyManagementPreviewClient,
  type PropertyManagementQaScenario,
} from "./broker-property-management-preview-client";

export const dynamic = "force-dynamic";

const ALLOWED_SCENARIOS: readonly PropertyManagementQaScenario[] = [
  "table",
  "grid",
  "cockpit",
  "cockpit-media",
  "cockpit-approval",
  "rejected",
  "empty",
  "skeleton",
];

export default async function BrokerPropertyManagementShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "table";
  const initialScenario: PropertyManagementQaScenario = ALLOWED_SCENARIOS.includes(
    rawMode as PropertyManagementQaScenario
  )
    ? (rawMode as PropertyManagementQaScenario)
    : "table";

  return <BrokerPropertyManagementPreviewClient initialScenario={initialScenario} />;
}
