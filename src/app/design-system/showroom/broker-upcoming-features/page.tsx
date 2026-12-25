import { notFound } from "next/navigation";
import {
  BrokerUpcomingFeaturesPreviewClient,
  type UpcomingQaMode,
} from "./broker-upcoming-features-preview-client";

export const dynamic = "force-dynamic";

const ALLOWED_MODES: readonly UpcomingQaMode[] = [
  "workspace",
  "expanded-all",
  "collapsed",
  "directory",
];

export default async function BrokerUpcomingFeaturesShowroomPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const params = await searchParams;
  const rawMode = params.mode ?? "workspace";
  const initialMode: UpcomingQaMode = ALLOWED_MODES.includes(
    rawMode as UpcomingQaMode
  )
    ? (rawMode as UpcomingQaMode)
    : "workspace";

  return <BrokerUpcomingFeaturesPreviewClient initialMode={initialMode} />;
}
