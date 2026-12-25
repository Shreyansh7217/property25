import { notFound } from "next/navigation";
import { BrokerSalesWorkspacePreviewClient } from "./broker-sales-workspace-preview-client";

export const dynamic = "force-dynamic";

type PreviewScenario = "kanban" | "followups" | "calendar" | "detail" | "inbox" | "skeleton" | "staff";

export default async function BrokerSalesWorkspaceShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "kanban";
  const allowed: readonly PreviewScenario[] = [
    "kanban",
    "followups",
    "calendar",
    "detail",
    "inbox",
    "skeleton",
    "staff",
  ];
  const initialScenario: PreviewScenario = allowed.includes(rawMode as PreviewScenario)
    ? (rawMode as PreviewScenario)
    : "kanban";

  return <BrokerSalesWorkspacePreviewClient initialScenario={initialScenario} />;
}
