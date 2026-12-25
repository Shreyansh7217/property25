import { notFound } from "next/navigation";
import {
  BrokerDashboardFinalPreviewClient,
  type Phase35QaMode,
} from "./broker-dashboard-final-preview-client";

export const dynamic = "force-dynamic";

const ALLOWED_MODES: readonly Phase35QaMode[] = [
  "settings",
  "profile",
  "notifications",
  "notifications-empty",
  "agency",
  "team",
  "assignments",
  "skeleton",
];

export default async function BrokerDashboardFinalShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "settings";
  const initialMode: Phase35QaMode = ALLOWED_MODES.includes(
    rawMode as Phase35QaMode
  )
    ? (rawMode as Phase35QaMode)
    : "settings";

  return <BrokerDashboardFinalPreviewClient initialMode={initialMode} />;
}
